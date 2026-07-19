import type { BookingStatus } from './types';

export const colors = {
  brand: '#4f46e5',
  brandDark: '#4338ca',
  bg: '#f9fafb',
  card: '#ffffff',
  border: '#e5e7eb',
  text: '#111827',
  muted: '#6b7280',
  danger: '#dc2626',
  success: '#16a34a',
  white: '#ffffff',
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };

export const radius = { sm: 6, md: 10, lg: 16, full: 999 };

// One source of truth for booking-status colour, reused everywhere.
export const statusColor: Record<BookingStatus, string> = {
  PENDING: '#b45309',
  ACCEPTED: '#1d4ed8',
  IN_PROGRESS: '#7c3aed',
  COMPLETED: '#15803d',
  REJECTED: '#b91c1c',
  CANCELLED: '#6b7280',
};
