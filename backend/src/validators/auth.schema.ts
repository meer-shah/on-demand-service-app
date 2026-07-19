import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().min(1).max(120),
  email: z.string().email().max(190),
  password: z.string().min(8).max(100),
  phone: z.string().min(5).max(20),
  // Public signup may choose CUSTOMER or PROVIDER — never ADMIN (enum omits it).
  role: z.enum(['CUSTOMER', 'PROVIDER']).optional(),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});
export type LoginInput = z.infer<typeof loginSchema>;
