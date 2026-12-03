import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';

type Db = Prisma.TransactionClient | PrismaService;

@Injectable()
export class LoyaltyService {
  constructor(private readonly prisma: PrismaService) {}

  async getSettings() {
    const settings = await this.prisma.businessSettings.findFirst();
    return {
      enabled: settings?.loyaltyEnabled ?? true,
      earnRate: settings?.loyaltyEarnRate ?? 1,
      redeemRate: settings?.loyaltyRedeemRate ?? 100,
    };
  }

  /** Pontos ganhos para um valor líquido (já com descontos) pago numa venda. */
  pointsForAmount(amount: Prisma.Decimal, earnRate: number) {
    return Math.max(Math.floor(amount.toNumber() * earnRate), 0);
  }

  /** Desconto em R$ equivalente a resgatar `points` pontos. */
  discountForPoints(points: number, redeemRate: number) {
    if (redeemRate <= 0 || points <= 0) return new Prisma.Decimal(0);
    return new Prisma.Decimal(points).dividedBy(redeemRate);
  }

  async getOrCreateAccount(db: Db, customerId: string) {
    const existing = await db.loyaltyAccount.findUnique({ where: { customerId } });
    if (existing) return existing;
    return db.loyaltyAccount.create({ data: { customerId } });
  }

  async getAccountWithHistory(customerId: string) {
    const account = await this.getOrCreateAccount(this.prisma, customerId);
    const transactions = await this.prisma.loyaltyTransaction.findMany({
      where: { loyaltyAccountId: account.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return { ...account, transactions };
  }

  async assertRedeemable(customerId: string | undefined, points: number) {
    if (points <= 0) return;
    if (!customerId) {
      throw new BadRequestException('Identifique o cliente para resgatar pontos de fidelidade');
    }
    const account = await this.prisma.loyaltyAccount.findUnique({ where: { customerId } });
    if (!account || account.pointsBalance < points) {
      throw new BadRequestException('Saldo de pontos de fidelidade insuficiente');
    }
  }

  async earnForSale(tx: Prisma.TransactionClient, customerId: string, points: number, saleId: string) {
    if (points <= 0) return;
    const account = await this.getOrCreateAccount(tx, customerId);
    await tx.loyaltyTransaction.create({
      data: { loyaltyAccountId: account.id, type: 'EARN', points, saleId, description: 'Pontos ganhos na venda' },
    });
    await tx.loyaltyAccount.update({ where: { id: account.id }, data: { pointsBalance: { increment: points } } });
  }

  /**
   * Debita pontos de forma atômica: o `updateMany` abaixo só afeta a linha se `pointsBalance`
   * ainda comportar o resgate no instante do `UPDATE` (não no momento em que a lemos), então duas
   * vendas resgatando pontos ao mesmo tempo nunca conseguem, juntas, levar o saldo a negativo.
   */
  async redeemForSale(tx: Prisma.TransactionClient, customerId: string, points: number, saleId: string) {
    if (points <= 0) return;
    const account = await this.getOrCreateAccount(tx, customerId);
    const result = await tx.loyaltyAccount.updateMany({
      where: { id: account.id, pointsBalance: { gte: points } },
      data: { pointsBalance: { decrement: points } },
    });
    if (result.count === 0) {
      throw new BadRequestException('Saldo de pontos de fidelidade insuficiente');
    }
    await tx.loyaltyTransaction.create({
      data: {
        loyaltyAccountId: account.id,
        type: 'REDEEM',
        points: -points,
        saleId,
        description: 'Pontos resgatados na venda',
      },
    });
  }

  /** Estorna EARN/REDEEM de uma venda cancelada com um lançamento ADJUST auditável. */
  async reverseForCancelledSale(
    tx: Prisma.TransactionClient,
    customerId: string,
    pointsEarned: number,
    pointsRedeemed: number,
    saleId: string,
  ) {
    const delta = pointsRedeemed - pointsEarned;
    if (delta === 0) return;
    const account = await this.getOrCreateAccount(tx, customerId);
    // `increment` (delta pode ser negativo) é atômico no próprio UPDATE — nunca lê o saldo antes
    // para depois escrever um valor calculado, o que perderia um estorno concorrente.
    await tx.loyaltyAccount.update({
      where: { id: account.id },
      data: { pointsBalance: { increment: delta } },
    });
    await tx.loyaltyTransaction.create({
      data: {
        loyaltyAccountId: account.id,
        type: 'ADJUST',
        points: delta,
        saleId,
        description: 'Estorno por cancelamento de venda',
      },
    });
  }

  async manualAdjust(customerId: string, points: number, description: string) {
    if (points === 0) throw new BadRequestException('Informe uma quantidade de pontos diferente de zero');
    return this.prisma.$transaction(async (tx) => {
      const account = await this.getOrCreateAccount(tx, customerId);
      if (points < 0) {
        const result = await tx.loyaltyAccount.updateMany({
          where: { id: account.id, pointsBalance: { gte: -points } },
          data: { pointsBalance: { increment: points } },
        });
        if (result.count === 0) throw new BadRequestException('O ajuste deixaria o saldo negativo');
      } else {
        await tx.loyaltyAccount.update({ where: { id: account.id }, data: { pointsBalance: { increment: points } } });
      }
      await tx.loyaltyTransaction.create({
        data: { loyaltyAccountId: account.id, type: 'ADJUST', points, description },
      });
      return tx.loyaltyAccount.findUniqueOrThrow({ where: { id: account.id } });
    });
  }
}
