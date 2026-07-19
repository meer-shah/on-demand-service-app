import path from 'path';
import dotenv from 'dotenv';
import { z } from 'zod';

// Load .env.test when running tests, otherwise .env — from the backend root.
const envFile = process.env.NODE_ENV === 'test' ? '.env.test' : '.env';
dotenv.config({ path: path.resolve(process.cwd(), envFile) });

const schema = z.object({
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  PORT: z.coerce.number().int().positive().default(4300),
  // Defaults to the local dev origins (never '*' — see REQUIREMENTS §13). An
  // operator can still opt into '*' explicitly, but it is never the default.
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:3300,http://localhost:3400,http://localhost:8081,http://localhost:19006')
    .transform((v) => (v === '*' ? '*' : v.split(',').map((o) => o.trim()).filter(Boolean))),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  // Fail fast with a clear message rather than crashing deep in a request.
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
