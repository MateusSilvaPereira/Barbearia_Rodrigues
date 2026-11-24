import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import type {
  AssignServicesInput,
  BarberScheduleInput,
  CreateBarberInput,
  TimeOffInput,
  UpdateBarberInput,
} from './dto/barber.schema.js';

const BARBER_INCLUDE = {
  user: { select: { email: true, active: true, lastLoginAt: true } },
  schedules: { orderBy: { weekday: 'asc' as const } },
  services: { select: { serviceId: true } },
} satisfies Prisma.BarberInclude;

@Injectable()
export class BarbersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  list(includeInactive: boolean) {
    return this.prisma.barber.findMany({
      where: includeInactive ? { deletedAt: null } : { deletedAt: null, status: 'ACTIVE' },
      include: BARBER_INCLUDE,
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: string) {
    const barber = await this.prisma.barber.findUnique({ where: { id }, include: BARBER_INCLUDE });
    if (!barber || barber.deletedAt) throw new NotFoundException('Barbeiro não encontrado');
    return barber;
  }

  async create(input: CreateBarberInput) {
    const role = await this.prisma.role.findUniqueOrThrow({ where: { code: 'BARBER' } });
    const passwordHash = await this.passwordHasher.hash(input.password);

    try {
      return await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            name: input.name,
            email: input.email,
            phone: input.phone,
            passwordHash,
            roles: { create: [{ roleId: role.id }] },
          },
        });

        return tx.barber.create({
          data: {
            userId: user.id,
            name: input.name,
            phone: input.phone,
            photoUrl: input.photoUrl,
            bio: input.bio,
            specialties: input.specialties,
            hiredAt: input.hiredAt ? new Date(input.hiredAt) : undefined,
            commissionDefaultPercent: input.commissionDefaultPercent,
          },
          include: BARBER_INCLUDE,
        });
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Já existe um usuário com este e-mail');
      }
      throw error;
    }
  }

  async update(id: string, input: UpdateBarberInput) {
    await this.findOne(id);
    return this.prisma.barber.update({ where: { id }, data: input, include: BARBER_INCLUDE });
  }

  async setSchedule(barberId: string, entries: BarberScheduleInput) {
    await this.findOne(barberId);
    for (const entry of entries) {
      if (entry.startTime >= entry.endTime) {
        throw new BadRequestException('Horário de início deve ser antes do horário de término');
      }
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.barberSchedule.deleteMany({ where: { barberId } });
      if (entries.length === 0) return [];
      await tx.barberSchedule.createMany({
        data: entries.map((e) => ({ ...e, barberId })),
      });
      return tx.barberSchedule.findMany({ where: { barberId }, orderBy: { weekday: 'asc' } });
    });
  }

  getSchedule(barberId: string) {
    return this.prisma.barberSchedule.findMany({ where: { barberId }, orderBy: { weekday: 'asc' } });
  }

  async listTimeOff(barberId: string) {
    await this.findOne(barberId);
    return this.prisma.barberTimeOff.findMany({ where: { barberId }, orderBy: { startAt: 'desc' } });
  }

  async addTimeOff(barberId: string, input: TimeOffInput) {
    await this.findOne(barberId);
    const startAt = new Date(input.startAt);
    const endAt = new Date(input.endAt);
    if (startAt >= endAt) {
      throw new BadRequestException('Início do bloqueio deve ser antes do término');
    }
    return this.prisma.barberTimeOff.create({
      data: { barberId, startAt, endAt, type: input.type, reason: input.reason },
    });
  }

  async removeTimeOff(barberId: string, timeOffId: string) {
    const result = await this.prisma.barberTimeOff.deleteMany({
      where: { id: timeOffId, barberId },
    });
    if (result.count === 0) throw new NotFoundException('Bloqueio não encontrado');
  }

  async setServices(barberId: string, input: AssignServicesInput) {
    await this.findOne(barberId);
    await this.prisma.$transaction(async (tx) => {
      await tx.barberService.deleteMany({ where: { barberId } });
      if (input.serviceIds.length > 0) {
        await tx.barberService.createMany({
          data: input.serviceIds.map((serviceId) => ({ barberId, serviceId })),
          skipDuplicates: true,
        });
      }
    });
    return this.findOne(barberId);
  }
}
