import { z } from 'zod';

export const updateCustomerSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  email: z.string().email().nullable().optional(),
  birthDate: z
    .string()
    .refine((v) => !Number.isNaN(Date.parse(v)), 'Data inválida')
    .nullable()
    .optional(),
  notes: z.string().max(2000).nullable().optional(),
  preferences: z.string().max(500).nullable().optional(),
  favoriteBarberId: z.string().uuid().nullable().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
});
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
