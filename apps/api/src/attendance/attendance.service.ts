import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { AppointmentsService } from '../appointments/appointments.service.js';
import type {
  AddAttendanceItemInput,
  CancelAttendanceInput,
  CancelAttendanceItemInput,
  StartAttendanceInput,
} from './dto/attendance.schema.js';

const ATTENDANCE_INCLUDE = {
  customer: { select: { id: true, name: true, phone: true } },
  barber: { select: { id: true, name: true } },
  sale: { select: { id: true } },
  items: {
    include: {
      service: { select: { id: true, name: true } },
      product: { select: { id: true, name: true, unit: true } },
    },
  },
  appointment: { select: { id: true, startAt: true } },
  waitlistEntry: { select: { id: true } },
} satisfies Prisma.AttendanceRecordInclude;

function isUniqueViolation(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}

@Injectable()
export class AttendanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly appointments: AppointmentsService,
  ) {}

  async list(status?: 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED') {
    const records = await this.prisma.attendanceRecord.findMany({
      where: status ? { status } : { status: 'IN_PROGRESS' },
      include: ATTENDANCE_INCLUDE,
      orderBy: { startedAt: 'desc' },
    });
    return records.map((r) => ({ ...r, totalAmount: this.totalOf(r) }));
  }

  async findOne(id: string) {
    const record = await this.prisma.attendanceRecord.findUnique({
      where: { id },
      include: ATTENDANCE_INCLUDE,
    });
    if (!record) throw new NotFoundException('Atendimento não encontrado');
    return { ...record, totalAmount: this.totalOf(record) };
  }

  async start(input: StartAttendanceInput, userId?: string) {
    try {
      if (input.appointmentId) {
        const appointment = await this.prisma.appointment.findUnique({
          where: { id: input.appointmentId },
          include: { items: true },
        });
        if (!appointment) throw new NotFoundException('Agendamento não encontrado');
        if (!['CONFIRMED', 'AWAITING_CUSTOMER'].includes(appointment.status)) {
          throw new BadRequestException('Este agendamento não está pronto para iniciar atendimento');
        }

        const record = await this.prisma.attendanceRecord.create({
          data: {
            appointmentId: appointment.id,
            customerId: appointment.customerId,
            barberId: appointment.barberId,
            items: {
              create: appointment.items.map((item) => ({
                type: 'SERVICE',
                serviceId: item.serviceId,
                barberId: appointment.barberId,
                quantity: 1,
                unitPrice: item.priceAtBooking,
                discount: 0,
                totalPrice: item.priceAtBooking,
              })),
            },
          },
          include: ATTENDANCE_INCLUDE,
        });

        await this.appointments.updateStatus(appointment.id, { status: 'IN_PROGRESS' }, userId);
        return record;
      }

      const waitlistEntry = await this.prisma.waitlistEntry.findUniqueOrThrow({
        where: { id: input.waitlistEntryId },
      });
      if (!['WAITING', 'IN_SERVICE'].includes(waitlistEntry.status)) {
        throw new BadRequestException('Este cliente não está na fila de espera');
      }
      const barberId = input.barberId ?? waitlistEntry.barberId;
      if (!barberId) throw new BadRequestException('Selecione o barbeiro responsável');
      if (!waitlistEntry.customerId) throw new BadRequestException('Registro da fila sem cliente associado');

      const record = await this.prisma.attendanceRecord.create({
        data: {
          waitlistEntryId: waitlistEntry.id,
          customerId: waitlistEntry.customerId,
          barberId,
          items: waitlistEntry.serviceId
            ? {
                create: await this.buildServiceItem(waitlistEntry.serviceId, barberId, 1, 0),
              }
            : undefined,
        },
        include: ATTENDANCE_INCLUDE,
      });

      await this.prisma.waitlistEntry.update({
        where: { id: waitlistEntry.id },
        data: { status: 'IN_SERVICE', startedAt: waitlistEntry.startedAt ?? new Date() },
      });

      return record;
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('Já existe um atendimento iniciado para este registro');
      }
      throw error;
    }
  }

  private async buildServiceItem(serviceId: string, barberId: string, quantity: number, discount: number) {
    const service = await this.prisma.service.findUniqueOrThrow({ where: { id: serviceId } });
    const totalPrice = service.price.times(quantity).minus(discount);
    return [
      {
        type: 'SERVICE' as const,
        serviceId,
        barberId,
        quantity,
        unitPrice: service.price,
        discount,
        totalPrice,
      },
    ];
  }

  private async buildProductItem(productId: string, barberId: string, quantity: number, discount: number) {
    const product = await this.prisma.product.findUniqueOrThrow({ where: { id: productId } });
    if (product.currentStock.lessThan(quantity)) {
      throw new BadRequestException(`Estoque insuficiente de "${product.name}" (disponível: ${product.currentStock})`);
    }
    const totalPrice = product.salePrice.times(quantity).minus(discount);
    return {
      type: 'PRODUCT' as const,
      productId,
      barberId,
      quantity,
      unitPrice: product.salePrice,
      discount,
      totalPrice,
    };
  }

  async addItem(attendanceId: string, input: AddAttendanceItemInput) {
    const record = await this.findOne(attendanceId);
    if (record.status !== 'IN_PROGRESS') {
      throw new BadRequestException('Este atendimento já foi encerrado');
    }

    const itemData = input.serviceId
      ? (await this.buildServiceItem(input.serviceId, record.barberId, input.quantity, input.discount))[0]
      : await this.buildProductItem(input.productId!, record.barberId, input.quantity, input.discount);

    return this.prisma.attendanceItem.create({
      data: { ...itemData, attendanceRecordId: attendanceId },
      include: {
        service: { select: { id: true, name: true } },
        product: { select: { id: true, name: true, unit: true } },
      },
    });
  }

  async cancelItem(attendanceId: string, itemId: string, input: CancelAttendanceItemInput) {
    const record = await this.findOne(attendanceId);
    if (record.status !== 'IN_PROGRESS') {
      throw new BadRequestException('Este atendimento já foi encerrado');
    }
    const item = record.items.find((i) => i.id === itemId);
    if (!item) throw new NotFoundException('Item não encontrado nesta comanda');
    if (item.cancelledAt) throw new BadRequestException('Este item já está cancelado');

    return this.prisma.attendanceItem.update({
      where: { id: itemId },
      data: { cancelledAt: new Date(), cancelReason: input.reason },
    });
  }

  async finish(attendanceId: string, userId?: string) {
    const record = await this.findOne(attendanceId);
    if (record.status !== 'IN_PROGRESS') {
      throw new BadRequestException('Este atendimento já foi encerrado');
    }
    const activeItems = record.items.filter((i) => !i.cancelledAt);
    if (activeItems.length === 0) {
      throw new BadRequestException('Adicione ao menos um serviço antes de concluir o atendimento');
    }

    const updated = await this.prisma.attendanceRecord.update({
      where: { id: attendanceId },
      data: { status: 'COMPLETED', finishedAt: new Date() },
      include: ATTENDANCE_INCLUDE,
    });

    if (record.appointmentId) {
      await this.appointments.updateStatus(record.appointmentId, { status: 'COMPLETED' }, userId);
    }
    if (record.waitlistEntryId) {
      await this.prisma.waitlistEntry.update({
        where: { id: record.waitlistEntryId },
        data: { status: 'COMPLETED', completedAt: new Date() },
      });
    }

    return { ...updated, totalAmount: this.totalOf(updated) };
  }

  async cancel(attendanceId: string, input: CancelAttendanceInput, userId?: string) {
    const record = await this.findOne(attendanceId);
    if (record.status !== 'IN_PROGRESS') {
      throw new BadRequestException('Este atendimento já foi encerrado');
    }

    const updated = await this.prisma.attendanceRecord.update({
      where: { id: attendanceId },
      data: { status: 'CANCELLED', notes: input.reason },
      include: ATTENDANCE_INCLUDE,
    });

    if (record.appointmentId) {
      await this.appointments.cancel(record.appointmentId, { reason: input.reason }, userId);
    }
    if (record.waitlistEntryId) {
      await this.prisma.waitlistEntry.update({
        where: { id: record.waitlistEntryId },
        data: { status: 'REMOVED' },
      });
    }

    return updated;
  }

  /** Soma dos itens não cancelados — valor que seguirá para o PDV na Fase 4. */
  totalOf(record: { items: { cancelledAt: Date | null; totalPrice: Prisma.Decimal }[] }) {
    return record.items
      .filter((i) => !i.cancelledAt)
      .reduce((sum, i) => sum.plus(i.totalPrice), new Prisma.Decimal(0));
  }
}
