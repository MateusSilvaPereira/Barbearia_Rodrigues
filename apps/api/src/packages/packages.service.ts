import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { CashService } from '../cash/cash.service.js';
import { LoyaltyService } from '../loyalty/loyalty.service.js';
import type { CreatePackageInput, SellPackageInput, UpdatePackageInput } from './dto/package.schema.js';
import type { PaymentInput } from '../sales/dto/sale.schema.js';

const PACKAGE_INCLUDE = {
  items: { include: { service: { select: { id: true, name: true } } } },
} satisfies Prisma.PackageInclude;

function sumPayments(payments: PaymentInput[]) {
  return payments.reduce((sum, p) => sum.plus(p.amount), new Prisma.Decimal(0));
}

@Injectable()
export class PackagesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cash: CashService,
    private readonly loyalty: LoyaltyService,
  ) {}

  async list(params: { active?: boolean }) {
    return this.prisma.package.findMany({
      where: params.active !== undefined ? { active: params.active } : undefined,
      include: PACKAGE_INCLUDE,
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: string) {
    const pkg = await this.prisma.package.findUnique({ where: { id }, include: PACKAGE_INCLUDE });
    if (!pkg) throw new NotFoundException('Pacote não encontrado');
    return pkg;
  }

  async create(input: CreatePackageInput) {
    return this.prisma.package.create({
      data: {
        name: input.name,
        description: input.description,
        price: input.price,
        validityDays: input.validityDays,
        items: { create: input.items.map((i) => ({ serviceId: i.serviceId, quantityIncluded: i.quantityIncluded })) },
      },
      include: PACKAGE_INCLUDE,
    });
  }

  async update(id: string, input: UpdatePackageInput) {
    await this.findOne(id);
    const { items, ...rest } = input;

    return this.prisma.$transaction(async (tx) => {
      if (items) {
        await tx.packageItem.deleteMany({ where: { packageId: id } });
      }
      return tx.package.update({
        where: { id },
        data: {
          ...rest,
          ...(items && {
            items: { create: items.map((i) => ({ serviceId: i.serviceId, quantityIncluded: i.quantityIncluded })) },
          }),
        },
        include: PACKAGE_INCLUDE,
      });
    });
  }

  /** Vende um pacote ao cliente: gera a venda, credita o saldo de usos e os pontos de fidelidade. */
  async sell(packageId: string, input: SellPackageInput, userId: string) {
    const pkg = await this.findOne(packageId);
    if (!pkg.active) throw new BadRequestException('Este pacote está inativo');

    const total = pkg.price;
    const paid = sumPayments(input.payments);
    if (!paid.equals(total)) {
      throw new BadRequestException(
        `A soma dos pagamentos (${paid.toFixed(2)}) precisa ser igual ao preço do pacote (${total.toFixed(2)})`,
      );
    }

    const register = await this.cash.requireOpen();
    const loyaltySettings = await this.loyalty.getSettings();
    const pointsEarned = loyaltySettings.enabled ? this.loyalty.pointsForAmount(total, loyaltySettings.earnRate) : 0;
    const totalUses = pkg.items.reduce((sum, i) => sum + i.quantityIncluded, 0);

    const sale = await this.prisma.$transaction(async (tx) => {
      const created = await tx.sale.create({
        data: {
          customerId: input.customerId,
          cashRegisterId: register.id,
          soldByUserId: userId,
          subtotal: total,
          discount: 0,
          tip: 0,
          total,
          pointsEarned,
          status: 'COMPLETED',
          items: {
            create: [
              {
                type: 'PACKAGE',
                packageId: pkg.id,
                quantity: 1,
                unitPrice: total,
                discount: 0,
                totalPrice: total,
              },
            ],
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
        include: {
          items: { include: { package: { select: { name: true } } } },
          payments: true,
        },
      });

      await tx.customerPackageBalance.create({
        data: {
          customerId: input.customerId,
          packageId: pkg.id,
          saleId: created.id,
          expiresAt: new Date(Date.now() + pkg.validityDays * 24 * 60 * 60 * 1000),
          usesRemaining: totalUses,
        },
      });

      if (pointsEarned > 0) {
        await this.loyalty.earnForSale(tx, input.customerId, pointsEarned, created.id);
      }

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

  async listBalances(customerId: string) {
    return this.prisma.customerPackageBalance.findMany({
      where: { customerId },
      include: { package: { select: { name: true } } },
      orderBy: { purchasedAt: 'desc' },
    });
  }

  async consume(balanceId: string) {
    const balance = await this.prisma.customerPackageBalance.findUnique({ where: { id: balanceId } });
    if (!balance) throw new NotFoundException('Saldo de pacote não encontrado');
    if (balance.expiresAt && balance.expiresAt < new Date()) {
      throw new BadRequestException('Este pacote está vencido');
    }
    // `updateMany` com a condição `usesRemaining: { gt: 0 }` torna o decremento atômico: dois
    // cliques/consumos simultâneos nunca conseguem, juntos, levar o saldo abaixo de zero (o
    // segundo não afeta nenhuma linha e recebe o erro, em vez de uma leitura-depois-escrita que
    // deixaria passar os dois).
    const result = await this.prisma.customerPackageBalance.updateMany({
      where: { id: balanceId, usesRemaining: { gt: 0 } },
      data: { usesRemaining: { decrement: 1 } },
    });
    if (result.count === 0) {
      throw new BadRequestException('Este pacote não tem mais usos disponíveis');
    }
    return this.prisma.customerPackageBalance.findUniqueOrThrow({
      where: { id: balanceId },
      include: { package: { select: { name: true } } },
    });
  }
}
