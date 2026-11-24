import { Module } from '@nestjs/common';
import { AvailabilityService } from './availability.service.js';
import { AvailabilityController } from './availability.controller.js';

@Module({
  providers: [AvailabilityService],
  controllers: [AvailabilityController],
  exports: [AvailabilityService],
})
export class AvailabilityModule {}
