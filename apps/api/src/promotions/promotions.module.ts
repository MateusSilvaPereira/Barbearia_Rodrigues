import { Module } from '@nestjs/common';
import { PromotionsService } from './promotions.service.js';
import { PromotionsController } from './promotions.controller.js';
import { PromotionsPolicy } from './promotions.policy.js';

@Module({
  providers: [PromotionsService, PromotionsPolicy],
  controllers: [PromotionsController],
  exports: [PromotionsService],
})
export class PromotionsModule {}
