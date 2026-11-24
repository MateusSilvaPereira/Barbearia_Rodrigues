import { Module } from '@nestjs/common';
import { CustomersService } from './customers.service.js';
import { CustomersController } from './customers.controller.js';
import { CustomersPolicy } from './customers.policy.js';

@Module({
  providers: [CustomersService, CustomersPolicy],
  controllers: [CustomersController],
  exports: [CustomersService],
})
export class CustomersModule {}
