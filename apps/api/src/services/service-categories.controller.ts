import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put } from '@nestjs/common';
import { Authenticate } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ServicesService } from './services.service.js';
import { ServicesPolicy } from './services.policy.js';
import {
  createServiceCategorySchema,
  updateServiceCategorySchema,
  type CreateServiceCategoryInput,
  type UpdateServiceCategoryInput,
} from './dto/service-category.schema.js';

@Controller('service-categories')
export class ServiceCategoriesController {
  constructor(private readonly services: ServicesService) {}

  @Get()
  @Authenticate({ optional: true })
  @Can.Anyone()
  list() {
    return this.services.listCategories();
  }

  @Post()
  @Can(ServicesPolicy, 'manage')
  create(@Body({ schema: createServiceCategorySchema }) body: CreateServiceCategoryInput) {
    return this.services.createCategory(body);
  }

  @Put(':id')
  @Can(ServicesPolicy, 'manage')
  update(
    @Param('id') id: string,
    @Body({ schema: updateServiceCategorySchema }) body: UpdateServiceCategoryInput,
  ) {
    return this.services.updateCategory(id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  @Can(ServicesPolicy, 'manage')
  async remove(@Param('id') id: string) {
    await this.services.deleteCategory(id);
  }
}
