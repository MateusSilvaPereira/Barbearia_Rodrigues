import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { dateStringInTimeZone } from '../common/timezone.js';
import { CommissionsService } from '../commissions/commissions.service.js';

function sumDecimal<T>(items: T[], pick: (item: T) => Prisma.Decimal) {
  return items.reduce((sum, item) => sum.plus(pick(item)), new Prisma.Decimal(0));
}

@Injectable()
export class FinancialService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly commissions: CommissionsService,
  ) {}

  async summary(from: Date, to: Date) {
    if (from > to) throw new BadRequestException('"from" deve ser anterior a "to"');

    const settings = await this.prisma.businessSettings.findFirst();
    const timezone = settings?.timezone ?? 'America/Sao_Paulo';

    const [sales, paidExpensesAgg, pendingExpensesAgg, payments, commissionTotals] = await Promise.all([
      this.prisma.sale.findMany({
        where: { status: 'COMPLETED', createdAt: { gte: from, lte: to } },
        select: { subtotal: true, discount: true, total: true, tip: true, createdAt: true },
      }),
      this.prisma.expense.aggregate({
        where: { status: 'PAID', paidAt: { gte: from, lte: to } },
        _sum: { amount: true },
      }),
      this.prisma.expense.aggregate({
        where: { status: { in: ['PENDING', 'OVERDUE'] }, dueDate: { gte: from, lte: to } },
        _sum: { amount: true },
      }),
      this.prisma.payment.findMany({
        where: { status: 'PAID', sale: { status: 'COMPLETED', createdAt: { gte: from, lte: to } } },
        include: { paymentMethod: { select: { name: true } } },
      }),
      this.commissions.accruedTotal({ from, to }),
    ]);

    const grossRevenue = sumDecimal(sales, (s) => s.subtotal);
    const discounts = sumDecimal(sales, (s) => s.discount);
    const netRevenue = sumDecimal(sales, (s) => s.total);
    const tips = sumDecimal(sales, (s) => s.tip);
    const expensesPaid = paidExpensesAgg._sum.amount ?? new Prisma.Decimal(0);
    const expensesPending = pendingExpensesAgg._sum.amount ?? new Prisma.Decimal(0);
    const commissionsAccrued = commissionTotals.accrued;
    const commissionsPaid = commissionTotals.paid;
    // Regime de caixa, igual às despesas (só o que já saiu do caixa): descontar `commissionsAccrued`
    // (que inclui pendentes) junto de `expensesPaid` (só pagas) misturaria os dois regimes e
    // distorceria o resultado. `commissionsAccrued` continua exposto à parte, como passivo a pagar.
    const operationalResult = netRevenue.minus(expensesPaid).minus(commissionsPaid);

    const byMethod = new Map<string, Prisma.Decimal>();
    for (const p of payments) {
      const name = p.paymentMethod.name;
      byMethod.set(name, (byMethod.get(name) ?? new Prisma.Decimal(0)).plus(p.amount));
    }

    const byDay = new Map<string, Prisma.Decimal>();
    for (const s of sales) {
      const day = dateStringInTimeZone(s.createdAt, timezone);
      byDay.set(day, (byDay.get(day) ?? new Prisma.Decimal(0)).plus(s.total));
    }

    return {
      period: { from: from.toISOString(), to: to.toISOString() },
      salesCount: sales.length,
      grossRevenue,
      discounts,
      netRevenue,
      tips,
      expensesPaid,
      expensesPending,
      commissionsAccrued,
      commissionsPaid,
      operationalResult,
      revenueByPaymentMethod: Array.from(byMethod.entries()).map(([name, total]) => ({ name, total })),
      revenueByDay: Array.from(byDay.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([date, total]) => ({ date, total })),
    };
  }
}
