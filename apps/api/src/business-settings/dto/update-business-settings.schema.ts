import { z } from 'zod';

export const updateBusinessSettingsSchema = z
  .object({
    name: z.string().min(2).max(120),
    logoUrl: z.string().url().nullable(),
    description: z.string().max(500).nullable(),
    address: z.string().max(200).nullable(),
    phone: z.string().max(20).nullable(),
    whatsapp: z.string().max(20).nullable(),
    email: z.string().email().nullable(),
    socialLinks: z.record(z.string(), z.string().url()).nullable(),
    timezone: z.string(),
    minBookingNoticeMinutes: z.coerce.number().int().min(0),
    maxBookingHorizonDays: z.coerce.number().int().min(1),
    cancellationPolicyText: z.string().max(2000).nullable(),
    defaultBufferMinutes: z.coerce.number().int().min(0),
    loyaltyEnabled: z.boolean(),
    loyaltyEarnRate: z.coerce.number().int().min(0),
    loyaltyRedeemRate: z.coerce.number().int().min(1),
  })
  .partial();

export type UpdateBusinessSettingsInput = z.infer<typeof updateBusinessSettingsSchema>;
