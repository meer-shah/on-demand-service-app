import type { ServiceCategory } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { buildMeta } from '../lib/pagination';
import type { PageParams } from '../types';
import type { CreateCategoryInput, UpdateCategoryInput } from '../validators/category.schema';

// Customers see only active categories; admin (includeInactive) sees all so it
// can reactivate soft-deleted ones.
export async function listCategories(page: PageParams, includeInactive = false) {
  const where = includeInactive ? {} : { isActive: true };
  const [items, total] = await Promise.all([
    prisma.serviceCategory.findMany({ where, skip: page.skip, take: page.take, orderBy: { name: 'asc' } }),
    prisma.serviceCategory.count({ where }),
  ]);
  return { items, meta: buildMeta(total, page) };
}

export function createCategory(input: CreateCategoryInput): Promise<ServiceCategory> {
  return prisma.serviceCategory.create({ data: input });
}

export function updateCategory(id: number, input: UpdateCategoryInput): Promise<ServiceCategory> {
  // P2025 (not found) is mapped to 404 by the error handler.
  return prisma.serviceCategory.update({ where: { id }, data: input });
}

// Soft-delete: never hard-remove a category that services/bookings may reference.
export function deactivateCategory(id: number): Promise<ServiceCategory> {
  return prisma.serviceCategory.update({ where: { id }, data: { isActive: false } });
}
