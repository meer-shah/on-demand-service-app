import { z } from 'zod';

// Self profile update (US-5). Only name/phone are accepted; any other keys in
// the body (email, role, isActive, password) are stripped by zod (ignored).
export const updateMeSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  phone: z.string().min(5).max(20).optional(),
});
export type UpdateMeInput = z.infer<typeof updateMeSchema>;

// Admin creates a user with an explicit role (chunk 1.7).
export const createUserSchema = z.object({
  name: z.string().min(1).max(120),
  email: z.string().email().max(190),
  password: z.string().min(8).max(100),
  phone: z.string().min(5).max(20),
  role: z.enum(['CUSTOMER', 'PROVIDER', 'ADMIN']),
});
export type CreateUserInput = z.infer<typeof createUserSchema>;

// Admin toggles isActive (chunk 1.7).
export const updateUserSchema = z.object({
  isActive: z.boolean(),
});
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
