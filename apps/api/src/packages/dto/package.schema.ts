import { z } from 'zod';
import { paymentInputSchema } from '../../sales/dto/sale.schema.js';

export const packageItemInputSchema = z.object({
  serviceId: z.string().uuid(),
  quantityIncluded: z.coerce.number().int().min(1),
});

export const createPackageSchema = z.object({
  name: z.string().min(2).max(120),
  description: z.string().max(500).nullable().optional(),
  price: z.coerce.number().positive(),
  validityDays: z.coerce.number().int().min(1),
  items: z.array(packageItemInputSchema).min(1),
});
export type CreatePackageInput = z.infer<typeof createPackageSchema>;

export const updatePackageSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  description: z.string().max(500).nullable().optional(),
  price: z.coerce.number().positive().optional(),
  validityDays: z.coerce.number().int().min(1).optional(),
  active: z.boolean().optional(),
  items: z.array(packageItemInputSchema).min(1).optional(),
});
export type UpdatePackageInput = z.infer<typeof updatePackageSchema>;

export const sellPackageSchema = z.object({
  customerId: z.string().uuid(),
  payments: z.array(paymentInputSchema).min(1),
});
export type SellPackageInput = z.infer<typeof sellPackageSchema>;
