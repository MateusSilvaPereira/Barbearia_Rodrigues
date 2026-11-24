import { Module } from '@nestjs/common';
import { FinancialService } from './financial.service.js';
import { FinancialController } from './financial.controller.js';
import { FinancialPolicy } from './financial.policy.js';

@Module({
  providers: [FinancialService, FinancialPolicy],
  controllers: [FinancialController],
})
export class FinancialModule {}
