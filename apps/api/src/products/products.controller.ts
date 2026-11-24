import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ProductsService } from './products.service.js';
import { ProductsPolicy } from './products.policy.js';
import {
  createProductSchema,
  stockMovementSchema,
  updateProductSchema,
  type CreateProductInput,
  type StockMovementInput,
  type UpdateProductInput,
} from './dto/product.schema.js';
import type { AuthUser } from '../users/user.types.js';

@Controller('products')
@Can(ProductsPolicy, 'view')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  list(
    @Query('includeInactive') includeInactive?: string,
    @Query('lowStock') lowStock?: string,
    @Query('search') search?: string,
  ) {
    return this.products.list({
      includeInactive: includeInactive === 'true',
      lowStock: lowStock === 'true',
      search,
    });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.products.findOne(id);
  }

  @Post()
  @Can(ProductsPolicy, 'manage')
  create(@CurrentUser() user: AuthUser, @Body({ schema: createProductSchema }) body: CreateProductInput) {
    return this.products.create(body, user.id);
  }

  @Patch(':id')
  @Can(ProductsPolicy, 'manage')
  update(@Param('id') id: string, @Body({ schema: updateProductSchema }) body: UpdateProductInput) {
    return this.products.update(id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  @Can(ProductsPolicy, 'manage')
  async remove(@Param('id') id: string) {
    await this.products.remove(id);
  }

  @Get(':id/movements')
  @Can(ProductsPolicy, 'manage')
  listMovements(@Param('id') id: string) {
    return this.products.listMovements(id);
  }

  @Post(':id/movements')
  @Can(ProductsPolicy, 'manage')
  addMovement(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body({ schema: stockMovementSchema }) body: StockMovementInput,
  ) {
    return this.products.addMovement(id, body, user.id);
  }
}
