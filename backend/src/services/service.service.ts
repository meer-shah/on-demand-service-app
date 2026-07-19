import type { Service } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { buildMeta } from '../lib/pagination';
import { NotFoundError } from '../errors';
import type { PageParams } from '../types';
import type { CreateServiceInput, UpdateServiceInput } from '../validators/service.schema';

interface ProviderSummary {
  id: number;
  name: string;
  phone: string;
}

// Customer-facing: only active services whose category is also active.
// Admin (includeInactive) sees everything so it can reactivate soft-deleted rows.
export async function listServices(page: PageParams, categoryId?: number, includeInactive = false) {
  const where = includeInactive
    ? { ...(categoryId ? { categoryId } : {}) }
    : { isActive: true, category: { isActive: true }, ...(categoryId ? { categoryId } : {}) };
  const [items, total] = await Promise.all([
    prisma.service.findMany({
      where,
      skip: page.skip,
      take: page.take,
      orderBy: { name: 'asc' },
      include: { category: { select: { id: true, name: true } } },
    }),
    prisma.service.count({ where }),
  ]);
  return { items, meta: buildMeta(total, page) };
}

export function createService(input: CreateServiceInput): Promise<Service> {
  return prisma.service.create({ data: input });
}

export function updateService(id: number, input: UpdateServiceInput): Promise<Service> {
  return prisma.service.update({ where: { id }, data: input });
}

export function deactivateService(id: number): Promise<Service> {
  return prisma.service.update({ where: { id }, data: { isActive: false } });
}

// Providers who offer a given service — excludes deactivated providers so a
// customer can never book someone who can't log in to accept (REQUIREMENTS §11).
// Returns only id/name/phone (not email/timestamps) — the customer picking a
// provider doesn't need their account metadata.
export async function listProvidersForService(serviceId: number): Promise<ProviderSummary[]> {
  const service = await prisma.service.findUnique({ where: { id: serviceId } });
  if (!service || !service.isActive) throw new NotFoundError('Service not found');

  const links = await prisma.providerService.findMany({
    where: { serviceId, provider: { isActive: true } },
    select: { provider: { select: { id: true, name: true, phone: true } } },
    orderBy: { provider: { name: 'asc' } },
  });
  return links.map((link) => link.provider);
}
