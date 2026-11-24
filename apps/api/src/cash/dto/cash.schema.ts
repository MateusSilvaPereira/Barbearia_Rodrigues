import { z } from 'zod';

export const openCashRegisterSchema = z.object({
  openingBalance: z.coerce.number().min(0),
  notes: z.string().max(300).optional(),
});
export type OpenCashRegisterInput = z.infer<typeof openCashRegisterSchema>;

export const cashMovementSchema = z.object({
  type: z.enum(['WITHDRAWAL', 'SUPPLY']),
  amount: z.coerce.number().positive(),
  description: z.string().max(300).optional(),
});
export type CashMovementInput = z.infer<typeof cashMovementSchema>;

export const closeCashRegisterSchema = z.object({
  countedCash: z.coerce.number().min(0),
  notes: z.string().max(500).optional(),
});
export type CloseCashRegisterInput = z.infer<typeof closeCashRegisterSchema>;
