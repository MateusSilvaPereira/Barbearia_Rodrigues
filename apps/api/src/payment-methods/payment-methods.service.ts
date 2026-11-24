import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreatePaymentMethodInput, UpdatePaymentMethodInput } from './dto/payment-method.schema.js';

@Injectable()
export class PaymentMethodsService {
  constructor(private readonly prisma: PrismaService) {}

  list(includeInactive = false) {
    return this.prisma.paymentMethod.findMany({
      where: includeInactive ? {} : { active: true },
      orderBy: { position: 'asc' },
    });
  }

  create(input: CreatePaymentMethodInput) {
    return this.prisma.paymentMethod.create({ data: input });
  }

  async update(id: string, input: UpdatePaymentMethodInput) {
    const existing = await this.prisma.paymentMethod.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Forma de pagamento não encontrada');
    return this.prisma.paymentMethod.update({ where: { id }, data: input });
  }
}
