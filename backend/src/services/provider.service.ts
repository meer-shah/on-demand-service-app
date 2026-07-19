import { prisma } from '../lib/prisma';
import { BadRequestError } from '../errors';
import type { AvailabilityInput, OfferedServicesInput } from '../validators/provider.schema';

type Slot = AvailabilityInput['slots'][number];

// Reject overlapping slots on the same day (times are zero-padded "HH:MM", so
// lexicographic comparison is chronological).
function assertNoOverlaps(slots: Slot[]): void {
  const byDay = new Map<number, Slot[]>();
  for (const s of slots) {
    const list = byDay.get(s.dayOfWeek) ?? [];
    list.push(s);
    byDay.set(s.dayOfWeek, list);
  }
  for (const daySlots of byDay.values()) {
    const sorted = [...daySlots].sort((a, b) => a.startTime.localeCompare(b.startTime));
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i].startTime < sorted[i - 1].endTime) {
        throw new BadRequestError('Availability slots overlap on the same day');
      }
    }
  }
}

export function getAvailability(providerId: number) {
  return prisma.providerAvailability.findMany({
    where: { providerId },
    orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
  });
}

// Replace the whole week atomically (ACID: delete + create in one transaction).
export async function setAvailability(providerId: number, input: AvailabilityInput) {
  assertNoOverlaps(input.slots);
  return prisma.$transaction(async (tx) => {
    await tx.providerAvailability.deleteMany({ where: { providerId } });
    if (input.slots.length) {
      await tx.providerAvailability.createMany({ data: input.slots.map((s) => ({ providerId, ...s })) });
    }
    return tx.providerAvailability.findMany({
      where: { providerId },
      orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
    });
  });
}

// Only active services — a service the admin later soft-deleted must not be
// echoed back, otherwise re-saving the set would fail validation (it rejects
// inactive serviceIds) and lock the provider out of editing their offerings.
export function getOfferedServices(providerId: number) {
  return prisma.providerService.findMany({
    where: { providerId, service: { isActive: true } },
    include: { service: { select: { id: true, name: true, price: true, durationMinutes: true } } },
  });
}

// Replace the provider's offered-services set atomically.
export async function setOfferedServices(providerId: number, input: OfferedServicesInput) {
  const ids = [...new Set(input.serviceIds)];
  if (ids.length) {
    const valid = await prisma.service.count({ where: { id: { in: ids }, isActive: true } });
    if (valid !== ids.length) throw new BadRequestError('One or more services are invalid or inactive');
  }
  return prisma.$transaction(async (tx) => {
    await tx.providerService.deleteMany({ where: { providerId } });
    if (ids.length) await tx.providerService.createMany({ data: ids.map((serviceId) => ({ providerId, serviceId })) });
    return tx.providerService.findMany({
      where: { providerId },
      include: { service: { select: { id: true, name: true } } },
    });
  });
}
