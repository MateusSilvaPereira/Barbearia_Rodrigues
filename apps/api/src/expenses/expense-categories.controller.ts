import { Body, Controller, Get, Post } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { ExpensesService } from './expenses.service.js';
import { ExpensesPolicy } from './expenses.policy.js';
import { createExpenseCategorySchema, type CreateExpenseCategoryInput } from './dto/expense.schema.js';

@Controller('expense-categories')
@Can(ExpensesPolicy, 'manage')
export class ExpenseCategoriesController {
  constructor(private readonly expenses: ExpensesService) {}

  @Get()
  list() {
    return this.expenses.listCategories();
  }

  @Post()
  create(@Body({ schema: createExpenseCategorySchema }) body: CreateExpenseCategoryInput) {
    return this.expenses.createCategory(body);
  }
}
