import { prisma } from '../lib/prisma';
import { hashPassword, verifyPassword } from '../lib/hash';
import { signToken } from '../lib/jwt';
import { toPublicUser, type PublicUser } from '../domain/user';
import { ConflictError, ForbiddenError, NotFoundError, UnauthorizedError } from '../errors';
import type { RegisterInput, LoginInput } from '../validators/auth.schema';

interface AuthResult {
  user: PublicUser;
  token: string;
}

// Public self-registration may create a CUSTOMER or PROVIDER (chosen at signup);
// ADMIN can only be created via the seed or admin POST /users (see REQUIREMENTS §15).
export async function register(input: RegisterInput): Promise<AuthResult> {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw new ConflictError('Email already registered');

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      phone: input.phone,
      passwordHash: await hashPassword(input.password),
      role: input.role ?? 'CUSTOMER',
    },
  });
  return { user: toPublicUser(user), token: signToken(user) };
}

export async function login(input: LoginInput): Promise<AuthResult> {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  // Same message for unknown email and wrong password — don't reveal which.
  if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
    throw new UnauthorizedError('Invalid email or password');
  }
  if (!user.isActive) throw new ForbiddenError('Account is deactivated');

  return { user: toPublicUser(user), token: signToken(user) };
}

export async function getById(id: number): Promise<PublicUser> {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw new NotFoundError('User not found');
  return toPublicUser(user);
}
