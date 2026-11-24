import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import type { CreatePurchaseOrderInput, ReceivePurchaseOrderInput } from './dto/purchase-order.schema.js';

const PURCHASE_ORDER_INCLUDE = {
  supplier: { select: { id: true, name: true } },
  createdBy: { select: { name: true } },
  items: { include: { product: { select: { id: true, name: true, unit: true } } } },
} satisfies Prisma.PurchaseOrderInclude;

@Injectable()
export class PurchaseOrdersService {
  constructor(private readonly prisma: PrismaService) {}

  list(status?: 'DRAFT' | 'ORDERED' | 'PARTIALLY_RECEIVED' | 'RECEIVED' | 'CANCELLED') {
    return this.prisma.purchaseOrder.findMany({
      where: status ? { status } : {},
      include: PURCHASE_ORDER_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const order = await this.prisma.purchaseOrder.findUnique({ where: { id }, include: PURCHASE_ORDER_INCLUDE });
    if (!order) throw new NotFoundException('Pedido de compra não encontrado');
    return order;
  }

  async create(input: CreatePurchaseOrderInput, userId: string) {
    const itemsSubtotal = input.items.reduce(
      (sum, i) => sum.plus(new Prisma.Decimal(i.unitCost).times(i.quantity)),
      new Prisma.Decimal(0),
    );
    const totalCost = itemsSubtotal.plus(input.freight).minus(input.discount);
    if (totalCost.isNegative()) {
      throw new BadRequestException('Desconto maior que o valor do pedido');
    }

    const order = await this.prisma.purchaseOrder.create({
      data: {
        supplierId: input.supplierId,
        discount: input.discount,
        freight: input.freight,
        totalCost,
        notes: input.notes,
        createdByUserId: userId,
        items: {
          create: input.items.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            unitCost: i.unitCost,
          })),
        },
      },
      include: PURCHASE_ORDER_INCLUDE,
    });
    return order;
  }

  async confirmOrder(id: string) {
    const order = await this.findOne(id);
    if (order.status !== 'DRAFT') throw new BadRequestException('Só é possível confirmar um pedido em rascunho');
    return this.prisma.purchaseOrder.update({
      where: { id },
      data: { status: 'ORDERED', orderedAt: new Date() },
      include: PURCHASE_ORDER_INCLUDE,
    });
  }

  async cancel(id: string) {
    const order = await this.findOne(id);
    if (!['DRAFT', 'ORDERED'].includes(order.status)) {
      throw new BadRequestException('Só é possível cancelar um pedido que ainda não recebeu nada');
    }
    return this.prisma.purchaseOrder.update({
      where: { id },
      data: { status: 'CANCELLED' },
      include: PURCHASE_ORDER_INCLUDE,
    });
  }

  async receive(id: string, input: ReceivePurchaseOrderInput, userId: string) {
    const order = await this.findOne(id);
    if (!['DRAFT', 'ORDERED', 'PARTIALLY_RECEIVED'].includes(order.status)) {
      throw new BadRequestException('Este pedido não pode mais receber itens');
    }

    const itemMap = new Map(order.items.map((i) => [i.id, i]));
    for (const receipt of input.items) {
      const item = itemMap.get(receipt.itemId);
      if (!item) throw new NotFoundException(`Item ${receipt.itemId} não pertence a este pedido`);
      const alreadyReceived = item.receivedQuantity;
      const newTotal = alreadyReceived.plus(receipt.receivedQuantity);
      if (newTotal.greaterThan(item.quantity)) {
        throw new BadRequestException(
          `Quantidade recebida de "${item.product.name}" excede o pedido (${item.quantity.toString()} ${item.product.unit})`,
        );
      }
    }

    await this.prisma.$transaction(async (tx) => {
      for (const receipt of input.items) {
        if (receipt.receivedQuantity <= 0) continue;
        const item = itemMap.get(receipt.itemId)!;

        await tx.purchaseOrderItem.update({
          where: { id: item.id },
          data: { receivedQuantity: item.receivedQuantity.plus(receipt.receivedQuantity) },
        });
        await tx.product.update({
          where: { id: item.productId },
          data: { currentStock: { increment: receipt.receivedQuantity } },
        });
        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            type: 'IN',
            quantity: receipt.receivedQuantity,
            reason: 'Recebimento de compra',
            documentRef: `purchase-order:${id}`,
            userId,
          },
        });
      }
    });

    const updatedOrder = await this.findOne(id);
    const fullyReceived = updatedOrder.items.every((i) => i.receivedQuantity.greaterThanOrEqualTo(i.quantity));
    const partiallyReceived = updatedOrder.items.some((i) => i.receivedQuantity.greaterThan(0));

    return this.prisma.purchaseOrder.update({
      where: { id },
      data: {
        status: fullyReceived ? 'RECEIVED' : partiallyReceived ? 'PARTIALLY_RECEIVED' : updatedOrder.status,
        receivedAt: fullyReceived ? new Date() : updatedOrder.receivedAt,
      },
      include: PURCHASE_ORDER_INCLUDE,
    });
  }
}
