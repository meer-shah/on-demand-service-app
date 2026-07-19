import type { BookingStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';

// Live counts for the admin dashboard (US-13). Computed per request — correct
// at this scale; no caching layer needed.
export async function getDashboard() {
  const [userCount, bookingCount, grouped] = await Promise.all([
    prisma.user.count(),
    prisma.booking.count(),
    prisma.booking.groupBy({ by: ['status'], _count: true }),
  ]);

  const bookingsByStatus = grouped.reduce<Record<string, number>>((acc, row) => {
    acc[row.status as BookingStatus] = row._count;
    return acc;
  }, {});

  return { userCount, bookingCount, bookingsByStatus };
}
