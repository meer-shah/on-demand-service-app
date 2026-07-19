import { z } from 'zod';

export const createServiceSchema = z.object({
  categoryId: z.number().int().positive(),
  name: z.string().min(1).max(150),
  description: z.string().max(2000).optional(),
  price: z.number().nonnegative(),
  durationMinutes: z.number().int().positive(),
});
export type CreateServiceInput = z.infer<typeof createServiceSchema>;

export const updateServiceSchema = z.object({
  categoryId: z.number().int().positive().optional(),
  name: z.string().min(1).max(150).optional(),
  description: z.string().max(2000).optional(),
  price: z.number().nonnegative().optional(),
  durationMinutes: z.number().int().positive().optional(),
  isActive: z.boolean().optional(),
});
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>;
