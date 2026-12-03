import { z } from 'zod';

export const adjustLoyaltySchema = z.object({
  points: z.coerce.number().int().refine((v) => v !== 0, 'Informe um valor diferente de zero'),
  description: z.string().min(2).max(300),
});
export type AdjustLoyaltyInput = z.infer<typeof adjustLoyaltySchema>;
