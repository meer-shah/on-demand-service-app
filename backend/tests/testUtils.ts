import type { Role } from '@prisma/client';
import { prisma } from '../src/lib/prisma';
import { hashPassword } from '../src/lib/hash';
import { signToken } from '../src/lib/jwt';

// Wipe all rows in FK-safe order for test isolation between cases.
export async function resetDb(): Promise<void> {
  await prisma.booking.deleteMany();
  await prisma.providerService.deleteMany();
  await prisma.providerAvailability.deleteMany();
  await prisma.service.deleteMany();
  await prisma.serviceCategory.deleteMany();
  await prisma.user.deleteMany();
}

// Create a user of a given role directly and return it plus a valid JWT.
export async function makeUser(role: Role, email = `${role.toLowerCase()}@t.dev`) {
  const user = await prisma.user.create({
    data: { name: `${role} User`, email, phone: '12345', passwordHash: await hashPassword('password123'), role },
  });
  return { user, token: signToken(user) };
}

export const authHeader = (token: string) => ({ Authorization: `Bearer ${token}` });
