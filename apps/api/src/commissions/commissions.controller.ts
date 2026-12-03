import { Body, Controller, ForbiddenException, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { CommissionsService } from './commissions.service.js';
import { CommissionsPolicy } from './commissions.policy.js';
import {
  createCommissionRuleSchema,
  payCommissionsSchema,
  updateCommissionRuleSchema,
  type CreateCommissionRuleInput,
  type PayCommissionsInput,
  type UpdateCommissionRuleInput,
} from './dto/commission.schema.js';
import type { AuthUser } from '../users/user.types.js';

const STAFF_ROLES = ['ADMIN', 'MANAGER', 'FINANCE'];

function isStaff(user: AuthUser) {
  return user.roles.some((r) => STAFF_ROLES.includes(r));
}

@Controller()
export class CommissionsController {
  constructor(private readonly commissions: CommissionsService) {}

  @Get('commission-rules')
  @Can(CommissionsPolicy, 'manage')
  listRules(@Query('barberId') barberId?: string) {
    return this.commissions.listRules({ barberId });
  }

  @Post('commission-rules')
  @Can(CommissionsPolicy, 'manage')
  createRule(@Body({ schema: createCommissionRuleSchema }) body: CreateCommissionRuleInput) {
    return this.commissions.createRule(body);
  }

  @Patch('commission-rules/:id')
  @Can(CommissionsPolicy, 'manage')
  updateRule(@Param('id') id: string, @Body({ schema: updateCommissionRuleSchema }) body: UpdateCommissionRuleInput) {
    return this.commissions.updateRule(id, body);
  }

  @Get('commissions')
  @Can(CommissionsPolicy, 'view')
  list(
    @CurrentUser() user: AuthUser,
    @Query('barberId') barberId?: string,
    @Query('status') status?: string,
    @Query('periodReference') periodReference?: string,
  ) {
    if (!isStaff(user) && !user.barberId) throw new ForbiddenException();
    const effectiveBarberId = isStaff(user) ? barberId : user.barberId;
    return this.commissions.listCommissions({ barberId: effectiveBarberId, status, periodReference });
  }

  @Get('commissions/summary')
  @Can(CommissionsPolicy, 'manage')
  summary(@Query('from') from: string, @Query('to') to: string) {
    return this.commissions.summaryByBarber({ from: new Date(from), to: new Date(to) });
  }

  @Post('commissions/pay')
  @Can(CommissionsPolicy, 'manage')
  pay(@CurrentUser() user: AuthUser, @Body({ schema: payCommissionsSchema }) body: PayCommissionsInput) {
    return this.commissions.pay(body, user.id);
  }

  @Get('commission-payments')
  @Can(CommissionsPolicy, 'view')
  listPayments(@CurrentUser() user: AuthUser, @Query('barberId') barberId?: string) {
    if (!isStaff(user) && !user.barberId) throw new ForbiddenException();
    const effectiveBarberId = isStaff(user) ? barberId : user.barberId;
    return this.commissions.listPayments({ barberId: effectiveBarberId });
  }
}
