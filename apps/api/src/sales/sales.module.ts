import { Module } from '@nestjs/common';
import { CashModule } from '../cash/cash.module.js';
import { CommissionsModule } from '../commissions/commissions.module.js';
import { LoyaltyModule } from '../loyalty/loyalty.module.js';
import { CouponsModule } from '../coupons/coupons.module.js';
import { SalesService } from './sales.service.js';
import { SalesController } from './sales.controller.js';
import { SalesPolicy } from './sales.policy.js';

@Module({
  imports: [CashModule, CommissionsModule, LoyaltyModule, CouponsModule],
  providers: [SalesService, SalesPolicy],
  controllers: [SalesController],
  exports: [SalesService],
})
export class SalesModule {}
