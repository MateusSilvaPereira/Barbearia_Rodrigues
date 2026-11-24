import { Body, Controller, ForbiddenException, Get, Param, Patch, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { CustomersService } from './customers.service.js';
import { CustomersPolicy } from './customers.policy.js';
import { updateCustomerSchema, type UpdateCustomerInput } from './dto/customer.schema.js';
import type { AuthUser } from '../users/user.types.js';

@Controller('customers')
export class CustomersController {
  constructor(private readonly customers: CustomersService) {}

  @Get('me')
  @Can.Anyone()
  me(@CurrentUser() user: AuthUser) {
    if (!user.customerId) throw new ForbiddenException('Esta conta não é de um cliente');
    return this.customers.findSelf(user.customerId);
  }

  @Get('me/appointments')
  @Can.Anyone()
  myAppointments(@CurrentUser() user: AuthUser) {
    if (!user.customerId) throw new ForbiddenException('Esta conta não é de um cliente');
    return this.customers.selfAppointments(user.customerId);
  }

  @Get()
  @Can(CustomersPolicy, 'view')
  list(@Query('search') search?: string, @Query('segment') segment?: 'inactive' | 'birthday' | 'frequent') {
    return this.customers.list({ search, segment });
  }

  @Get(':id')
  @Can(CustomersPolicy, 'view')
  findOne(@Param('id') id: string) {
    return this.customers.findOne(id);
  }

  @Patch(':id')
  @Can(CustomersPolicy, 'manage')
  update(@Param('id') id: string, @Body({ schema: updateCustomerSchema }) body: UpdateCustomerInput) {
    return this.customers.update(id, body);
  }
}
