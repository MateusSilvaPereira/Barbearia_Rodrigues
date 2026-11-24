import { Module } from '@nestjs/common';
import { BarbersService } from './barbers.service.js';
import { BarbersController } from './barbers.controller.js';
import { BarbersPolicy } from './barbers.policy.js';

@Module({
  providers: [BarbersService, BarbersPolicy],
  controllers: [BarbersController],
  exports: [BarbersService],
})
export class BarbersModule {}
