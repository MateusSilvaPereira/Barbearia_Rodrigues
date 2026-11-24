import { Module } from '@nestjs/common';
import { CashService } from './cash.service.js';
import { CashController } from './cash.controller.js';
import { CashPolicy } from './cash.policy.js';

@Module({
  providers: [CashService, CashPolicy],
  controllers: [CashController],
  exports: [CashService],
})
export class CashModule {}
