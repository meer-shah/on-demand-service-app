import { z } from 'zod';

export const createBookingSchema = z.object({
  serviceId: z.number().int().positive(),
  providerId: z.number().int().positive(),
  scheduledAt: z.coerce.date(),
  address: z.string().max(255).optional(),
  notes: z.string().max(2000).optional(),
});
export type CreateBookingInput = z.infer<typeof createBookingSchema>;

export const updateStatusSchema = z.object({
  status: z.enum(['PENDING', 'ACCEPTED', 'REJECTED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']),
});
export type UpdateStatusInput = z.infer<typeof updateStatusSchema>;
