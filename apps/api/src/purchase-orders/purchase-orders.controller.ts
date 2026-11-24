import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { PurchaseOrdersService } from './purchase-orders.service.js';
import { PurchaseOrdersPolicy } from './purchase-orders.policy.js';
import {
  createPurchaseOrderSchema,
  receivePurchaseOrderSchema,
  type CreatePurchaseOrderInput,
  type ReceivePurchaseOrderInput,
} from './dto/purchase-order.schema.js';
import type { AuthUser } from '../users/user.types.js';

@Controller('purchase-orders')
@Can(PurchaseOrdersPolicy, 'manage')
export class PurchaseOrdersController {
  constructor(private readonly purchaseOrders: PurchaseOrdersService) {}

  @Get()
  list(@Query('status') status?: 'DRAFT' | 'ORDERED' | 'PARTIALLY_RECEIVED' | 'RECEIVED' | 'CANCELLED') {
    return this.purchaseOrders.list(status);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.purchaseOrders.findOne(id);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body({ schema: createPurchaseOrderSchema }) body: CreatePurchaseOrderInput) {
    return this.purchaseOrders.create(body, user.id);
  }

  @Patch(':id/confirm')
  confirm(@Param('id') id: string) {
    return this.purchaseOrders.confirmOrder(id);
  }

  @Patch(':id/cancel')
  cancel(@Param('id') id: string) {
    return this.purchaseOrders.cancel(id);
  }

  @Post(':id/receive')
  receive(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body({ schema: receivePurchaseOrderSchema }) body: ReceivePurchaseOrderInput,
  ) {
    return this.purchaseOrders.receive(id, body, user.id);
  }
}
