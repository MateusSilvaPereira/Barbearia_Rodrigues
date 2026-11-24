import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Post,
  Query,
  BadRequestException,
} from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import type { ExecutionContext } from '@nestjs/common';
import { AppointmentsService } from './appointments.service.js';
import { AppointmentsPolicy } from './appointments.policy.js';
import {
  cancelAppointmentSchema,
  createAppointmentSchema,
  rescheduleAppointmentSchema,
  updateAppointmentStatusSchema,
  type CancelAppointmentInput,
  type CreateAppointmentInput,
  type RescheduleAppointmentInput,
  type UpdateAppointmentStatusInput,
} from './dto/appointment.schema.js';
import type { AuthUser } from '../users/user.types.js';

function isStaff(user: AuthUser) {
  return user.roles.some((r) => ['ADMIN', 'MANAGER', 'RECEPTIONIST'].includes(r));
}

@Controller('appointments')
export class AppointmentsController {
  constructor(private readonly appointments: AppointmentsService) {}

  @Post('book')
  @Public()
  book(@Body({ schema: createAppointmentSchema }) body: CreateAppointmentInput) {
    return this.appointments.create(body, { source: 'ONLINE' });
  }

  @Post()
  @Can(AppointmentsPolicy, 'manage')
  create(
    @CurrentUser() user: AuthUser,
    @Body({ schema: createAppointmentSchema }) body: CreateAppointmentInput,
    @Query('override') override?: string,
  ) {
    return this.appointments.create(body, {
      source: 'ADMIN',
      createdByUserId: user.id,
      allowOverride: override === 'true',
    });
  }

  @Get()
  @Can(AppointmentsPolicy, 'view')
  list(
    @CurrentUser() user: AuthUser,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('barberId') barberId?: string,
  ) {
    if (!from || !to) throw new BadRequestException('Informe from e to (ISO datetime)');

    const effectiveBarberId = isStaff(user) ? barberId : user.barberId;
    if (!isStaff(user) && !user.barberId) {
      throw new ForbiddenException();
    }

    return this.appointments.list({ from: new Date(from), to: new Date(to), barberId: effectiveBarberId });
  }

  @Get(':id')
  @Can(AppointmentsPolicy, 'view')
  async findOne(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    const appointment = await this.appointments.findOne(id);
    if (!isStaff(user) && appointment.barberId !== user.barberId) {
      throw new ForbiddenException();
    }
    return appointment;
  }

  @Patch(':id/reschedule')
  @Can(AppointmentsPolicy, 'modify', (ctx: ExecutionContext) => [
    ctx.switchToHttp().getRequest().params.id,
  ])
  reschedule(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body({ schema: rescheduleAppointmentSchema }) body: RescheduleAppointmentInput,
  ) {
    return this.appointments.reschedule(id, body, user.id);
  }

  @Patch(':id/cancel')
  @Can(AppointmentsPolicy, 'modify', (ctx: ExecutionContext) => [
    ctx.switchToHttp().getRequest().params.id,
  ])
  cancel(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body({ schema: cancelAppointmentSchema }) body: CancelAppointmentInput,
  ) {
    return this.appointments.cancel(id, body, user.id);
  }

  @Patch(':id/status')
  @Can(AppointmentsPolicy, 'manage')
  updateStatus(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body({ schema: updateAppointmentStatusSchema }) body: UpdateAppointmentStatusInput,
  ) {
    return this.appointments.updateStatus(id, body, user.id);
  }
}
