import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CashService } from '../cash/cash.service.js';
import type {
  CreateExpenseCategoryInput,
  CreateExpenseInput,
  PayExpenseInput,
  UpdateExpenseInput,
} from './dto/expense.schema.js';

@Injectable()
export class ExpensesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cash: CashService,
  ) {}

  listCategories() {
    return this.prisma.expenseCategory.findMany({ orderBy: { name: 'asc' } });
  }

  createCategory(input: CreateExpenseCategoryInput) {
    return this.prisma.expenseCategory.create({ data: input });
  }

  private withDerivedStatus<T extends { status: string; dueDate: Date }>(expense: T) {
    const isOverdue = expense.status === 'PENDING' && expense.dueDate.getTime() < Date.now();
    return { ...expense, isOverdue };
  }

  async list(params: {
    status?: 'PENDING' | 'PAID' | 'OVERDUE' | 'CANCELLED';
    from?: Date;
    to?: Date;
  }) {
    const expenses = await this.prisma.expense.findMany({
      where: {
        ...(params.status ? { status: params.status } : {}),
        ...(params.from || params.to ? { dueDate: { gte: params.from, lte: params.to } } : {}),
      },
      include: { category: { select: { name: true } }, paymentMethod: { select: { name: true } } },
      orderBy: { dueDate: 'asc' },
    });
    return expenses.map((e) => this.withDerivedStatus(e));
  }

  async findOne(id: string) {
    const expense = await this.prisma.expense.findUnique({
      where: { id },
      include: { category: true, paymentMethod: true, supplier: true },
    });
    if (!expense) throw new NotFoundException('Despesa não encontrada');
    return this.withDerivedStatus(expense);
  }

  create(input: CreateExpenseInput, userId: string) {
    return this.prisma.expense.create({
      data: {
        categoryId: input.categoryId,
        description: input.description,
        amount: input.amount,
        competenceDate: new Date(input.competenceDate),
        dueDate: new Date(input.dueDate),
        supplierId: input.supplierId,
        recurrence: input.recurrence,
        notes: input.notes,
        createdByUserId: userId,
      },
    });
  }

  async update(id: string, input: UpdateExpenseInput) {
    const expense = await this.findOne(id);
    if (expense.status === 'PAID') {
      throw new BadRequestException('Não é possível editar uma despesa já paga');
    }
    return this.prisma.expense.update({
      where: { id },
      data: {
        ...input,
        competenceDate: input.competenceDate ? new Date(input.competenceDate) : undefined,
        dueDate: input.dueDate ? new Date(input.dueDate) : undefined,
      },
    });
  }

  async pay(id: string, input: PayExpenseInput, userId: string) {
    const expense = await this.findOne(id);
    if (expense.status === 'PAID') throw new BadRequestException('Esta despesa já está paga');
    if (expense.status === 'CANCELLED') throw new BadRequestException('Esta despesa foi cancelada');

    if (input.affectsCashRegister) {
      if (!input.paymentMethodId) {
        throw new BadRequestException('Informe a forma de pagamento para debitar do caixa');
      }
      const register = await this.cash.requireOpen();
      await this.cash.recordExpenseMovement(register.id, {
        expenseId: id,
        paymentMethodId: input.paymentMethodId,
        amount: expense.amount,
        userId,
      });
    }

    return this.prisma.expense.update({
      where: { id },
      data: { status: 'PAID', paidAt: new Date(), paymentMethodId: input.paymentMethodId },
    });
  }

  async cancel(id: string) {
    const expense = await this.findOne(id);
    if (expense.status === 'PAID') throw new BadRequestException('Não é possível cancelar uma despesa já paga');
    return this.prisma.expense.update({ where: { id }, data: { status: 'CANCELLED' } });
  }
}
