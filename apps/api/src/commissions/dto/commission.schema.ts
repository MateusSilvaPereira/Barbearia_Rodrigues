import { z } from 'zod';

const isoDate = z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Data inválida');

export const commissionBasisEnum = z.enum(['SERVICE', 'PRODUCT', 'FIXED']);

export const createCommissionRuleSchema = z
  .object({
    barberId: z.string().uuid().nullable().optional(),
    serviceId: z.string().uuid().nullable().optional(),
    productId: z.string().uuid().nullable().optional(),
    basis: commissionBasisEnum,
    percent: z.coerce.number().min(0).max(100).nullable().optional(),
    fixedAmount: z.coerce.number().min(0).nullable().optional(),
    validFrom: isoDate.optional(),
    validTo: isoDate.nullable().optional(),
  })
  .refine((d) => !(d.serviceId && d.productId), {
    message: 'Informe serviceId OU productId, nunca os dois',
  })
  .refine((d) => (d.basis === 'FIXED' ? d.fixedAmount != null : d.percent != null), {
    message: 'Informe "percent" para SERVICE/PRODUCT ou "fixedAmount" para FIXED',
  });
export type CreateCommissionRuleInput = z.infer<typeof createCommissionRuleSchema>;

export const updateCommissionRuleSchema = z.object({
  percent: z.coerce.number().min(0).max(100).nullable().optional(),
  fixedAmount: z.coerce.number().min(0).nullable().optional(),
  validTo: isoDate.nullable().optional(),
  active: z.boolean().optional(),
});
export type UpdateCommissionRuleInput = z.infer<typeof updateCommissionRuleSchema>;

export const payCommissionsSchema = z.object({
  barberId: z.string().uuid(),
  periodStart: isoDate,
  periodEnd: isoDate,
  notes: z.string().max(500).optional(),
});
export type PayCommissionsInput = z.infer<typeof payCommissionsSchema>;
