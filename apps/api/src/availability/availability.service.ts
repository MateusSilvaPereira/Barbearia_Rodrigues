import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { addMinutes } from 'date-fns';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  dateStringInTimeZone,
  isValidDateString,
  weekdayOfDateString,
  zonedWallTimeToUtc,
} from '../common/timezone.js';

const SLOT_GRANULARITY_MINUTES = 15;

export interface AvailableSlot {
  startAt: string;
  endAt: string;
  barberIds: string[];
}

export interface GetAvailableSlotsParams {
  serviceIds: string[];
  date: string;
  barberId?: string;
}

@Injectable()
export class AvailabilityService {
  constructor(private readonly prisma: PrismaService) {}

  async getAvailableSlots(params: GetAvailableSlotsParams): Promise<AvailableSlot[]> {
    if (!isValidDateString(params.date)) {
      throw new BadRequestException('Data inválida, use o formato AAAA-MM-DD');
    }
    if (params.serviceIds.length === 0) {
      throw new BadRequestException('Informe ao menos um serviço');
    }

    const services = await this.prisma.service.findMany({
      where: { id: { in: params.serviceIds } },
    });
    if (services.length !== params.serviceIds.length) {
      throw new NotFoundException('Um ou mais serviços não foram encontrados');
    }
    for (const service of services) {
      if (service.deletedAt || !service.active) {
        throw new NotFoundException('Serviço não encontrado');
      }
      if (!service.onlineBooking) {
        throw new BadRequestException(
          `O serviço "${service.name}" não está disponível para agendamento online`,
        );
      }
    }

    const totalDurationMinutes = services.reduce((sum, s) => sum + s.durationMinutes, 0);
    const totalBufferMinutes = services.reduce((sum, s) => sum + s.bufferMinutes, 0);

    const settings = await this.prisma.businessSettings.findFirst();
    const timezone = settings?.timezone ?? 'America/Sao_Paulo';
    const minNoticeMinutes = settings?.minBookingNoticeMinutes ?? 60;
    const maxHorizonDays = settings?.maxBookingHorizonDays ?? 60;

    const now = new Date();
    const todayStr = dateStringInTimeZone(now, timezone);
    const maxDateStr = dateStringInTimeZone(addMinutes(now, maxHorizonDays * 24 * 60), timezone);
    if (params.date < todayStr) {
      throw new BadRequestException('Não é possível consultar uma data no passado');
    }
    if (params.date > maxDateStr) {
      throw new BadRequestException(
        `Agendamentos só podem ser feitos até ${maxHorizonDays} dias de antecedência`,
      );
    }

    const holiday = await this.prisma.holiday.findFirst({
      where: { date: new Date(`${params.date}T00:00:00Z`), closed: true },
    });
    if (holiday) return [];

    const weekday = weekdayOfDateString(params.date);
    const businessHours = await this.prisma.businessHours.findUnique({ where: { weekday } });
    if (businessHours?.closed) return [];

    const barbers = await this.prisma.barber.findMany({
      where: {
        deletedAt: null,
        status: 'ACTIVE',
        ...(params.barberId ? { id: params.barberId } : {}),
        AND: params.serviceIds.map((serviceId) => ({ services: { some: { serviceId } } })),
      },
      include: { schedules: { where: { weekday } } },
    });

    const earliestStart = addMinutes(now, minNoticeMinutes);
    const slotMap = new Map<string, AvailableSlot>();

    for (const barber of barbers) {
      const schedule = barber.schedules[0];
      if (!schedule) continue;

      const workStart = zonedWallTimeToUtc(params.date, schedule.startTime, timezone);
      const workEnd = zonedWallTimeToUtc(params.date, schedule.endTime, timezone);
      const breakStart = schedule.breakStart
        ? zonedWallTimeToUtc(params.date, schedule.breakStart, timezone)
        : null;
      const breakEnd = schedule.breakEnd
        ? zonedWallTimeToUtc(params.date, schedule.breakEnd, timezone)
        : null;

      const occupiedDuration = totalDurationMinutes + totalBufferMinutes;

      const [existingAppointments, timeOffs] = await Promise.all([
        this.prisma.appointment.findMany({
          where: {
            barberId: barber.id,
            status: { notIn: ['CANCELLED', 'NO_SHOW'] },
            startAt: { lt: workEnd },
            endAt: { gt: workStart },
          },
          select: { startAt: true, endAt: true },
        }),
        this.prisma.barberTimeOff.findMany({
          where: { barberId: barber.id, startAt: { lt: workEnd }, endAt: { gt: workStart } },
          select: { startAt: true, endAt: true },
        }),
      ]);

      const blockers = [...existingAppointments, ...timeOffs];

      for (
        let cursor = workStart;
        addMinutes(cursor, occupiedDuration) <= workEnd;
        cursor = addMinutes(cursor, SLOT_GRANULARITY_MINUTES)
      ) {
        const slotStart = cursor;
        const slotEnd = addMinutes(cursor, totalDurationMinutes);
        const occupiedEnd = addMinutes(cursor, occupiedDuration);

        if (slotStart < earliestStart) continue;

        if (breakStart && breakEnd && slotStart < breakEnd && occupiedEnd > breakStart) continue;

        const conflicts = blockers.some((b) => slotStart < b.endAt && occupiedEnd > b.startAt);
        if (conflicts) continue;

        const key = slotStart.toISOString();
        const existingSlot = slotMap.get(key);
        if (existingSlot) {
          existingSlot.barberIds.push(barber.id);
        } else {
          slotMap.set(key, {
            startAt: slotStart.toISOString(),
            endAt: slotEnd.toISOString(),
            barberIds: [barber.id],
          });
        }
      }
    }

    return Array.from(slotMap.values()).sort((a, b) => a.startAt.localeCompare(b.startAt));
  }
}
