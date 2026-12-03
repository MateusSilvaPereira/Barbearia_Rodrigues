import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { PackagesService } from './packages.service.js';
import { PackagesPolicy } from './packages.policy.js';
import {
  createPackageSchema,
  sellPackageSchema,
  updatePackageSchema,
  type CreatePackageInput,
  type SellPackageInput,
  type UpdatePackageInput,
} from './dto/package.schema.js';
import type { AuthUser } from '../users/user.types.js';

@Controller()
export class PackagesController {
  constructor(private readonly packages: PackagesService) {}

  @Get('packages')
  @Can(PackagesPolicy, 'view')
  list(@Query('active') active?: string) {
    return this.packages.list({ active: active === undefined ? undefined : active === 'true' });
  }

  @Get('packages/:id')
  @Can(PackagesPolicy, 'view')
  findOne(@Param('id') id: string) {
    return this.packages.findOne(id);
  }

  @Post('packages')
  @Can(PackagesPolicy, 'manage')
  create(@Body({ schema: createPackageSchema }) body: CreatePackageInput) {
    return this.packages.create(body);
  }

  @Patch('packages/:id')
  @Can(PackagesPolicy, 'manage')
  update(@Param('id') id: string, @Body({ schema: updatePackageSchema }) body: UpdatePackageInput) {
    return this.packages.update(id, body);
  }

  @Post('packages/:id/sell')
  @Can(PackagesPolicy, 'sell')
  sell(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body({ schema: sellPackageSchema }) body: SellPackageInput,
  ) {
    return this.packages.sell(id, body, user.id);
  }

  @Get('customers/:customerId/package-balances')
  @Can(PackagesPolicy, 'view')
  balances(@Param('customerId') customerId: string) {
    return this.packages.listBalances(customerId);
  }

  @Patch('package-balances/:id/consume')
  @Can(PackagesPolicy, 'sell')
  consume(@Param('id') id: string) {
    return this.packages.consume(id);
  }
}
