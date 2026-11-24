import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { SuppliersService } from './suppliers.service.js';
import { SuppliersPolicy } from './suppliers.policy.js';
import {
  createSupplierSchema,
  updateSupplierSchema,
  type CreateSupplierInput,
  type UpdateSupplierInput,
} from './dto/supplier.schema.js';

@Controller('suppliers')
export class SuppliersController {
  constructor(private readonly suppliers: SuppliersService) {}

  @Get()
  @Can(SuppliersPolicy, 'view')
  list(@Query('includeInactive') includeInactive?: string) {
    return this.suppliers.list(includeInactive === 'true');
  }

  @Get(':id')
  @Can(SuppliersPolicy, 'view')
  findOne(@Param('id') id: string) {
    return this.suppliers.findOne(id);
  }

  @Post()
  @Can(SuppliersPolicy, 'manage')
  create(@Body({ schema: createSupplierSchema }) body: CreateSupplierInput) {
    return this.suppliers.create(body);
  }

  @Patch(':id')
  @Can(SuppliersPolicy, 'manage')
  update(@Param('id') id: string, @Body({ schema: updateSupplierSchema }) body: UpdateSupplierInput) {
    return this.suppliers.update(id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  @Can(SuppliersPolicy, 'manage')
  async remove(@Param('id') id: string) {
    await this.suppliers.remove(id);
  }
}
