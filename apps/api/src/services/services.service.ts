import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateServiceCategoryInput, UpdateServiceCategoryInput } from './dto/service-category.schema.js';
import type { CreateServiceInput, UpdateServiceInput } from './dto/service.schema.js';

@Injectable()
export class ServicesService {
  constructor(private readonly prisma: PrismaService) {}

  listCategories() {
    return this.prisma.serviceCategory.findMany({ orderBy: { position: 'asc' } });
  }

  createCategory(input: CreateServiceCategoryInput) {
    return this.prisma.serviceCategory.create({ data: input });
  }

  updateCategory(id: string, input: UpdateServiceCategoryInput) {
    return this.prisma.serviceCategory.update({ where: { id }, data: input });
  }

  async deleteCategory(id: string) {
    await this.prisma.serviceCategory.delete({ where: { id } });
  }

  async list(includeInactive: boolean) {
    return this.prisma.service.findMany({
      where: includeInactive ? { deletedAt: null } : { deletedAt: null, active: true },
      include: { category: true, barbers: { select: { barberId: true } } },
      orderBy: [{ category: { position: 'asc' } }, { name: 'asc' }],
    });
  }

  async findOne(id: string) {
    const service = await this.prisma.service.findUnique({
      where: { id },
      include: { category: true, barbers: { select: { barberId: true } } },
    });
    if (!service || service.deletedAt) throw new NotFoundException('Serviço não encontrado');
    return service;
  }

  create(input: CreateServiceInput) {
    return this.prisma.service.create({ data: input });
  }

  async update(id: string, input: UpdateServiceInput) {
    await this.findOne(id);
    return this.prisma.service.update({ where: { id }, data: input });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.service.update({
      where: { id },
      data: { active: false, deletedAt: new Date() },
    });
  }
}
