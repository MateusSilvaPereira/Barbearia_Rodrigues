import { z } from 'zod';

export const createProductCategorySchema = z.object({
  name: z.string().min(2).max(80),
});
export type CreateProductCategoryInput = z.infer<typeof createProductCategorySchema>;

export const createProductSchema = z.object({
  name: z.string().min(2).max(120),
  internalCode: z.string().max(40).optional(),
  barcode: z.string().max(40).optional(),
  categoryId: z.string().uuid().nullable().optional(),
  description: z.string().max(1000).nullable().optional(),
  imageUrl: z.string().url().nullable().optional(),
  supplierId: z.string().uuid().nullable().optional(),
  costPrice: z.coerce.number().min(0),
  salePrice: z.coerce.number().positive(),
  minStock: z.coerce.number().min(0).default(0),
  unit: z.string().min(1).max(10).default('un'),
  location: z.string().max(80).nullable().optional(),
  active: z.boolean().default(true),
  initialStock: z.coerce.number().min(0).default(0),
});
export type CreateProductInput = z.infer<typeof createProductSchema>;

export const updateProductSchema = createProductSchema.omit({ initialStock: true }).partial();
export type UpdateProductInput = z.infer<typeof updateProductSchema>;

export const stockMovementSchema = z.object({
  type: z.enum(['IN', 'OUT', 'INTERNAL_USE', 'LOSS', 'DAMAGE', 'RETURN', 'ADJUSTMENT']),
  quantity: z.coerce.number().positive(),
  /** Obrigatório apenas para `ADJUSTMENT` (correção de inventário) — define se soma ou subtrai. */
  direction: z.enum(['IN', 'OUT']).optional(),
  reason: z.string().max(300).optional(),
  documentRef: z.string().max(100).optional(),
});
export type StockMovementInput = z.infer<typeof stockMovementSchema>;
