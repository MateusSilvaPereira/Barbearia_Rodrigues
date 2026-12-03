import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreatePromotionInput, UpdatePromotionInput } from './dto/promotion.schema.js';

@Injectable()
export class PromotionsService {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    const promotions = await this.prisma.promotion.findMany({ orderBy: { startDate: 'desc' } });
    const now = new Date();
    return promotions.map((p) => ({
      ...p,
      isCurrentlyActive: p.active && p.startDate <= now && p.endDate >= now,
    }));
  }

  async create(input: CreatePromotionInput) {
    if (new Date(input.startDate) > new Date(input.endDate)) {
      throw new BadRequestException('"startDate" deve ser anterior a "endDate"');
    }
    return this.prisma.promotion.create({
      data: {
        name: input.name,
        description: input.description,
        discountType: input.discountType,
        discountValue: input.discountValue,
        startDate: new Date(input.startDate),
        endDate: new Date(input.endDate),
      },
    });
  }

  async update(id: string, input: UpdatePromotionInput) {
    const promotion = await this.prisma.promotion.findUnique({ where: { id } });
    if (!promotion) throw new NotFoundException('Promoção não encontrada');
    return this.prisma.promotion.update({
      where: { id },
      data: {
        ...(input.name !== undefined && { name: input.name }),
        ...(input.description !== undefined && { description: input.description }),
        ...(input.discountValue !== undefined && { discountValue: input.discountValue }),
        ...(input.startDate !== undefined && { startDate: new Date(input.startDate) }),
        ...(input.endDate !== undefined && { endDate: new Date(input.endDate) }),
        ...(input.active !== undefined && { active: input.active }),
      },
    });
  }
}
