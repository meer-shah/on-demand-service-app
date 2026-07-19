import type { Role } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { hashPassword } from '../lib/hash';
import { buildMeta } from '../lib/pagination';
import { BadRequestError, ConflictError, NotFoundError } from '../errors';
import { toPublicUser, type PublicUser } from '../domain/user';
import type { PageParams } from '../types';
import type { UpdateMeInput, CreateUserInput } from '../validators/user.schema';

// Update the caller's own profile (name/phone only). Id comes from the token.
export async function updateMe(userId: number, input: UpdateMeInput): Promise<PublicUser> {
  const user = await prisma.user.update({ where: { id: userId }, data: input });
  return toPublicUser(user);
}

// --- Admin-only ---

export async function listUsers(page: PageParams, role?: Role) {
  const where = role ? { role } : {};
  const [rows, total] = await Promise.all([
    prisma.user.findMany({ where, skip: page.skip, take: page.take, orderBy: { createdAt: 'desc' } }),
    prisma.user.count({ where }),
  ]);
  return { items: rows.map(toPublicUser), meta: buildMeta(total, page) };
}

// Admin creates a user with an explicit role (how providers/admins are made).
export async function createUser(input: CreateUserInput): Promise<PublicUser> {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw new ConflictError('Email already registered');
  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      phone: input.phone,
      role: input.role,
      passwordHash: await hashPassword(input.password),
    },
  });
  return toPublicUser(user);
}

export async function setUserActive(id: number, isActive: boolean): Promise<PublicUser> {
  if (!isActive) {
    const target = await prisma.user.findUnique({ where: { id }, select: { role: true } });
    if (!target) throw new NotFoundError('User not found');
    // Never leave the platform with zero active admins.
    if (target.role === 'ADMIN') {
      const activeAdmins = await prisma.user.count({ where: { role: 'ADMIN', isActive: true } });
      if (activeAdmins <= 1) throw new BadRequestError('Cannot deactivate the last active admin');
    }
  }
  const user = await prisma.user.update({ where: { id }, data: { isActive } });
  return toPublicUser(user);
}
