import { Body, Controller, Get, Post } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { ProductsService } from './products.service.js';
import { ProductsPolicy } from './products.policy.js';
import { createProductCategorySchema, type CreateProductCategoryInput } from './dto/product.schema.js';

@Controller('product-categories')
export class ProductCategoriesController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  @Can(ProductsPolicy, 'view')
  list() {
    return this.products.listCategories();
  }

  @Post()
  @Can(ProductsPolicy, 'manage')
  create(@Body({ schema: createProductCategorySchema }) body: CreateProductCategoryInput) {
    return this.products.createCategory(body);
  }
}
