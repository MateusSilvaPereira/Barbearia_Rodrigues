import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { CashService } from '../cash/cash.service.js';
import { CommissionsService } from '../commissions/commissions.service.js';
import { LoyaltyService } from '../loyalty/loyalty.service.js';
import { CouponsService } from '../coupons/coupons.service.js';
import type {
  CancelSaleInput,
  CreateDirectSaleInput,
  FinalizeAttendanceSaleInput,
  PaymentInput,
} from './dto/sale.schema.js';

const SALE_INCLUDE = {
  customer: { select: { id: true, name: true, phone: true } },
  barber: { select: { id: true, name: true } },
  soldBy: { select: { name: true } },
  items: {
    include: {
      service: { select: { name: true } },
      product: { select: { name: true, unit: true } },
    },
  },
  payments: { include: { paymentMethod: { select: { name: true, type: true } } } },
} satisfies Prisma.SaleInclude;

function sumPayments(payments: PaymentInput[]) {
  return payments.reduce((sum, p) => sum.plus(p.amount), new Prisma.Decimal(0));
}

function isUniqueViolation(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}

@Injectable()
export class SalesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cash: CashService,
    private readonly commissions: CommissionsService,
    private readonly loyalty: LoyaltyService,
    private readonly coupons: CouponsService,
  ) {}

  /**
   * Resolve cupom (pré-visualização, sem consumir redenção) e resgate de pontos de fidelidade
   * para compor o desconto total antes de validar os pagamentos. A aplicação definitiva (que
   * incrementa `Coupon.redemptionsCount` e debita `LoyaltyAccount.pointsBalance` de forma atômica)
   * acontece dentro da transação da venda — se algo mudar nesse meio-tempo (ex.: cupom esgotado por
   * outra venda concorrente), a transação inteira é abortada e a venda não é criada.
   */
  private async previewDiscounts(params: {
    customerId?: string;
    subtotal: Prisma.Decimal;
    couponCode?: string;
    redeemPoints: number;
  }) {
    let couponDiscount = new Prisma.Decimal(0);
    if (params.couponCode) {
      const preview = await this.coupons.preview(params.couponCode, params.subtotal.toNumber());
      couponDiscount = preview.discountAmount;
    }

    const loyaltySettings = await this.loyalty.getSettings();
    let pointsDiscount = new Prisma.Decimal(0);
    if (params.redeemPoints > 0) {
      if (!loyaltySettings.enabled) throw new BadRequestException('O programa de fidelidade está desativado');
      await this.loyalty.assertRedeemable(params.customerId, params.redeemPoints);
      pointsDiscount = this.loyalty.discountForPoints(params.redeemPoints, loyaltySettings.redeemRate);
    }

    return { couponDiscount, pointsDiscount, loyaltySettings };
  }

  async list(params: { from?: Date; to?: Date }) {
    return this.prisma.sale.findMany({
      where: {
        ...(params.from || params.to
          ? { createdAt: { gte: params.from, lte: params.to } }
          : {}),
      },
      include: SALE_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const sale = await this.prisma.sale.findUnique({ where: { id }, include: SALE_INCLUDE });
    if (!sale) throw new NotFoundException('Venda não encontrada');
    return sale;
  }

  /** Debita o estoque de itens de produto dentro da mesma transação da venda, com checagem final. */
  private async deductStockForSale(
    tx: Prisma.TransactionClient,
    items: { productId: string | null; quantity: Prisma.Decimal | number }[],
    userId: string,
  ) {
    for (const item of items) {
      if (!item.productId) continue;
      const product = await tx.product.findUniqueOrThrow({ where: { id: item.productId } });
      const quantity = new Prisma.Decimal(item.quantity);
      if (product.currentStock.lessThan(quantity)) {
        throw new BadRequestException(`Estoque insuficiente de "${product.name}" para concluir a venda`);
      }
      await tx.product.update({
        where: { id: item.productId },
        data: { currentStock: { decrement: quantity } },
      });
      await tx.stockMovement.create({
        data: {
          productId: item.productId,
          type: 'SALE',
          quantity,
          reason: 'Venda',
          userId,
        },
      });
    }
  }

  private validatePayments(payments: PaymentInput[], total: Prisma.Decimal, tip: Prisma.Decimal) {
    const expected = total.plus(tip);
    const paid = sumPayments(payments);
    if (!paid.equals(expected)) {
      throw new BadRequestException(
        `A soma dos pagamentos (${paid.toFixed(2)}) precisa ser igual ao total + gorjeta (${expected.toFixed(2)})`,
      );
    }
  }

  async finalizeFromAttendance(attendanceId: string, input: FinalizeAttendanceSaleInput, userId: string) {
    const attendance = await this.prisma.attendanceRecord.findUnique({
      where: { id: attendanceId },
      include: { items: true },
    });
    if (!attendance) throw new NotFoundException('Atendimento não encontrado');
    if (attendance.status !== 'COMPLETED') {
      throw new BadRequestException('Só é possível faturar uma comanda concluída');
    }

    const activeItems = attendance.items.filter((i) => !i.cancelledAt);
    const subtotal = activeItems.reduce((sum, i) => sum.plus(i.totalPrice), new Prisma.Decimal(0));
    const manualDiscount = new Prisma.Decimal(input.discount);
    const redeemPoints = input.redeemPoints ?? 0;

    const { couponDiscount, pointsDiscount, loyaltySettings } = await this.previewDiscounts({
      customerId: attendance.customerId,
      subtotal,
      couponCode: input.couponCode,
      redeemPoints,
    });

    const discount = manualDiscount.plus(couponDiscount).plus(pointsDiscount);
    if (discount.greaterThan(subtotal)) {
      throw new BadRequestException('O desconto não pode ser maior que o subtotal');
    }
    const total = subtotal.minus(discount);
    const tip = new Prisma.Decimal(input.tip);
    this.validatePayments(input.payments, total, tip);

    const register = await this.cash.requireOpen();
    const productItems = activeItems.filter((i) => i.type === 'PRODUCT' && i.productId);
    const pointsEarned = loyaltySettings.enabled ? this.loyalty.pointsForAmount(total, loyaltySettings.earnRate) : 0;

    try {
      const sale = await this.prisma.$transaction(async (tx) => {
        await this.deductStockForSale(tx, productItems, userId);

        let couponId: string | null = null;
        if (input.couponCode) {
          const applied = await this.coupons.resolveAndApply(tx, input.couponCode, subtotal, new Date());
          couponId = applied.couponId;
        }

        const created = await tx.sale.create({
          data: {
            attendanceRecordId: attendance.id,
            customerId: attendance.customerId,
            barberId: attendance.barberId,
            cashRegisterId: register.id,
            soldByUserId: userId,
            couponId,
            subtotal,
            discount,
            tip,
            total,
            pointsEarned,
            pointsRedeemed: redeemPoints,
            status: 'COMPLETED',
            items: {
              create: activeItems.map((i) => ({
                type: i.type,
                serviceId: i.serviceId,
                productId: i.productId,
                barberId: i.barberId,
                quantity: i.quantity,
                unitPrice: i.unitPrice,
                discount: 0,
                totalPrice: i.totalPrice,
              })),
            },
            payments: {
              create: input.payments.map((p) => ({
                paymentMethodId: p.paymentMethodId,
                amount: p.amount,
                installments: p.installments,
                status: 'PAID',
              })),
            },
          },
          include: SALE_INCLUDE,
        });

        if (redeemPoints > 0) {
          await this.loyalty.redeemForSale(tx, attendance.customerId, redeemPoints, created.id);
        }
        if (pointsEarned > 0) {
          await this.loyalty.earnForSale(tx, attendance.customerId, pointsEarned, created.id);
        }
        await this.commissions.generateForSale(tx, {
          saleDate: created.createdAt,
          subtotal,
          total,
          items: created.items,
        });

        return created;
      });

      await Promise.all(
        sale.payments.map((p) =>
          this.cash.recordSaleMovement(register.id, {
            saleId: sale.id,
            paymentMethodId: p.paymentMethodId,
            amount: p.amount,
            userId,
          }),
        ),
      );

      return sale;
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('Esta comanda já foi faturada');
      }
      throw error;
    }
  }

  async createDirect(input: CreateDirectSaleInput, userId: string) {
    const serviceIds = input.items.filter((i) => i.serviceId).map((i) => i.serviceId!);
    const productIds = input.items.filter((i) => i.productId).map((i) => i.productId!);
    const [services, products] = await Promise.all([
      this.prisma.service.findMany({ where: { id: { in: serviceIds } } }),
      this.prisma.product.findMany({ where: { id: { in: productIds } } }),
    ]);
    const serviceMap = new Map(services.map((s) => [s.id, s]));
    const productMap = new Map(products.map((p) => [p.id, p]));

    let subtotal = new Prisma.Decimal(0);
    const itemsData = input.items.map((item) => {
      if (item.serviceId) {
        const service = serviceMap.get(item.serviceId);
        if (!service) throw new NotFoundException(`Serviço ${item.serviceId} não encontrado`);
        const totalPrice = service.price.times(item.quantity).minus(item.discount);
        if (totalPrice.isNegative()) {
          throw new BadRequestException(`Desconto maior que o valor do serviço "${service.name}"`);
        }
        subtotal = subtotal.plus(totalPrice);
        return {
          type: 'SERVICE' as const,
          serviceId: service.id,
          productId: null,
          barberId: item.barberId,
          quantity: item.quantity,
          unitPrice: service.price,
          discount: item.discount,
          totalPrice,
        };
      }

      const product = productMap.get(item.productId!);
      if (!product) throw new NotFoundException(`Produto ${item.productId} não encontrado`);
      const totalPrice = product.salePrice.times(item.quantity).minus(item.discount);
      if (totalPrice.isNegative()) {
        throw new BadRequestException(`Desconto maior que o valor do produto "${product.name}"`);
      }
      subtotal = subtotal.plus(totalPrice);
      return {
        type: 'PRODUCT' as const,
        serviceId: null,
        productId: product.id,
        barberId: item.barberId,
        quantity: item.quantity,
        unitPrice: product.salePrice,
        discount: item.discount,
        totalPrice,
      };
    });

    const manualDiscount = new Prisma.Decimal(input.discount);
    const redeemPoints = input.redeemPoints ?? 0;

    const { couponDiscount, pointsDiscount, loyaltySettings } = await this.previewDiscounts({
      customerId: input.customerId,
      subtotal,
      couponCode: input.couponCode,
      redeemPoints,
    });

    const discount = manualDiscount.plus(couponDiscount).plus(pointsDiscount);
    if (discount.greaterThan(subtotal)) {
      throw new BadRequestException('O desconto não pode ser maior que o subtotal');
    }
    const total = subtotal.minus(discount);
    const tip = new Prisma.Decimal(input.tip);
    this.validatePayments(input.payments, total, tip);

    const register = await this.cash.requireOpen();
    const primaryBarberId = input.items.find((i) => i.barberId)?.barberId;
    const productItems = itemsData.filter((i) => i.type === 'PRODUCT');
    const pointsEarned =
      loyaltySettings.enabled && input.customerId ? this.loyalty.pointsForAmount(total, loyaltySettings.earnRate) : 0;

    const sale = await this.prisma.$transaction(async (tx) => {
      await this.deductStockForSale(tx, productItems, userId);

      let couponId: string | null = null;
      if (input.couponCode) {
        const applied = await this.coupons.resolveAndApply(tx, input.couponCode, subtotal, new Date());
        couponId = applied.couponId;
      }

      const created = await tx.sale.create({
        data: {
          customerId: input.customerId,
          barberId: primaryBarberId,
          cashRegisterId: register.id,
          soldByUserId: userId,
          couponId,
          subtotal,
          discount,
          tip,
          total,
          pointsEarned,
          pointsRedeemed: redeemPoints,
          status: 'COMPLETED',
          items: { create: itemsData },
          payments: {
            create: input.payments.map((p) => ({
              paymentMethodId: p.paymentMethodId,
              amount: p.amount,
              installments: p.installments,
              status: 'PAID',
            })),
          },
        },
        include: SALE_INCLUDE,
      });

      if (input.customerId) {
        if (redeemPoints > 0) {
          await this.loyalty.redeemForSale(tx, input.customerId, redeemPoints, created.id);
        }
        if (pointsEarned > 0) {
          await this.loyalty.earnForSale(tx, input.customerId, pointsEarned, created.id);
        }
      }
      await this.commissions.generateForSale(tx, {
        saleDate: created.createdAt,
        subtotal,
        total,
        items: created.items,
      });

      return created;
    });

    await Promise.all(
      sale.payments.map((p) =>
        this.cash.recordSaleMovement(register.id, {
          saleId: sale.id,
          paymentMethodId: p.paymentMethodId,
          amount: p.amount,
          userId,
        }),
      ),
    );

    return sale;
  }

  async cancel(id: string, input: CancelSaleInput, userId: string) {
    const sale = await this.findOne(id);
    if (sale.status !== 'COMPLETED') {
      throw new BadRequestException('Esta venda não pode mais ser cancelada');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.sale.update({ where: { id }, data: { status: 'CANCELLED' } });
      await tx.payment.updateMany({ where: { saleId: id }, data: { status: 'REFUNDED' } });

      for (const item of sale.items) {
        if (item.type !== 'PRODUCT' || !item.productId) continue;
        await tx.product.update({
          where: { id: item.productId },
          data: { currentStock: { increment: item.quantity } },
        });
        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            type: 'RETURN',
            quantity: item.quantity,
            reason: `Estorno da venda cancelada: ${input.reason}`,
            userId,
          },
        });
      }

      await this.commissions.cancelForSaleItems(
        tx,
        sale.items.map((i) => i.id),
      );
      if (sale.customerId) {
        await this.loyalty.reverseForCancelledSale(
          tx,
          sale.customerId,
          sale.pointsEarned,
          sale.pointsRedeemed,
          sale.id,
        );
      }
      await this.coupons.releaseForCancelledSale(tx, sale.couponId);
    });

    const register = sale.cashRegisterId
      ? await this.prisma.cashRegister.findFirst({ where: { id: sale.cashRegisterId, status: 'OPEN' } })
      : null;

    if (register) {
      await Promise.all(
        sale.payments.map((p) =>
          this.prisma.cashMovement.create({
            data: {
              cashRegisterId: register.id,
              type: 'ADJUSTMENT',
              amount: p.amount.negated(),
              paymentMethodId: p.paymentMethodId,
              saleId: id,
              userId,
              description: `Estorno da venda cancelada: ${input.reason}`,
            },
          }),
        ),
      );
    }

    return this.findOne(id);
  }
}
