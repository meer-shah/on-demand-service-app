export type BookingStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface Service {
  id: number;
  name: string;
  description?: string | null;
  price: string;
  durationMinutes: number;
  category?: { id: number; name: string };
}

export interface Provider {
  id: number;
  name: string;
  phone: string;
}

export interface Booking {
  id: number;
  status: BookingStatus;
  scheduledAt: string;
  address?: string | null;
  notes?: string | null;
  createdAt: string;
  service: { id: number; name: string; price: string };
  provider: { id: number; name: string; phone: string };
  customer: { id: number; name: string; phone: string };
}

export interface ListResult<T> {
  items: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}
