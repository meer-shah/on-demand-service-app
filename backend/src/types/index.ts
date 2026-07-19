import type { Role } from '@prisma/client';

// The authenticated principal, decoded from a verified JWT. Deliberately
// narrow (ISP) — id/role/email, not the whole User row.
export interface AuthUser {
  id: number;
  role: Role;
  email: string;
}

// Normalized pagination params derived from the query string.
export interface PageParams {
  page: number;
  limit: number;
  skip: number;
  take: number;
}

// Make `req.user` available and typed across the app after requireAuth runs.
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}
