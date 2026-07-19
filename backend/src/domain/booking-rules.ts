import type { BookingStatus, Role } from '@prisma/client';

// The booking state machine (REQUIREMENTS §11 / DIAGRAMS #9), isolated from
// I/O so it's pure and unit-testable. Terminal states have no outgoing edges.

export interface Actor {
  id: number;
  role: Role;
}
export interface BookingRef {
  customerId: number;
  providerId: number;
  status: BookingStatus;
}

const EDGES: Record<BookingStatus, BookingStatus[]> = {
  PENDING: ['ACCEPTED', 'REJECTED', 'CANCELLED'],
  ACCEPTED: ['IN_PROGRESS', 'CANCELLED'],
  IN_PROGRESS: ['COMPLETED', 'CANCELLED'],
  REJECTED: [],
  COMPLETED: [],
  CANCELLED: [],
};

// Is (from → to) a legal edge at all? (Terminal / wrong-order → false → 400.)
export function isValidEdge(from: BookingStatus, to: BookingStatus): boolean {
  return EDGES[from].includes(to);
}

// Given a legal edge, may THIS actor perform it? (false → 403.)
export function isActorPermitted(actor: Actor, booking: BookingRef, to: BookingStatus): boolean {
  const isAdmin = actor.role === 'ADMIN';
  const isAssignedProvider = actor.role === 'PROVIDER' && actor.id === booking.providerId;
  const isOwnerCustomer = actor.role === 'CUSTOMER' && actor.id === booking.customerId;

  if (to === 'CANCELLED') {
    if (isAdmin) return true; // admin cancels any non-terminal
    if (isOwnerCustomer) return booking.status === 'PENDING' || booking.status === 'ACCEPTED';
    return false; // providers never cancel
  }
  // accept / reject / start / complete → assigned provider or admin
  return isAdmin || isAssignedProvider;
}
