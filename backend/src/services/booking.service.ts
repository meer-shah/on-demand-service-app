import type { BookingStatus, Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { buildMeta } from '../lib/pagination';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../errors';
import { isValidEdge, isActorPermitted, type Actor } from '../domain/booking-rules';
import type { PageParams } from '../types';
import type { CreateBookingInput } from '../validators/booking.schema';

// Shared related-data projection — never exposes passwordHash.
const bookingInclude = {
  service: { select: { id: true, name: true, price: true, durationMinutes: true } },
  provider: { select: { id: true, name: true, phone: true } },
  customer: { select: { id: true, name: true, phone: true } },
} satisfies Prisma.BookingInclude;

export async function createBooking(customerId: number, input: CreateBookingInput) {
  if (input.scheduledAt.getTime() <= Date.now()) {
    throw new BadRequestError('scheduledAt must be in the future');
  }

  const [service, offering, provider] = await Promise.all([
    prisma.service.findUnique({ where: { id: input.serviceId } }),
    prisma.providerService.findUnique({
      where: { providerId_serviceId: { providerId: input.providerId, serviceId: input.serviceId } },
    }),
    prisma.user.findUnique({ where: { id: input.providerId } }),
  ]);

  if (!service || !service.isActive) throw new BadRequestError('Service is not available');
  if (!provider || provider.role !== 'PROVIDER' || !provider.isActive) {
    throw new BadRequestError('Provider is not available');
  }
  if (!offering) throw new BadRequestError('This provider does not offer the selected service');

  return prisma.booking.create({
    data: {
      customerId,
      providerId: input.providerId,
      serviceId: input.serviceId,
      scheduledAt: input.scheduledAt,
      address: input.address,
      notes: input.notes,
    },
    include: bookingInclude,
  });
}

// Role-scoped list — derived from the actor, never from a query param.
export async function listBookings(actor: Actor, page: PageParams) {
  const where: Prisma.BookingWhereInput =
    actor.role === 'ADMIN' ? {} : actor.role === 'PROVIDER' ? { providerId: actor.id } : { customerId: actor.id };

  const [items, total] = await Promise.all([
    prisma.booking.findMany({ where, skip: page.skip, take: page.take, orderBy: { createdAt: 'desc' }, include: bookingInclude }),
    prisma.booking.count({ where }),
  ]);
  return { items, meta: buildMeta(total, page) };
}

export async function getBooking(id: number, actor: Actor) {
  const booking = await prisma.booking.findUnique({ where: { id }, include: bookingInclude });
  if (!booking) throw new NotFoundError('Booking not found');

  const allowed =
    actor.role === 'ADMIN' || booking.customerId === actor.id || booking.providerId === actor.id;
  if (!allowed) throw new ForbiddenError('Not permitted to view this booking');
  return booking;
}

export async function updateStatus(id: number, to: BookingStatus, actor: Actor) {
  const booking = await prisma.booking.findUnique({ where: { id } });
  if (!booking) throw new NotFoundError('Booking not found');

  if (!isValidEdge(booking.status, to)) {
    throw new BadRequestError(`Cannot change status from ${booking.status} to ${to}`);
  }
  if (!isActorPermitted(actor, booking, to)) {
    throw new ForbiddenError('Not permitted to perform this transition');
  }

  // ACID compare-and-set: only applies if the status is still what we checked.
  const result = await prisma.booking.updateMany({
    where: { id, status: booking.status },
    data: { status: to },
  });
  if (result.count !== 1) throw new ConflictError('Booking was updated concurrently; please retry');

  return prisma.booking.findUnique({ where: { id }, include: bookingInclude });
}
