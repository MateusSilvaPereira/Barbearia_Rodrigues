import { z } from 'zod';

export const createPaymentMethodSchema = z.object({
  name: z.string().min(2).max(60),
  type: z.enum(['CASH', 'PIX', 'DEBIT_CARD', 'CREDIT_CARD', 'OTHER']),
  position: z.coerce.number().int().min(0).default(0),
});
export type CreatePaymentMethodInput = z.infer<typeof createPaymentMethodSchema>;

export const updatePaymentMethodSchema = z.object({
  name: z.string().min(2).max(60).optional(),
  active: z.boolean().optional(),
  position: z.coerce.number().int().min(0).optional(),
});
export type UpdatePaymentMethodInput = z.infer<typeof updatePaymentMethodSchema>;
