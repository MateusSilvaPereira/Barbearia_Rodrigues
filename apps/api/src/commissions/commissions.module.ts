import { Module } from '@nestjs/common';
import { CommissionsService } from './commissions.service.js';
import { CommissionsController } from './commissions.controller.js';
import { CommissionsPolicy } from './commissions.policy.js';

@Module({
  providers: [CommissionsService, CommissionsPolicy],
  controllers: [CommissionsController],
  exports: [CommissionsService],
})
export class CommissionsModule {}
