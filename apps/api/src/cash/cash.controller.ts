import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { CashService } from './cash.service.js';
import { CashPolicy } from './cash.policy.js';
import {
  cashMovementSchema,
  closeCashRegisterSchema,
  openCashRegisterSchema,
  type CashMovementInput,
  type CloseCashRegisterInput,
  type OpenCashRegisterInput,
} from './dto/cash.schema.js';
import type { AuthUser } from '../users/user.types.js';

@Controller('cash-registers')
@Can(CashPolicy, 'view')
export class CashController {
  constructor(private readonly cash: CashService) {}

  @Get('current')
  getCurrent() {
    return this.cash.getCurrent();
  }

  @Get()
  list() {
    return this.cash.list();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.cash.findOne(id);
  }

  @Post()
  @Can(CashPolicy, 'manage')
  open(@CurrentUser() user: AuthUser, @Body({ schema: openCashRegisterSchema }) body: OpenCashRegisterInput) {
    return this.cash.open(body, user.id);
  }

  @Post(':id/movements')
  @Can(CashPolicy, 'manage')
  addMovement(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body({ schema: cashMovementSchema }) body: CashMovementInput,
  ) {
    return this.cash.addMovement(id, body, user.id);
  }

  @Post(':id/close')
  @Can(CashPolicy, 'manage')
  close(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body({ schema: closeCashRegisterSchema }) body: CloseCashRegisterInput,
  ) {
    return this.cash.close(id, body, user.id);
  }
}
