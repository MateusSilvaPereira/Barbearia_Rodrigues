import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ExpensesService } from './expenses.service.js';
import { ExpensesPolicy } from './expenses.policy.js';
import {
  createExpenseSchema,
  payExpenseSchema,
  updateExpenseSchema,
  type CreateExpenseInput,
  type PayExpenseInput,
  type UpdateExpenseInput,
} from './dto/expense.schema.js';
import type { AuthUser } from '../users/user.types.js';

@Controller('expenses')
@Can(ExpensesPolicy, 'manage')
export class ExpensesController {
  constructor(private readonly expenses: ExpensesService) {}

  @Get()
  list(
    @Query('status') status?: 'PENDING' | 'PAID' | 'OVERDUE' | 'CANCELLED',
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.expenses.list({
      status,
      from: from ? new Date(from) : undefined,
      to: to ? new Date(to) : undefined,
    });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.expenses.findOne(id);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body({ schema: createExpenseSchema }) body: CreateExpenseInput) {
    return this.expenses.create(body, user.id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body({ schema: updateExpenseSchema }) body: UpdateExpenseInput) {
    return this.expenses.update(id, body);
  }

  @Post(':id/pay')
  pay(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body({ schema: payExpenseSchema }) body: PayExpenseInput,
  ) {
    return this.expenses.pay(id, body, user.id);
  }

  @Patch(':id/cancel')
  cancel(@Param('id') id: string) {
    return this.expenses.cancel(id);
  }
}
