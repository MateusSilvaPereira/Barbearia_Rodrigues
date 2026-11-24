import { Body, Controller, Get, Put } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { BusinessSettingsService } from './business-settings.service.js';
import { BusinessSettingsPolicy } from './business-settings.policy.js';
import {
  updateBusinessSettingsSchema,
  type UpdateBusinessSettingsInput,
} from './dto/update-business-settings.schema.js';

@Controller('business-settings')
export class BusinessSettingsController {
  constructor(private readonly settings: BusinessSettingsService) {}

  @Get()
  @Public()
  get() {
    return this.settings.get();
  }

  @Put()
  @Can(BusinessSettingsPolicy, 'manage')
  update(@Body({ schema: updateBusinessSettingsSchema }) body: UpdateBusinessSettingsInput) {
    return this.settings.update(body);
  }
}
