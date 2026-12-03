import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { dateStringInTimeZone } from '../common/timezone.js';
import type {
  CreateCommissionRuleInput,
  PayCommissionsInput,
  UpdateCommissionRuleInput,
} from './dto/commission.schema.js';

export interface CommissionableSaleItem {
  id: string;
  type: string;
  serviceId: string | null;
  productId: string | null;
  barberId: string | null;
  quantity: Prisma.Decimal;
  totalPrice: Prisma.Decimal;
}

type ResolvedCommission = {
  amount: Prisma.Decimal;
  basis: 'SERVICE' | 'PRODUCT' | 'FIXED';
  percentApplied: Prisma.Decimal | null;
};

/** "2026-11" no fuso da barbearia — nunca UTC puro, ou uma venda feita à noite vira o mês seguinte. */
function periodReferenceOf(date: Date, timezone: string) {
  return dateStringInTimeZone(date, timezone).slice(0, 7);
}

@Injectable()
export class CommissionsService {
  constructor(private readonly prisma: PrismaService) {}

  // ──────────────────────────────────────────────────────────────────────
  // Regras de comissão
  // ──────────────────────────────────────────────────────────────────────

  async listRules(params: { barberId?: string }) {
    return this.prisma.commissionRule.findMany({
      where: { barberId: params.barberId },
      include: {
        barber: { select: { name: true } },
        service: { select: { name: true } },
        product: { select: { name: true } },
      },
      orderBy: { validFrom: 'desc' },
    });
  }

  async createRule(input: CreateCommissionRuleInput) {
    return this.prisma.commissionRule.create({
      data: {
        barberId: input.barberId ?? null,
        serviceId: input.serviceId ?? null,
        productId: input.productId ?? null,
        basis: input.basis,
        percent: input.percent ?? null,
        fixedAmount: input.fixedAmount ?? null,
        validFrom: input.validFrom ? new Date(input.validFrom) : undefined,
        validTo: input.validTo ? new Date(input.validTo) : null,
      },
    });
  }

  async updateRule(id: string, input: UpdateCommissionRuleInput) {
    const rule = await this.prisma.commissionRule.findUnique({ where: { id } });
    if (!rule) throw new NotFoundException('Regra de comissão não encontrada');
    return this.prisma.commissionRule.update({
      where: { id },
      data: {
        ...(input.percent !== undefined && { percent: input.percent }),
        ...(input.fixedAmount !== undefined && { fixedAmount: input.fixedAmount }),
        ...(input.validTo !== undefined && { validTo: input.validTo ? new Date(input.validTo) : null }),
        ...(input.active !== undefined && { active: input.active }),
      },
    });
  }

  /**
   * Resolve a regra mais específica aplicável a um item (barbeiro+serviço > barbeiro > serviço > global),
   * com fallback para `Service.commissionPercent` e `Barber.commissionDefaultPercent` quando nenhuma
   * `CommissionRule` explícita existir (apenas para itens de serviço).
   */
  private async resolveCommission(
    tx: Prisma.TransactionClient,
    item: {
      type: 'SERVICE' | 'PRODUCT';
      serviceId: string | null;
      productId: string | null;
      barberId: string;
      quantity: Prisma.Decimal;
      effectiveValue: Prisma.Decimal;
    },
    date: Date,
  ): Promise<ResolvedCommission | null> {
    const isService = item.type === 'SERVICE';

    const rules = await tx.commissionRule.findMany({
      where: {
        AND: [
          { active: true },
          { validFrom: { lte: date } },
          { OR: [{ validTo: null }, { validTo: { gte: date } }] },
          { basis: { in: isService ? ['SERVICE', 'FIXED'] : ['PRODUCT', 'FIXED'] } },
          isService ? { productId: null } : { serviceId: null },
          {
            OR: [
              { barberId: item.barberId, ...(isService ? { serviceId: item.serviceId } : { productId: item.productId }) },
              { barberId: item.barberId, serviceId: null, productId: null },
              { barberId: null, ...(isService ? { serviceId: item.serviceId } : { productId: item.productId }) },
              { barberId: null, serviceId: null, productId: null },
            ],
          },
        ],
      },
      // Em empate de especificidade, a regra com `validFrom` mais recente vence — critério
      // determinístico (sem isso, duas regras igualmente específicas teriam ordem arbitrária).
      orderBy: { validFrom: 'desc' },
    });

    function specificity(rule: (typeof rules)[number]) {
      let score = 0;
      if (rule.barberId === item.barberId) score += 2;
      if (isService ? rule.serviceId === item.serviceId : rule.productId === item.productId) score += 1;
      return score;
    }

    const best = rules.sort((a, b) => specificity(b) - specificity(a))[0];

    if (!best) {
      if (!isService) return null;
      const service = await tx.service.findUnique({
        where: { id: item.serviceId! },
        select: { commissionPercent: true },
      });
      if (service?.commissionPercent) {
        return {
          basis: 'SERVICE',
          percentApplied: service.commissionPercent,
          amount: item.effectiveValue.times(service.commissionPercent).dividedBy(100),
        };
      }
      const barber = await tx.barber.findUnique({
        where: { id: item.barberId },
        select: { commissionDefaultPercent: true },
      });
      if (barber?.commissionDefaultPercent) {
        return {
          basis: 'SERVICE',
          percentApplied: barber.commissionDefaultPercent,
          amount: item.effectiveValue.times(barber.commissionDefaultPercent).dividedBy(100),
        };
      }
      return null;
    }

    if (best.basis === 'FIXED') {
      return {
        basis: 'FIXED',
        percentApplied: null,
        amount: new Prisma.Decimal(best.fixedAmount ?? 0).times(item.quantity),
      };
    }

    const percent = best.percent ?? new Prisma.Decimal(0);
    return {
      basis: best.basis as 'SERVICE' | 'PRODUCT',
      percentApplied: percent,
      amount: item.effectiveValue.times(percent).dividedBy(100),
    };
  }

  /**
   * Gera `Commission` para cada item de serviço/produto de uma venda que tenha barbeiro associado,
   * dentro da mesma transação da venda. O valor é proporcional ao efetivamente cobrado (já com
   * desconto da venda rateado), nunca o preço de tabela — regra de negócio 22.
   */
  async generateForSale(
    tx: Prisma.TransactionClient,
    params: {
      saleDate: Date;
      subtotal: Prisma.Decimal;
      total: Prisma.Decimal;
      items: CommissionableSaleItem[];
    },
  ) {
    const proration = params.subtotal.greaterThan(0)
      ? params.total.dividedBy(params.subtotal)
      : new Prisma.Decimal(1);
    const settings = await tx.businessSettings.findFirst();
    const periodReference = periodReferenceOf(params.saleDate, settings?.timezone ?? 'America/Sao_Paulo');

    for (const item of params.items) {
      if (!item.barberId) continue;
      if (item.type !== 'SERVICE' && item.type !== 'PRODUCT') continue;

      const effectiveValue = item.totalPrice.times(proration);
      const resolved = await this.resolveCommission(
        tx,
        {
          type: item.type,
          serviceId: item.serviceId,
          productId: item.productId,
          barberId: item.barberId,
          quantity: item.quantity,
          effectiveValue,
        },
        params.saleDate,
      );
      if (!resolved || resolved.amount.lessThanOrEqualTo(0)) continue;

      await tx.commission.create({
        data: {
          barberId: item.barberId,
          saleItemId: item.id,
          amount: resolved.amount,
          basis: resolved.basis,
          percentApplied: resolved.percentApplied,
          periodReference,
          status: 'PENDING',
        },
      });
    }
  }

  /** Cancela (nunca apaga) as comissões ainda pendentes de uma venda cancelada; as já pagas não são mexidas. */
  async cancelForSaleItems(tx: Prisma.TransactionClient, saleItemIds: string[]) {
    if (saleItemIds.length === 0) return;
    await tx.commission.updateMany({
      where: { saleItemId: { in: saleItemIds }, status: 'PENDING' },
      data: { status: 'CANCELLED' },
    });
  }

  // ──────────────────────────────────────────────────────────────────────
  // Lançamentos e pagamentos
  // ──────────────────────────────────────────────────────────────────────

  async listCommissions(params: { barberId?: string; status?: string; periodReference?: string }) {
    return this.prisma.commission.findMany({
      where: {
        barberId: params.barberId,
        status: params.status as 'PENDING' | 'PAID' | 'CANCELLED' | undefined,
        periodReference: params.periodReference,
      },
      include: {
        barber: { select: { name: true } },
        saleItem: {
          include: {
            service: { select: { name: true } },
            product: { select: { name: true } },
            sale: { select: { id: true, createdAt: true, customer: { select: { name: true } } } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async summaryByBarber(params: { from: Date; to: Date }) {
    const grouped = await this.prisma.commission.groupBy({
      by: ['barberId'],
      where: { status: 'PENDING', createdAt: { gte: params.from, lte: params.to } },
      _sum: { amount: true },
      _count: { _all: true },
    });
    const barbers = await this.prisma.barber.findMany({
      where: { id: { in: grouped.map((g) => g.barberId) } },
      select: { id: true, name: true },
    });
    const barberMap = new Map(barbers.map((b) => [b.id, b.name]));
    return grouped.map((g) => ({
      barberId: g.barberId,
      barberName: barberMap.get(g.barberId) ?? '—',
      pendingAmount: g._sum.amount ?? new Prisma.Decimal(0),
      pendingCount: g._count._all,
    }));
  }

  async accruedTotal(params: { from: Date; to: Date }) {
    const [accrued, paid] = await Promise.all([
      // Regime de competência: comissões geradas (não canceladas) por vendas do período.
      this.prisma.commission.aggregate({
        where: { status: { not: 'CANCELLED' }, createdAt: { gte: params.from, lte: params.to } },
        _sum: { amount: true },
      }),
      // Regime de caixa: comissões efetivamente pagas dentro do período (por `paidAt`, não por
      // quando a venda que as gerou aconteceu — pode ter sido gerada num mês e paga no seguinte).
      this.prisma.commission.aggregate({
        where: { status: 'PAID', paidAt: { gte: params.from, lte: params.to } },
        _sum: { amount: true },
      }),
    ]);
    return {
      accrued: accrued._sum.amount ?? new Prisma.Decimal(0),
      paid: paid._sum.amount ?? new Prisma.Decimal(0),
    };
  }

  async pay(input: PayCommissionsInput, userId: string) {
    const periodStart = new Date(input.periodStart);
    const periodEnd = new Date(input.periodEnd);
    if (periodStart > periodEnd) {
      throw new BadRequestException('"periodStart" deve ser anterior a "periodEnd"');
    }

    return this.prisma.$transaction(async (tx) => {
      // Ler, criar o pagamento e marcar as comissões como pagas tudo dentro da mesma transação —
      // o `updateMany` abaixo revalida `status: 'PENDING'` e seu `count` é conferido contra o
      // esperado, então um segundo pagamento concorrente para o mesmo barbeiro/período nunca paga
      // a mesma comissão duas vezes (a segunda transação aborta em vez de duplicar o pagamento).
      const pending = await tx.commission.findMany({
        where: { barberId: input.barberId, status: 'PENDING', createdAt: { gte: periodStart, lte: periodEnd } },
      });
      if (pending.length === 0) {
        throw new BadRequestException('Não há comissões pendentes nesse período para este barbeiro');
      }

      const totalAmount = pending.reduce((sum, c) => sum.plus(c.amount), new Prisma.Decimal(0));

      const payment = await tx.commissionPayment.create({
        data: {
          barberId: input.barberId,
          periodStart,
          periodEnd,
          totalAmount,
          paidByUserId: userId,
          notes: input.notes,
        },
      });

      const result = await tx.commission.updateMany({
        where: { id: { in: pending.map((c) => c.id) }, status: 'PENDING' },
        data: { status: 'PAID', paidAt: new Date(), commissionPaymentId: payment.id },
      });
      if (result.count !== pending.length) {
        throw new ConflictException(
          'Alguma comissão deste lote já foi paga por outra operação simultânea — tente novamente',
        );
      }

      return tx.commissionPayment.findUniqueOrThrow({
        where: { id: payment.id },
        include: { commissions: true, barber: { select: { name: true } }, paidBy: { select: { name: true } } },
      });
    });
  }

  async listPayments(params: { barberId?: string }) {
    return this.prisma.commissionPayment.findMany({
      where: { barberId: params.barberId },
      include: { barber: { select: { name: true } }, paidBy: { select: { name: true } } },
      orderBy: { paidAt: 'desc' },
    });
  }
}
