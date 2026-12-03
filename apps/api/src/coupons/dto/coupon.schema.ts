import { z } from 'zod';

const isoDate = z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Data inválida');

export const createCouponSchema = z.object({
  code: z
    .string()
    .min(3)
    .max(30)
    .transform((v) => v.trim().toUpperCase()),
  description: z.string().max(300).nullable().optional(),
  discountType: z.enum(['PERCENT', 'FIXED']),
  discountValue: z.coerce.number().positive(),
  maxRedemptions: z.coerce.number().int().min(1).nullable().optional(),
  minPurchaseAmount: z.coerce.number().min(0).nullable().optional(),
  validFrom: isoDate,
  validTo: isoDate,
});
export type CreateCouponInput = z.infer<typeof createCouponSchema>;

export const updateCouponSchema = z.object({
  description: z.string().max(300).nullable().optional(),
  discountValue: z.coerce.number().positive().optional(),
  maxRedemptions: z.coerce.number().int().min(1).nullable().optional(),
  minPurchaseAmount: z.coerce.number().min(0).nullable().optional(),
  validTo: isoDate.optional(),
  active: z.boolean().optional(),
});
export type UpdateCouponInput = z.infer<typeof updateCouponSchema>;
