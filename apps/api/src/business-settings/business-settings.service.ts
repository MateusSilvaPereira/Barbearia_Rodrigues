import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { UpdateBusinessSettingsInput } from './dto/update-business-settings.schema.js';

@Injectable()
export class BusinessSettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async get() {
    const existing = await this.prisma.businessSettings.findFirst();
    if (existing) return existing;
    return this.prisma.businessSettings.create({ data: {} });
  }

  async update(input: UpdateBusinessSettingsInput) {
    const current = await this.get();
    const { socialLinks, ...rest } = input;
    return this.prisma.businessSettings.update({
      where: { id: current.id },
      data: {
        ...rest,
        ...(socialLinks !== undefined && {
          socialLinks: socialLinks === null ? Prisma.JsonNull : socialLinks,
        }),
      },
    });
  }
}
