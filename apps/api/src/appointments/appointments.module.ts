import { Module } from '@nestjs/common';
import { AvailabilityModule } from '../availability/availability.module.js';
import { AppointmentsService } from './appointments.service.js';
import { AppointmentsController } from './appointments.controller.js';
import { AppointmentsPolicy } from './appointments.policy.js';

@Module({
  imports: [AvailabilityModule],
  providers: [AppointmentsService, AppointmentsPolicy],
  controllers: [AppointmentsController],
  exports: [AppointmentsService],
})
export class AppointmentsModule {}
