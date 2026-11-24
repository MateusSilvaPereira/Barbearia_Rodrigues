import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { SalesService } from './sales.service.js';
import { SalesPolicy } from './sales.policy.js';
import {
  cancelSaleSchema,
  createDirectSaleSchema,
  finalizeAttendanceSaleSchema,
  type CancelSaleInput,
  type CreateDirectSaleInput,
  type FinalizeAttendanceSaleInput,
} from './dto/sale.schema.js';
import type { AuthUser } from '../users/user.types.js';

@Controller('sales')
export class SalesController {
  constructor(private readonly sales: SalesService) {}

  @Get()
  @Can(SalesPolicy, 'view')
  list(@Query('from') from?: string, @Query('to') to?: string) {
    return this.sales.list({ from: from ? new Date(from) : undefined, to: to ? new Date(to) : undefined });
  }

  @Get(':id')
  @Can(SalesPolicy, 'view')
  findOne(@Param('id') id: string) {
    return this.sales.findOne(id);
  }

  @Post('from-attendance/:attendanceId')
  @Can(SalesPolicy, 'manage')
  finalizeFromAttendance(
    @CurrentUser() user: AuthUser,
    @Param('attendanceId') attendanceId: string,
    @Body({ schema: finalizeAttendanceSaleSchema }) body: FinalizeAttendanceSaleInput,
  ) {
    return this.sales.finalizeFromAttendance(attendanceId, body, user.id);
  }

  @Post()
  @Can(SalesPolicy, 'manage')
  createDirect(@CurrentUser() user: AuthUser, @Body({ schema: createDirectSaleSchema }) body: CreateDirectSaleInput) {
    return this.sales.createDirect(body, user.id);
  }

  @Patch(':id/cancel')
  @Can(SalesPolicy, 'manage')
  cancel(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body({ schema: cancelSaleSchema }) body: CancelSaleInput,
  ) {
    return this.sales.cancel(id, body, user.id);
  }
}
