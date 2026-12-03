import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma, type Customer } from '../generated/prisma/client.js';
import type { UpdateCustomerInput } from './dto/customer.schema.js';

const UPCOMING_STATUSES = ['REQUESTED', 'CONFIRMED', 'AWAITING_CUSTOMER'] as const;
const INACTIVE_DAYS_THRESHOLD = 90;
const FREQUENT_VISITS_THRESHOLD = 5;

type Segment = 'inactive' | 'birthday' | 'frequent';

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  private async withStats(customer: Customer) {
    const [lastVisit, nextAppointment, completedCount, spentAgg] = await Promise.all([
      this.prisma.appointment.findFirst({
        where: { customerId: customer.id, status: 'COMPLETED' },
        orderBy: { startAt: 'desc' },
        select: { startAt: true },
      }),
      this.prisma.appointment.findFirst({
        where: {
          customerId: customer.id,
          status: { in: [...UPCOMING_STATUSES] },
          startAt: { gte: new Date() },
        },
        orderBy: { startAt: 'asc' },
        select: { id: true, startAt: true, barber: { select: { name: true } } },
      }),
      this.prisma.appointment.count({ where: { customerId: customer.id, status: 'COMPLETED' } }),
      this.prisma.attendanceItem.aggregate({
        where: { attendanceRecord: { customerId: customer.id, status: 'COMPLETED' } },
        _sum: { totalPrice: true },
      }),
    ]);

    const totalSpent = spentAgg._sum.totalPrice ?? new Prisma.Decimal(0);
    const averageTicket = completedCount > 0 ? totalSpent.dividedBy(completedCount) : new Prisma.Decimal(0);

    return {
      ...customer,
      lastVisit: lastVisit?.startAt ?? null,
      nextAppointment,
      completedCount,
      totalSpent,
      averageTicket,
    };
  }

  async list(params: { search?: string; segment?: Segment }) {
    const where: Prisma.CustomerWhereInput = { deletedAt: null };
    if (params.search) {
      where.OR = [
        { name: { contains: params.search, mode: 'insensitive' } },
        { phone: { contains: params.search } },
      ];
    }

    const customers = await this.prisma.customer.findMany({ where, orderBy: { name: 'asc' } });
    const withStats = await Promise.all(customers.map((c) => this.withStats(c)));

    if (params.segment === 'inactive') {
      const cutoff = Date.now() - INACTIVE_DAYS_THRESHOLD * 24 * 60 * 60 * 1000;
      return withStats.filter((c) => !c.lastVisit || c.lastVisit.getTime() < cutoff);
    }
    if (params.segment === 'birthday') {
      const month = new Date().getMonth();
      return withStats.filter((c) => c.birthDate && c.birthDate.getUTCMonth() === month);
    }
    if (params.segment === 'frequent') {
      return withStats.filter((c) => c.completedCount >= FREQUENT_VISITS_THRESHOLD);
    }
    return withStats;
  }

  async findOne(id: string) {
    const customer = await this.prisma.customer.findUnique({
      where: { id },
      include: { favoriteBarber: { select: { id: true, name: true } } },
    });
    if (!customer || customer.deletedAt) throw new NotFoundException('Cliente não encontrado');

    const [withStats, appointments, loyaltyAccount, packageBalances] = await Promise.all([
      this.withStats(customer),
      this.prisma.appointment.findMany({
        where: { customerId: id },
        orderBy: { startAt: 'desc' },
        take: 30,
        include: { barber: { select: { name: true } }, items: { include: { service: { select: { name: true } } } } },
      }),
      this.prisma.loyaltyAccount.findUnique({ where: { customerId: id } }),
      this.prisma.customerPackageBalance.findMany({
        where: { customerId: id },
        include: { package: { select: { name: true } } },
        orderBy: { purchasedAt: 'desc' },
      }),
    ]);

    return { ...withStats, appointments, loyaltyAccount, packageBalances };
  }

  /** Perfil enxuto para o próprio cliente consultar — nunca inclui `notes` (observações internas). */
  async findSelf(customerId: string) {
    const customer = await this.prisma.customer.findUnique({ where: { id: customerId } });
    if (!customer) throw new NotFoundException('Cliente não encontrado');
    const { notes: _notes, ...rest } = await this.withStats(customer);
    return rest;
  }

  async selfAppointments(customerId: string) {
    return this.prisma.appointment.findMany({
      where: { customerId },
      orderBy: { startAt: 'desc' },
      include: { barber: { select: { name: true } }, items: { include: { service: { select: { name: true } } } } },
    });
  }

  async update(id: string, input: UpdateCustomerInput) {
    await this.findOne(id);
    const { birthDate, ...rest } = input;
    return this.prisma.customer.update({
      where: { id },
      data: { ...rest, birthDate: birthDate === undefined ? undefined : birthDate ? new Date(birthDate) : null },
    });
  }
}
