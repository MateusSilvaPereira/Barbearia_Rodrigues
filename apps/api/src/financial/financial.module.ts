import { Module } from '@nestjs/common';
import { CommissionsModule } from '../commissions/commissions.module.js';
import { FinancialService } from './financial.service.js';
import { FinancialController } from './financial.controller.js';
import { FinancialPolicy } from './financial.policy.js';

@Module({
  imports: [CommissionsModule],
  providers: [FinancialService, FinancialPolicy],
  controllers: [FinancialController],
})
export class FinancialModule {}
