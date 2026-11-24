import { Body, Controller, Delete, Get, HttpCode, Param, Post } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { WaitlistService } from './waitlist.service.js';
import { WaitlistPolicy } from './waitlist.policy.js';
import { createWaitlistEntrySchema, type CreateWaitlistEntryInput } from './dto/waitlist.schema.js';

@Controller('waitlist')
export class WaitlistController {
  constructor(private readonly waitlist: WaitlistService) {}

  @Get()
  @Can(WaitlistPolicy, 'manage')
  list() {
    return this.waitlist.list();
  }

  @Post()
  @Can(WaitlistPolicy, 'manage')
  add(@Body({ schema: createWaitlistEntrySchema }) body: CreateWaitlistEntryInput) {
    return this.waitlist.add(body);
  }

  @Post(':id/start')
  @Can(WaitlistPolicy, 'manage')
  start(@Param('id') id: string) {
    return this.waitlist.start(id);
  }

  @Post(':id/complete')
  @Can(WaitlistPolicy, 'manage')
  complete(@Param('id') id: string) {
    return this.waitlist.complete(id);
  }

  @Delete(':id')
  @HttpCode(204)
  @Can(WaitlistPolicy, 'manage')
  async remove(@Param('id') id: string) {
    await this.waitlist.remove(id);
  }
}
