import { Module } from '@nestjs/common';
import { AppointmentsModule } from '../appointments/appointments.module.js';
import { AttendanceService } from './attendance.service.js';
import { AttendanceController } from './attendance.controller.js';
import { AttendancePolicy } from './attendance.policy.js';

@Module({
  imports: [AppointmentsModule],
  providers: [AttendanceService, AttendancePolicy],
  controllers: [AttendanceController],
  exports: [AttendanceService],
})
export class AttendanceModule {}
