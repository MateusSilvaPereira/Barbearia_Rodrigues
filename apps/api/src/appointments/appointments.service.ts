import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { addMinutes } from 'date-fns';
import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { AvailabilityService } from '../availability/availability.service.js';
import { dateStringInTimeZone } from '../common/timezone.js';
import { findOrCreateCustomer } from '../common/find-or-create-customer.js';
import type {
  CancelAppointmentInput,
  CreateAppointmentInput,
  RescheduleAppointmentInput,
  UpdateAppointmentStatusInput,
} from './dto/appointment.schema.js';

const APPOINTMENT_INCLUDE = {
  customer: { select: { id: true, name: true, phone: true } },
  barber: { select: { id: true, name: true, photoUrl: true } },
  items: { include: { service: { select: { id: true, name: true } } } },
  statusHistory: { orderBy: { createdAt: 'asc' as const } },
} satisfies Prisma.AppointmentInclude;

const ACTIVE_STATUSES = ['REQUESTED', 'CONFIRMED', 'AWAITING_CUSTOMER', 'IN_PROGRESS'] as const;

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  REQUESTED: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['AWAITING_CUSTOMER', 'IN_PROGRESS', 'CANCELLED', 'NO_SHOW'],
  AWAITING_CUSTOMER: ['IN_PROGRESS', 'CANCELLED', 'NO_SHOW'],
  IN_PROGRESS: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: [],
};

interface DriverAdapterErrorMeta {
  code?: string;
  driverAdapterError?: { cause?: { code?: string; originalCode?: string } };
}

/**
 * Detecta a violação da constraint de exclusão `appointment_no_overlap` (PostgreSQL 23P01).
 * O código Prisma que embrulha esse erro varia por versão/engine (P2002, P2004, P2039 já
 * observados); por isso checamos também a causa original do driver, não só `error.code`.
 */
function isScheduleConflict(error: unknown) {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return false;
  if (['P2002', 'P2004', 'P2039'].includes(error.code)) return true;
  const meta = error.meta as DriverAdapterErrorMeta | undefined;
  const cause = meta?.driverAdapterError?.cause;
  return meta?.code === '23P01' || cause?.code === '23P01' || cause?.originalCode === '23P01';
}

interface CreateContext {
  createdByUserId?: string;
  source: 'ONLINE' | 'ADMIN';
  allowOverride?: boolean;
}

@Injectable()
export class AppointmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly availability: AvailabilityService,
  ) {}

  async list(params: { from: Date; to: Date; barberId?: string }) {
    return this.prisma.appointment.findMany({
      where: {
        startAt: { lt: params.to },
        endAt: { gt: params.from },
        ...(params.barberId ? { barberId: params.barberId } : {}),
      },
      include: APPOINTMENT_INCLUDE,
      orderBy: { startAt: 'asc' },
    });
  }

  async findOne(id: string) {
    const appointment = await this.prisma.appointment.findUnique({
      where: { id },
      include: APPOINTMENT_INCLUDE,
    });
    if (!appointment) throw new NotFoundException('Agendamento não encontrado');
    return appointment;
  }

  async create(input: CreateAppointmentInput, ctx: CreateContext) {
    const services = await this.prisma.service.findMany({
      where: { id: { in: input.serviceIds } },
    });
    if (services.length !== input.serviceIds.length) {
      throw new NotFoundException('Um ou mais serviços não foram encontrados');
    }
    for (const service of services) {
      if (service.deletedAt || !service.active) {
        throw new NotFoundException('Serviço não encontrado');
      }
    }
    const serviceMap = new Map(services.map((s) => [s.id, s]));
    const orderedServices = input.serviceIds.map((id) => serviceMap.get(id)!);
    const totalDurationMinutes = orderedServices.reduce((sum, s) => sum + s.durationMinutes, 0);

    const startAt = new Date(input.startAt);
    const endAt = addMinutes(startAt, totalDurationMinutes);

    const settings = await this.prisma.businessSettings.findFirst();
    const timezone = settings?.timezone ?? 'America/Sao_Paulo';
    const dateStr = dateStringInTimeZone(startAt, timezone);

    let barberCandidates: string[];

    if (ctx.allowOverride) {
      if (!input.barberId) {
        throw new BadRequestException('Selecione um barbeiro para o encaixe');
      }
      barberCandidates = [input.barberId];
    } else {
      const slots = await this.availability.getAvailableSlots({
        serviceIds: input.serviceIds,
        date: dateStr,
        barberId: input.barberId,
      });
      const match = slots.find((s) => s.startAt === startAt.toISOString());
      if (!match) {
        throw new ConflictException('Esse horário não está mais disponível. Escolha outro.');
      }
      barberCandidates = input.barberId ? [input.barberId] : match.barberIds;
    }

    const customer = await findOrCreateCustomer(this.prisma, input);

    for (const barberId of barberCandidates) {
      try {
        return await this.prisma.$transaction(async (tx) => {
          const appointment = await tx.appointment.create({
            data: {
              customerId: customer.id,
              barberId,
              createdByUserId: ctx.createdByUserId,
              source: ctx.source,
              startAt,
              endAt,
              status: 'CONFIRMED',
              notes: input.notes,
              items: {
                create: orderedServices.map((service) => ({
                  serviceId: service.id,
                  priceAtBooking: service.price,
                  durationAtBooking: service.durationMinutes,
                })),
              },
              statusHistory: {
                create: [{ toStatus: 'CONFIRMED', changedByUserId: ctx.createdByUserId }],
              },
            },
            include: APPOINTMENT_INCLUDE,
          });
          return appointment;
        });
      } catch (error) {
        if (isScheduleConflict(error)) continue;
        throw error;
      }
    }

    throw new ConflictException(
      'Esse horário acabou de ser reservado por outro cliente. Escolha outro horário.',
    );
  }

  async reschedule(id: string, input: RescheduleAppointmentInput, userId?: string) {
    const appointment = await this.findOne(id);
    if (!ACTIVE_STATUSES.includes(appointment.status as (typeof ACTIVE_STATUSES)[number])) {
      throw new BadRequestException('Este agendamento não pode mais ser remarcado');
    }

    const durationMinutes = appointment.items.reduce((sum, i) => sum + i.durationAtBooking, 0) || 30;
    const startAt = new Date(input.startAt);
    const endAt = addMinutes(startAt, durationMinutes);
    const barberId = input.barberId ?? appointment.barberId;

    const settings = await this.prisma.businessSettings.findFirst();
    const timezone = settings?.timezone ?? 'America/Sao_Paulo';
    const dateStr = dateStringInTimeZone(startAt, timezone);

    const slots = await this.availability.getAvailableSlots({
      serviceIds: appointment.items.map((i) => i.serviceId),
      date: dateStr,
      barberId,
    });
    const match = slots.find((s) => s.startAt === startAt.toISOString());
    if (!match) {
      throw new ConflictException('Esse horário não está disponível. Escolha outro.');
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        await tx.appointmentStatusHistory.create({
          data: {
            appointmentId: id,
            fromStatus: appointment.status,
            toStatus: appointment.status,
            changedByUserId: userId,
            reason: input.reason ?? 'Remarcação de horário',
          },
        });
        return tx.appointment.update({
          where: { id },
          data: { startAt, endAt, barberId },
          include: APPOINTMENT_INCLUDE,
        });
      });
    } catch (error) {
      if (isScheduleConflict(error)) {
        throw new ConflictException(
          'Esse horário acabou de ser reservado por outro cliente. Escolha outro horário.',
        );
      }
      throw error;
    }
  }

  async cancel(id: string, input: CancelAppointmentInput, userId?: string) {
    return this.updateStatus(id, { status: 'CANCELLED', reason: input.reason }, userId, {
      cancelReason: input.reason,
      cancelledAt: new Date(),
      cancelledByUserId: userId,
    });
  }

  async updateStatus(
    id: string,
    input: UpdateAppointmentStatusInput,
    userId?: string,
    extraData: Record<string, unknown> = {},
  ) {
    const appointment = await this.findOne(id);
    const allowed = ALLOWED_TRANSITIONS[appointment.status] ?? [];
    if (!allowed.includes(input.status)) {
      throw new BadRequestException(
        `Não é possível mudar de "${appointment.status}" para "${input.status}"`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.appointmentStatusHistory.create({
        data: {
          appointmentId: id,
          fromStatus: appointment.status,
          toStatus: input.status,
          changedByUserId: userId,
          reason: input.reason,
        },
      });
      return tx.appointment.update({
        where: { id },
        data: { status: input.status, ...extraData },
        include: APPOINTMENT_INCLUDE,
      });
    });
  }

}
