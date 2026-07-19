export interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: 'CUSTOMER' | 'PROVIDER' | 'ADMIN';
  isActive: boolean;
  createdAt: string;
}

export interface Category {
  id: number;
  name: string;
  description?: string | null;
  isActive: boolean;
}

export interface Service {
  id: number;
  categoryId: number;
  name: string;
  description?: string | null;
  price: string; // Prisma Decimal serializes to string
  durationMinutes: number;
  isActive: boolean;
  category?: { id: number; name: string };
}

export interface Booking {
  id: number;
  status: string;
  scheduledAt: string;
  address?: string | null;
  notes?: string | null;
  createdAt: string;
  service: { id: number; name: string; price: string };
  provider: { id: number; name: string; phone: string };
  customer: { id: number; name: string; phone: string };
}

export interface Dashboard {
  userCount: number;
  bookingCount: number;
  bookingsByStatus: Record<string, number>;
}

export interface ListResult<T> {
  items: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}
