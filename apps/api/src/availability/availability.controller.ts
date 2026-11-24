import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { AvailabilityService } from './availability.service.js';

@Controller('availability')
export class AvailabilityController {
  constructor(private readonly availability: AvailabilityService) {}

  @Get()
  @Public()
  get(
    @Query('serviceIds') serviceIds?: string,
    @Query('date') date?: string,
    @Query('barberId') barberId?: string,
  ) {
    if (!serviceIds) throw new BadRequestException('Informe serviceIds');
    if (!date) throw new BadRequestException('Informe date (AAAA-MM-DD)');
    const ids = serviceIds.split(',').map((id) => id.trim()).filter(Boolean);
    return this.availability.getAvailableSlots({ serviceIds: ids, date, barberId });
  }
}
