import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { FinancialService } from './financial.service.js';
import { FinancialPolicy } from './financial.policy.js';

@Controller('financial')
@Can(FinancialPolicy, 'view')
export class FinancialController {
  constructor(private readonly financial: FinancialService) {}

  @Get('summary')
  summary(@Query('from') from?: string, @Query('to') to?: string) {
    if (!from || !to) throw new BadRequestException('Informe from e to (ISO datetime)');
    return this.financial.summary(new Date(from), new Date(to));
  }
}
