import { Module } from '@nestjs/common';
import { ServicesService } from './services.service.js';
import { ServicesController } from './services.controller.js';
import { ServiceCategoriesController } from './service-categories.controller.js';
import { ServicesPolicy } from './services.policy.js';

@Module({
  providers: [ServicesService, ServicesPolicy],
  controllers: [ServicesController, ServiceCategoriesController],
  exports: [ServicesService],
})
export class ServicesModule {}
