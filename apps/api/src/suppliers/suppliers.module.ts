import { Module } from '@nestjs/common';
import { SuppliersService } from './suppliers.service.js';
import { SuppliersController } from './suppliers.controller.js';
import { SuppliersPolicy } from './suppliers.policy.js';

@Module({
  providers: [SuppliersService, SuppliersPolicy],
  controllers: [SuppliersController],
  exports: [SuppliersService],
})
export class SuppliersModule {}
