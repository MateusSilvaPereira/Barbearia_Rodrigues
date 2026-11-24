import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { Authenticate, CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ServicesService } from './services.service.js';
import { ServicesPolicy } from './services.policy.js';
import {
  createServiceSchema,
  updateServiceSchema,
  type CreateServiceInput,
  type UpdateServiceInput,
} from './dto/service.schema.js';
import type { AuthUser } from '../users/user.types.js';

function canSeeInactive(user: AuthUser | null) {
  return !!user?.roles.some((r) => ['ADMIN', 'MANAGER', 'RECEPTIONIST'].includes(r));
}

@Controller('services')
export class ServicesController {
  constructor(private readonly services: ServicesService) {}

  @Get()
  @Authenticate({ optional: true })
  @Can.Anyone()
  list(@CurrentUser() user: AuthUser | null, @Query('includeInactive') includeInactive?: string) {
    const wantsInactive = includeInactive === 'true' && canSeeInactive(user);
    return this.services.list(wantsInactive);
  }

  @Get(':id')
  @Authenticate({ optional: true })
  @Can.Anyone()
  findOne(@Param('id') id: string) {
    return this.services.findOne(id);
  }

  @Post()
  @Can(ServicesPolicy, 'manage')
  create(@Body({ schema: createServiceSchema }) body: CreateServiceInput) {
    return this.services.create(body);
  }

  @Patch(':id')
  @Can(ServicesPolicy, 'manage')
  update(@Param('id') id: string, @Body({ schema: updateServiceSchema }) body: UpdateServiceInput) {
    return this.services.update(id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  @Can(ServicesPolicy, 'manage')
  async remove(@Param('id') id: string) {
    await this.services.remove(id);
  }
}
