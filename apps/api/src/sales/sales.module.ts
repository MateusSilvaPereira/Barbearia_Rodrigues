import { Module } from '@nestjs/common';
import { CashModule } from '../cash/cash.module.js';
import { SalesService } from './sales.service.js';
import { SalesController } from './sales.controller.js';
import { SalesPolicy } from './sales.policy.js';

@Module({
  imports: [CashModule],
  providers: [SalesService, SalesPolicy],
  controllers: [SalesController],
  exports: [SalesService],
})
export class SalesModule {}
