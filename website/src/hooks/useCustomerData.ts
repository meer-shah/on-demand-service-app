'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { Booking, ListResult, Provider, Service } from '@/lib/types';

export function useServices() {
  return useQuery({ queryKey: ['services'], queryFn: () => api<ListResult<Service>>('/services?limit=100') });
}

export function useService(id: number) {
  return useQuery({
    queryKey: ['service', id],
    queryFn: async () => {
      const list = await api<ListResult<Service>>('/services?limit=100');
      return list.items.find((s) => s.id === id) ?? null;
    },
  });
}

export function useServiceProviders(serviceId: number) {
  return useQuery({
    queryKey: ['service-providers', serviceId],
    queryFn: () => api<{ items: Provider[] }>(`/services/${serviceId}/providers`),
  });
}

export function useBookings() {
  return useQuery({ queryKey: ['bookings'], queryFn: () => api<ListResult<Booking>>('/bookings?limit=100') });
}

export function useCreateBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { serviceId: number; providerId: number; scheduledAt: string; address?: string; notes?: string }) =>
      api('/bookings', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['bookings'] }),
  });
}

export function useCancelBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api(`/bookings/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status: 'CANCELLED' }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['bookings'] }),
  });
}

export function useUpdateProfile() {
  return useMutation({
    mutationFn: (body: { name?: string; phone?: string }) =>
      api<{ user: { id: number; name: string; email: string; phone: string; role: 'CUSTOMER' | 'PROVIDER' | 'ADMIN' } }>('/users/me', {
        method: 'PATCH',
        body: JSON.stringify(body),
      }),
  });
}
