import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { PrismaService } from '../prisma/prisma.service.js';

export interface CustomerLookupInput {
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
}

/** Identifica o cliente pelo telefone (reaproveitando cadastro existente) ou cria um novo. */
export async function findOrCreateCustomer(prisma: PrismaService, input: CustomerLookupInput) {
  if (input.customerId) {
    const existing = await prisma.customer.findUnique({ where: { id: input.customerId } });
    if (!existing) throw new NotFoundException('Cliente não encontrado');
    return existing;
  }

  if (!input.customerPhone || !input.customerName) {
    throw new BadRequestException('Informe nome e telefone do cliente');
  }

  const existing = await prisma.customer.findUnique({ where: { phone: input.customerPhone } });
  if (existing) return existing;

  return prisma.customer.create({
    data: { name: input.customerName, phone: input.customerPhone, email: input.customerEmail },
  });
}
