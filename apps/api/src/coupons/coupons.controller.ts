import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { CouponsService } from './coupons.service.js';
import { CouponsPolicy } from './coupons.policy.js';
import {
  createCouponSchema,
  updateCouponSchema,
  type CreateCouponInput,
  type UpdateCouponInput,
} from './dto/coupon.schema.js';

@Controller()
export class CouponsController {
  constructor(private readonly coupons: CouponsService) {}

  @Get('coupons')
  @Can(CouponsPolicy, 'manage')
  list() {
    return this.coupons.list();
  }

  @Post('coupons')
  @Can(CouponsPolicy, 'manage')
  create(@Body({ schema: createCouponSchema }) body: CreateCouponInput) {
    return this.coupons.create(body);
  }

  @Patch('coupons/:id')
  @Can(CouponsPolicy, 'manage')
  update(@Param('id') id: string, @Body({ schema: updateCouponSchema }) body: UpdateCouponInput) {
    return this.coupons.update(id, body);
  }

  @Get('coupons/:code/preview')
  @Can(CouponsPolicy, 'use')
  preview(@Param('code') code: string, @Query('subtotal') subtotal: string) {
    return this.coupons.preview(code, Number(subtotal));
  }
}
