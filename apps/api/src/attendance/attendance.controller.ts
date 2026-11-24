import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { AttendanceService } from './attendance.service.js';
import { AttendancePolicy } from './attendance.policy.js';
import {
  addAttendanceItemSchema,
  cancelAttendanceItemSchema,
  cancelAttendanceSchema,
  startAttendanceSchema,
  type AddAttendanceItemInput,
  type CancelAttendanceInput,
  type CancelAttendanceItemInput,
  type StartAttendanceInput,
} from './dto/attendance.schema.js';
import type { AuthUser } from '../users/user.types.js';

@Controller('attendance')
@Can(AttendancePolicy, 'manage')
export class AttendanceController {
  constructor(private readonly attendance: AttendanceService) {}

  @Get()
  list(@Query('status') status?: 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED') {
    return this.attendance.list(status);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.attendance.findOne(id);
  }

  @Post()
  start(@CurrentUser() user: AuthUser, @Body({ schema: startAttendanceSchema }) body: StartAttendanceInput) {
    return this.attendance.start(body, user.id);
  }

  @Post(':id/items')
  addItem(@Param('id') id: string, @Body({ schema: addAttendanceItemSchema }) body: AddAttendanceItemInput) {
    return this.attendance.addItem(id, body);
  }

  @Patch(':id/items/:itemId/cancel')
  cancelItem(
    @Param('id') id: string,
    @Param('itemId') itemId: string,
    @Body({ schema: cancelAttendanceItemSchema }) body: CancelAttendanceItemInput,
  ) {
    return this.attendance.cancelItem(id, itemId, body);
  }

  @Post(':id/finish')
  finish(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.attendance.finish(id, user.id);
  }

  @Patch(':id/cancel')
  cancel(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body({ schema: cancelAttendanceSchema }) body: CancelAttendanceInput,
  ) {
    return this.attendance.cancel(id, body, user.id);
  }
}
