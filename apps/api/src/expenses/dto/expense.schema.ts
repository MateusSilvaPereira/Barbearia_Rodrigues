import { z } from 'zod';

const isoDateTime = z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Data inválida');

export const createExpenseCategorySchema = z.object({
  name: z.string().min(2).max(80),
});
export type CreateExpenseCategoryInput = z.infer<typeof createExpenseCategorySchema>;

export const createExpenseSchema = z.object({
  categoryId: z.string().uuid().optional(),
  description: z.string().min(2).max(200),
  amount: z.coerce.number().positive(),
  competenceDate: isoDateTime,
  dueDate: isoDateTime,
  supplierId: z.string().uuid().optional(),
  recurrence: z.enum(['NONE', 'WEEKLY', 'MONTHLY', 'YEARLY']).default('NONE'),
  notes: z.string().max(1000).optional(),
});
export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;

export const updateExpenseSchema = createExpenseSchema.partial();
export type UpdateExpenseInput = z.infer<typeof updateExpenseSchema>;

export const payExpenseSchema = z.object({
  paymentMethodId: z.string().uuid().optional(),
  affectsCashRegister: z.boolean().default(false),
});
export type PayExpenseInput = z.infer<typeof payExpenseSchema>;
