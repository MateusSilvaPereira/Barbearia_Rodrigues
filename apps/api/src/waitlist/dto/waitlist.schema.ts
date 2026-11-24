import { z } from 'zod';

export const createWaitlistEntrySchema = z.object({
  customerId: z.string().uuid().optional(),
  customerName: z.string().min(2).max(120).optional(),
  customerPhone: z.string().min(8).max(20).optional(),
  serviceId: z.string().uuid().optional(),
  barberId: z.string().uuid().optional(),
});
export type CreateWaitlistEntryInput = z.infer<typeof createWaitlistEntrySchema>;
