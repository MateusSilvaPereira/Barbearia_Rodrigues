import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateSupplierInput, UpdateSupplierInput } from './dto/supplier.schema.js';

@Injectable()
export class SuppliersService {
  constructor(private readonly prisma: PrismaService) {}

  list(includeInactive = false) {
    return this.prisma.supplier.findMany({
      where: { deletedAt: null, ...(includeInactive ? {} : { active: true }) },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: string) {
    const supplier = await this.prisma.supplier.findUnique({ where: { id } });
    if (!supplier || supplier.deletedAt) throw new NotFoundException('Fornecedor não encontrado');
    return supplier;
  }

  create(input: CreateSupplierInput) {
    return this.prisma.supplier.create({ data: input });
  }

  async update(id: string, input: UpdateSupplierInput) {
    await this.findOne(id);
    return this.prisma.supplier.update({ where: { id }, data: input });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.supplier.update({ where: { id }, data: { active: false, deletedAt: new Date() } });
  }
}
