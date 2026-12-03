import { Module } from '@nestjs/common';
import { CouponsService } from './coupons.service.js';
import { CouponsController } from './coupons.controller.js';
import { CouponsPolicy } from './coupons.policy.js';

@Module({
  providers: [CouponsService, CouponsPolicy],
  controllers: [CouponsController],
  exports: [CouponsService],
})
export class CouponsModule {}
