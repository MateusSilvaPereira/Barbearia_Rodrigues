import { Module } from '@nestjs/common';
import { PaymentMethodsService } from './payment-methods.service.js';
import { PaymentMethodsController } from './payment-methods.controller.js';
import { PaymentMethodsPolicy } from './payment-methods.policy.js';

@Module({
  providers: [PaymentMethodsService, PaymentMethodsPolicy],
  controllers: [PaymentMethodsController],
  exports: [PaymentMethodsService],
})
export class PaymentMethodsModule {}
