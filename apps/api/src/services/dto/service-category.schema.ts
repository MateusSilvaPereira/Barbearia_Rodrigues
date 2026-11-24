import { z } from 'zod';

export const createServiceCategorySchema = z.object({
  name: z.string().min(2).max(80),
  position: z.coerce.number().int().min(0).default(0),
});
export type CreateServiceCategoryInput = z.infer<typeof createServiceCategorySchema>;

export const updateServiceCategorySchema = createServiceCategorySchema.partial();
export type UpdateServiceCategoryInput = z.infer<typeof updateServiceCategorySchema>;
