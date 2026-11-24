import { Module } from '@nestjs/common';
import { CashModule } from '../cash/cash.module.js';
import { ExpensesService } from './expenses.service.js';
import { ExpensesController } from './expenses.controller.js';
import { ExpenseCategoriesController } from './expense-categories.controller.js';
import { ExpensesPolicy } from './expenses.policy.js';

@Module({
  imports: [CashModule],
  providers: [ExpensesService, ExpensesPolicy],
  controllers: [ExpensesController, ExpenseCategoriesController],
  exports: [ExpensesService],
})
export class ExpensesModule {}
