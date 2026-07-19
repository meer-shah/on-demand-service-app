import { PrismaClient } from '@prisma/client';

// Single shared Prisma client (the data-access layer for every service).
export const prisma = new PrismaClient();
