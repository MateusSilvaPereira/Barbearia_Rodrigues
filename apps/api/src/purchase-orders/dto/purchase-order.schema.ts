import { z } from 'zod';

export const purchaseOrderItemSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.coerce.number().positive(),
  unitCost: z.coerce.number().min(0),
});
export type PurchaseOrderItemInput = z.infer<typeof purchaseOrderItemSchema>;

export const createPurchaseOrderSchema = z.object({
  supplierId: z.string().uuid(),
  items: z.array(purchaseOrderItemSchema).min(1),
  discount: z.coerce.number().min(0).default(0),
  freight: z.coerce.number().min(0).default(0),
  notes: z.string().max(1000).optional(),
});
export type CreatePurchaseOrderInput = z.infer<typeof createPurchaseOrderSchema>;

export const receiveItemSchema = z.object({
  itemId: z.string().uuid(),
  receivedQuantity: z.coerce.number().min(0),
});

export const receivePurchaseOrderSchema = z.object({
  items: z.array(receiveItemSchema).min(1),
});
export type ReceivePurchaseOrderInput = z.infer<typeof receivePurchaseOrderSchema>;
