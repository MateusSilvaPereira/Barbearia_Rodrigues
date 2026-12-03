import { z } from 'zod';

const isoDate = z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Data inválida');

export const createPromotionSchema = z.object({
  name: z.string().min(2).max(120),
  description: z.string().max(500).nullable().optional(),
  discountType: z.enum(['PERCENT', 'FIXED']),
  discountValue: z.coerce.number().positive(),
  startDate: isoDate,
  endDate: isoDate,
});
export type CreatePromotionInput = z.infer<typeof createPromotionSchema>;

export const updatePromotionSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  description: z.string().max(500).nullable().optional(),
  discountValue: z.coerce.number().positive().optional(),
  startDate: isoDate.optional(),
  endDate: isoDate.optional(),
  active: z.boolean().optional(),
});
export type UpdatePromotionInput = z.infer<typeof updatePromotionSchema>;
