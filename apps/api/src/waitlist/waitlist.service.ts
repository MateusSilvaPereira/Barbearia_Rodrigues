import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { findOrCreateCustomer } from '../common/find-or-create-customer.js';
import type { CreateWaitlistEntryInput } from './dto/waitlist.schema.js';

const DEFAULT_SERVICE_MINUTES = 30;

const WAITLIST_INCLUDE = {
  customer: { select: { id: true, name: true, phone: true } },
  service: { select: { id: true, name: true, durationMinutes: true } },
  barber: { select: { id: true, name: true } },
};

@Injectable()
export class WaitlistService {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    const entries = await this.prisma.waitlistEntry.findMany({
      where: { status: { in: ['WAITING', 'IN_SERVICE'] } },
      include: WAITLIST_INCLUDE,
      orderBy: { arrivedAt: 'asc' },
    });

    let aheadMinutes = 0;
    return entries.map((entry, index) => {
      if (entry.status === 'IN_SERVICE') {
        return { ...entry, position: 0, estimatedWaitMinutes: 0 };
      }
      const position = entries.slice(0, index).filter((e) => e.status === 'WAITING').length + 1;
      const estimate = aheadMinutes;
      aheadMinutes += entry.service?.durationMinutes ?? DEFAULT_SERVICE_MINUTES;
      return { ...entry, position, estimatedWaitMinutes: estimate };
    });
  }

  async add(input: CreateWaitlistEntryInput) {
    const customer = await findOrCreateCustomer(this.prisma, input);
    return this.prisma.waitlistEntry.create({
      data: {
        customerId: customer.id,
        serviceId: input.serviceId,
        barberId: input.barberId,
        status: 'WAITING',
      },
      include: WAITLIST_INCLUDE,
    });
  }

  private async findActive(id: string) {
    const entry = await this.prisma.waitlistEntry.findUnique({ where: { id } });
    if (!entry) throw new NotFoundException('Registro da fila não encontrado');
    return entry;
  }

  async start(id: string) {
    const entry = await this.findActive(id);
    if (entry.status !== 'WAITING') {
      throw new BadRequestException('Este cliente não está aguardando na fila');
    }
    return this.prisma.waitlistEntry.update({
      where: { id },
      data: { status: 'IN_SERVICE', startedAt: new Date() },
      include: WAITLIST_INCLUDE,
    });
  }

  async complete(id: string) {
    const entry = await this.findActive(id);
    if (entry.status !== 'IN_SERVICE') {
      throw new BadRequestException('Este atendimento ainda não foi iniciado');
    }
    return this.prisma.waitlistEntry.update({
      where: { id },
      data: { status: 'COMPLETED', completedAt: new Date() },
      include: WAITLIST_INCLUDE,
    });
  }

  async remove(id: string) {
    await this.findActive(id);
    await this.prisma.waitlistEntry.update({ where: { id }, data: { status: 'REMOVED' } });
  }
}
