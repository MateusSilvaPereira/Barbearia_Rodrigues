import { Module } from '@nestjs/common';
import { WaitlistService } from './waitlist.service.js';
import { WaitlistController } from './waitlist.controller.js';
import { WaitlistPolicy } from './waitlist.policy.js';

@Module({
  providers: [WaitlistService, WaitlistPolicy],
  controllers: [WaitlistController],
  exports: [WaitlistService],
})
export class WaitlistModule {}
