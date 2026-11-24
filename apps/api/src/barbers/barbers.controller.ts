import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { Authenticate } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { BarbersService } from './barbers.service.js';
import { BarbersPolicy } from './barbers.policy.js';
import {
  assignServicesSchema,
  barberScheduleSchema,
  createBarberSchema,
  timeOffSchema,
  updateBarberSchema,
  type AssignServicesInput,
  type BarberScheduleInput,
  type CreateBarberInput,
  type TimeOffInput,
  type UpdateBarberInput,
} from './dto/barber.schema.js';

@Controller('barbers')
export class BarbersController {
  constructor(private readonly barbers: BarbersService) {}

  @Get()
  @Authenticate({ optional: true })
  @Can.Anyone()
  list(@Query('includeInactive') includeInactive?: string) {
    return this.barbers.list(includeInactive === 'true');
  }

  @Get(':id')
  @Authenticate({ optional: true })
  @Can.Anyone()
  findOne(@Param('id') id: string) {
    return this.barbers.findOne(id);
  }

  @Post()
  @Can(BarbersPolicy, 'manage')
  create(@Body({ schema: createBarberSchema }) body: CreateBarberInput) {
    return this.barbers.create(body);
  }

  @Patch(':id')
  @Can(BarbersPolicy, 'manage')
  update(@Param('id') id: string, @Body({ schema: updateBarberSchema }) body: UpdateBarberInput) {
    return this.barbers.update(id, body);
  }

  @Get(':id/schedule')
  @Authenticate({ optional: true })
  @Can.Anyone()
  getSchedule(@Param('id') id: string) {
    return this.barbers.getSchedule(id);
  }

  @Put(':id/schedule')
  @Can(BarbersPolicy, 'manage')
  setSchedule(@Param('id') id: string, @Body({ schema: barberScheduleSchema }) body: BarberScheduleInput) {
    return this.barbers.setSchedule(id, body);
  }

  @Get(':id/time-off')
  @Can(BarbersPolicy, 'manage')
  listTimeOff(@Param('id') id: string) {
    return this.barbers.listTimeOff(id);
  }

  @Post(':id/time-off')
  @Can(BarbersPolicy, 'manage')
  addTimeOff(@Param('id') id: string, @Body({ schema: timeOffSchema }) body: TimeOffInput) {
    return this.barbers.addTimeOff(id, body);
  }

  @Delete(':id/time-off/:timeOffId')
  @HttpCode(204)
  @Can(BarbersPolicy, 'manage')
  async removeTimeOff(@Param('id') id: string, @Param('timeOffId') timeOffId: string) {
    await this.barbers.removeTimeOff(id, timeOffId);
  }

  @Put(':id/services')
  @Can(BarbersPolicy, 'manage')
  setServices(@Param('id') id: string, @Body({ schema: assignServicesSchema }) body: AssignServicesInput) {
    return this.barbers.setServices(id, body);
  }
}
