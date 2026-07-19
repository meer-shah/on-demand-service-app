import { z } from 'zod';

export const createCategorySchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(2000).optional(),
});
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;

export const updateCategorySchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(2000).optional(),
  isActive: z.boolean().optional(), // lets admin reactivate a soft-deleted category
});
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
