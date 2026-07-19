import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api';
import type { AvailabilitySlot, Booking, ListResult, Provider, Service, User } from './types';

// Customer -------------------------------------------------------------------
export function useServices() {
  return useQuery({ queryKey: ['services'], queryFn: () => api<ListResult<Service>>('/services?limit=100') });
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

export function useUpdateBookingStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      api(`/bookings/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['bookings'] }),
  });
}

// Provider -------------------------------------------------------------------
export function useAvailability() {
  return useQuery({
    queryKey: ['availability'],
    queryFn: () => api<{ items: AvailabilitySlot[] }>('/providers/me/availability'),
  });
}

export function useSetAvailability() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (slots: AvailabilitySlot[]) => api('/providers/me/availability', { method: 'PUT', body: JSON.stringify({ slots }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['availability'] }),
  });
}

// Profile (US-5) -------------------------------------------------------------
export function useUpdateProfile() {
  return useMutation({
    mutationFn: (body: { name?: string; phone?: string }) =>
      api<{ user: User }>('/users/me', { method: 'PATCH', body: JSON.stringify(body) }),
  });
}
