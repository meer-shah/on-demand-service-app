import type { User } from '@prisma/client';

// Response projection: never expose the password hash. Deriving from the
// Prisma type (Omit) keeps this in lockstep with the schema automatically.
export type PublicUser = Omit<User, 'passwordHash'>;

export function toPublicUser(user: User): PublicUser {
  const { passwordHash: _passwordHash, ...rest } = user;
  return rest;
}
