import { Module } from '@nestjs/common';
import { CashModule } from '../cash/cash.module.js';
import { LoyaltyModule } from '../loyalty/loyalty.module.js';
import { PackagesService } from './packages.service.js';
import { PackagesController } from './packages.controller.js';
import { PackagesPolicy } from './packages.policy.js';

@Module({
  imports: [CashModule, LoyaltyModule],
  providers: [PackagesService, PackagesPolicy],
  controllers: [PackagesController],
  exports: [PackagesService],
})
export class PackagesModule {}
