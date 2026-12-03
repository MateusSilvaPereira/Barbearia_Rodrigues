import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { PromotionsService } from './promotions.service.js';
import { PromotionsPolicy } from './promotions.policy.js';
import {
  createPromotionSchema,
  updatePromotionSchema,
  type CreatePromotionInput,
  type UpdatePromotionInput,
} from './dto/promotion.schema.js';

@Controller('promotions')
export class PromotionsController {
  constructor(private readonly promotions: PromotionsService) {}

  @Get()
  @Can(PromotionsPolicy, 'view')
  list() {
    return this.promotions.list();
  }

  @Post()
  @Can(PromotionsPolicy, 'manage')
  create(@Body({ schema: createPromotionSchema }) body: CreatePromotionInput) {
    return this.promotions.create(body);
  }

  @Patch(':id')
  @Can(PromotionsPolicy, 'manage')
  update(@Param('id') id: string, @Body({ schema: updatePromotionSchema }) body: UpdatePromotionInput) {
    return this.promotions.update(id, body);
  }
}
