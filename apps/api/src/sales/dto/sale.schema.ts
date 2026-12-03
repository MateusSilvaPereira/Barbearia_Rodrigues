import { z } from 'zod';

export const paymentInputSchema = z.object({
  paymentMethodId: z.string().uuid(),
  amount: z.coerce.number().positive(),
  installments: z.coerce.number().int().min(1).default(1),
});
export type PaymentInput = z.infer<typeof paymentInputSchema>;

export const finalizeAttendanceSaleSchema = z.object({
  discount: z.coerce.number().min(0).default(0),
  tip: z.coerce.number().min(0).default(0),
  payments: z.array(paymentInputSchema).min(1),
  couponCode: z.string().min(3).max(30).optional(),
  redeemPoints: z.coerce.number().int().min(0).default(0),
});
export type FinalizeAttendanceSaleInput = z.infer<typeof finalizeAttendanceSaleSchema>;

export const directSaleItemSchema = z
  .object({
    serviceId: z.string().uuid().optional(),
    productId: z.string().uuid().optional(),
    barberId: z.string().uuid().optional(),
    quantity: z.coerce.number().int().min(1).default(1),
    discount: z.coerce.number().min(0).default(0),
  })
  .refine((data) => !!data.serviceId !== !!data.productId, {
    message: 'Informe serviceId OU productId (nunca os dois)',
  });

export const createDirectSaleSchema = z.object({
  customerId: z.string().uuid().optional(),
  items: z.array(directSaleItemSchema).min(1),
  discount: z.coerce.number().min(0).default(0),
  tip: z.coerce.number().min(0).default(0),
  payments: z.array(paymentInputSchema).min(1),
  couponCode: z.string().min(3).max(30).optional(),
  redeemPoints: z.coerce.number().int().min(0).default(0),
});
export type CreateDirectSaleInput = z.infer<typeof createDirectSaleSchema>;

export const cancelSaleSchema = z.object({ reason: z.string().min(2).max(300) });
export type CancelSaleInput = z.infer<typeof cancelSaleSchema>;
