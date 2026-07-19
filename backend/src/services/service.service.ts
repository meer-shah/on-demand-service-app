import type { Service } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { buildMeta } from '../lib/pagination';
import { NotFoundError } from '../errors';
import { toPublicUser, type PublicUser } from '../domain/user';
import type { PageParams } from '../types';
import type { CreateServiceInput, UpdateServiceInput } from '../validators/service.schema';

// Active services only (REQUIREMENTS §11), optionally filtered by category.
export async function listServices(page: PageParams, categoryId?: number) {
  const where = { isActive: true, ...(categoryId ? { categoryId } : {}) };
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
export async function listProvidersForService(serviceId: number): Promise<PublicUser[]> {
  const service = await prisma.service.findUnique({ where: { id: serviceId } });
  if (!service || !service.isActive) throw new NotFoundError('Service not found');

  const links = await prisma.providerService.findMany({
    where: { serviceId, provider: { isActive: true } },
    include: { provider: true },
    orderBy: { provider: { name: 'asc' } },
  });
  return links.map((link) => toPublicUser(link.provider));
}
