import { Body, Controller, ForbiddenException, Get, Param, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { LoyaltyService } from './loyalty.service.js';
import { LoyaltyPolicy } from './loyalty.policy.js';
import { adjustLoyaltySchema, type AdjustLoyaltyInput } from './dto/loyalty.schema.js';
import type { AuthUser } from '../users/user.types.js';

@Controller('loyalty')
export class LoyaltyController {
  constructor(private readonly loyalty: LoyaltyService) {}

  @Get('me')
  @Can(LoyaltyPolicy, 'viewSelf')
  me(@CurrentUser() user: AuthUser) {
    // `before()` da policy libera ADMIN para qualquer ação, inclusive esta — mas conta de equipe
    // não tem `customerId`, então a checagem real de "é um cliente" precisa ser explícita aqui.
    if (!user.customerId) throw new ForbiddenException('Esta conta não é de cliente');
    return this.loyalty.getAccountWithHistory(user.customerId);
  }

  @Get('accounts/:customerId')
  @Can(LoyaltyPolicy, 'view')
  account(@Param('customerId') customerId: string) {
    return this.loyalty.getAccountWithHistory(customerId);
  }

  @Post('accounts/:customerId/adjust')
  @Can(LoyaltyPolicy, 'manage')
  adjust(@Param('customerId') customerId: string, @Body({ schema: adjustLoyaltySchema }) body: AdjustLoyaltyInput) {
    return this.loyalty.manualAdjust(customerId, body.points, body.description);
  }
}
