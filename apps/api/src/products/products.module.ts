import { Module } from '@nestjs/common';
import { ProductsService } from './products.service.js';
import { ProductsController } from './products.controller.js';
import { ProductCategoriesController } from './product-categories.controller.js';
import { ProductsPolicy } from './products.policy.js';

@Module({
  providers: [ProductsService, ProductsPolicy],
  controllers: [ProductsController, ProductCategoriesController],
  exports: [ProductsService],
})
export class ProductsModule {}
