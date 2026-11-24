import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import type { CashMovementInput, CloseCashRegisterInput, OpenCashRegisterInput } from './dto/cash.schema.js';

const CASH_INCLUDE = {
  movements: {
    include: { paymentMethod: { select: { name: true, type: true } } },
    orderBy: { createdAt: 'asc' as const },
  },
  openedBy: { select: { name: true } },
  closedBy: { select: { name: true } },
} satisfies Prisma.CashRegisterInclude;

/** Efeito do movimento no dinheiro físico da gaveta (positivo = entrou, negativo = saiu). */
function cashEffect(type: string, amount: Prisma.Decimal, paymentMethodType?: string | null) {
  if (type === 'SALE') return paymentMethodType === 'CASH' ? amount : new Prisma.Decimal(0);
  if (type === 'EXPENSE') return paymentMethodType === 'CASH' ? amount.negated() : new Prisma.Decimal(0);
  if (type === 'WITHDRAWAL') return amount.negated();
  if (type === 'SUPPLY') return amount;
  return new Prisma.Decimal(0);
}

@Injectable()
export class CashService {
  constructor(private readonly prisma: PrismaService) {}

  private async getCurrentRaw() {
    return this.prisma.cashRegister.findFirst({ where: { status: 'OPEN' }, include: CASH_INCLUDE });
  }

  async getCurrent() {
    const register = await this.getCurrentRaw();
    return register ? this.withTotals(register) : null;
  }

  async requireOpen() {
    const register = await this.getCurrentRaw();
    if (!register) throw new BadRequestException('Abra o caixa antes de registrar essa operação');
    return register;
  }

  async list() {
    return this.prisma.cashRegister.findMany({
      include: { openedBy: { select: { name: true } }, closedBy: { select: { name: true } } },
      orderBy: { openedAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const register = await this.prisma.cashRegister.findUnique({ where: { id }, include: CASH_INCLUDE });
    if (!register) throw new NotFoundException('Caixa não encontrado');
    return this.withTotals(register);
  }

  private withTotals(register: Prisma.CashRegisterGetPayload<{ include: typeof CASH_INCLUDE }>) {
    const byMethod = new Map<string, Prisma.Decimal>();
    let expectedCash = register.openingBalance;

    for (const m of register.movements) {
      const label = m.paymentMethod?.name ?? (m.type === 'WITHDRAWAL' ? 'Sangria' : m.type === 'SUPPLY' ? 'Suprimento' : 'Outro');
      if (m.type === 'SALE') {
        byMethod.set(label, (byMethod.get(label) ?? new Prisma.Decimal(0)).plus(m.amount));
      }
      expectedCash = expectedCash.plus(cashEffect(m.type, m.amount, m.paymentMethod?.type));
    }

    return {
      ...register,
      expectedCashNow: expectedCash,
      totalsByMethod: Array.from(byMethod.entries()).map(([name, total]) => ({ name, total })),
    };
  }

  async open(input: OpenCashRegisterInput, userId: string) {
    const existing = await this.getCurrent();
    if (existing) throw new ConflictException('Já existe um caixa aberto');

    const register = await this.prisma.cashRegister.create({
      data: { openedByUserId: userId, openingBalance: input.openingBalance, notes: input.notes },
      include: CASH_INCLUDE,
    });
    await this.prisma.cashMovement.create({
      data: {
        cashRegisterId: register.id,
        type: 'OPENING',
        amount: input.openingBalance,
        description: 'Abertura de caixa',
        userId,
      },
    });
    return this.findOne(register.id);
  }

  async addMovement(registerId: string, input: CashMovementInput, userId: string) {
    const register = await this.prisma.cashRegister.findUnique({ where: { id: registerId } });
    if (!register) throw new NotFoundException('Caixa não encontrado');
    if (register.status !== 'OPEN') throw new BadRequestException('Este caixa já está fechado');

    await this.prisma.cashMovement.create({
      data: {
        cashRegisterId: registerId,
        type: input.type,
        amount: input.amount,
        description: input.description,
        userId,
      },
    });
    return this.findOne(registerId);
  }

  /** Usado pelo módulo de Vendas ao registrar um pagamento. */
  async recordSaleMovement(
    registerId: string,
    params: { saleId: string; paymentMethodId: string; amount: Prisma.Decimal; userId: string },
  ) {
    return this.prisma.cashMovement.create({
      data: {
        cashRegisterId: registerId,
        type: 'SALE',
        amount: params.amount,
        paymentMethodId: params.paymentMethodId,
        saleId: params.saleId,
        userId: params.userId,
        description: 'Venda',
      },
    });
  }

  /** Usado pelo módulo de Despesas ao marcar uma despesa como paga a partir do caixa. */
  async recordExpenseMovement(
    registerId: string,
    params: { expenseId: string; paymentMethodId?: string; amount: Prisma.Decimal; userId: string },
  ) {
    return this.prisma.cashMovement.create({
      data: {
        cashRegisterId: registerId,
        type: 'EXPENSE',
        amount: params.amount,
        paymentMethodId: params.paymentMethodId,
        expenseId: params.expenseId,
        userId: params.userId,
        description: 'Despesa paga pelo caixa',
      },
    });
  }

  async close(registerId: string, input: CloseCashRegisterInput, userId: string) {
    const register = await this.findOne(registerId);
    if (register.status !== 'OPEN') throw new BadRequestException('Este caixa já está fechado');

    const countedCash = new Prisma.Decimal(input.countedCash);
    const difference = countedCash.minus(register.expectedCashNow);

    return this.prisma.cashRegister.update({
      where: { id: registerId },
      data: {
        status: 'CLOSED',
        closedByUserId: userId,
        closedAt: new Date(),
        expectedCash: register.expectedCashNow,
        countedCash,
        difference,
        notes: input.notes ? `${register.notes ?? ''}\n${input.notes}`.trim() : register.notes,
      },
      include: CASH_INCLUDE,
    });
  }
}
