import { Module } from '@nestjs/common';
import { LoyaltyService } from './loyalty.service.js';
import { LoyaltyController } from './loyalty.controller.js';
import { LoyaltyPolicy } from './loyalty.policy.js';

@Module({
  providers: [LoyaltyService, LoyaltyPolicy],
  controllers: [LoyaltyController],
  exports: [LoyaltyService],
})
export class LoyaltyModule {}
