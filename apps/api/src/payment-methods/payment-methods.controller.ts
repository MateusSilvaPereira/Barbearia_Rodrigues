import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { PaymentMethodsService } from './payment-methods.service.js';
import { PaymentMethodsPolicy } from './payment-methods.policy.js';
import {
  createPaymentMethodSchema,
  updatePaymentMethodSchema,
  type CreatePaymentMethodInput,
  type UpdatePaymentMethodInput,
} from './dto/payment-method.schema.js';

@Controller('payment-methods')
export class PaymentMethodsController {
  constructor(private readonly paymentMethods: PaymentMethodsService) {}

  @Get()
  @Can(PaymentMethodsPolicy, 'view')
  list(@Query('includeInactive') includeInactive?: string) {
    return this.paymentMethods.list(includeInactive === 'true');
  }

  @Post()
  @Can(PaymentMethodsPolicy, 'manage')
  create(@Body({ schema: createPaymentMethodSchema }) body: CreatePaymentMethodInput) {
    return this.paymentMethods.create(body);
  }

  @Patch(':id')
  @Can(PaymentMethodsPolicy, 'manage')
  update(@Param('id') id: string, @Body({ schema: updatePaymentMethodSchema }) body: UpdatePaymentMethodInput) {
    return this.paymentMethods.update(id, body);
  }
}
