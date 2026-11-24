import { Module } from '@nestjs/common';
import { BusinessSettingsService } from './business-settings.service.js';
import { BusinessSettingsController } from './business-settings.controller.js';
import { BusinessSettingsPolicy } from './business-settings.policy.js';

@Module({
  providers: [BusinessSettingsService, BusinessSettingsPolicy],
  controllers: [BusinessSettingsController],
  exports: [BusinessSettingsService],
})
export class BusinessSettingsModule {}
