'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { Booking, Category, Dashboard, ListResult, Service, User } from '@/lib/types';

// Dashboard ------------------------------------------------------------------
export function useDashboard() {
  return useQuery({ queryKey: ['dashboard'], queryFn: () => api<Dashboard>('/admin/dashboard') });
}

// Users ----------------------------------------------------------------------
export function useUsers() {
  return useQuery({ queryKey: ['users'], queryFn: () => api<ListResult<User>>('/users?limit=100') });
}

export function useCreateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) => api('/users', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });
}

export function useSetUserActive() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) =>
      api(`/users/${id}`, { method: 'PATCH', body: JSON.stringify({ isActive }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });
}

// Categories -----------------------------------------------------------------
// Admin sees inactive rows too (so they can be reactivated).
export function useCategories() {
  return useQuery({ queryKey: ['categories'], queryFn: () => api<ListResult<Category>>('/categories?limit=100&includeInactive=1') });
}

export function useCategoryMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ['categories'] });
  return {
    create: useMutation({ mutationFn: (b: Record<string, unknown>) => api('/categories', { method: 'POST', body: JSON.stringify(b) }), onSuccess: invalidate }),
    update: useMutation({ mutationFn: ({ id, ...b }: { id: number } & Record<string, unknown>) => api(`/categories/${id}`, { method: 'PUT', body: JSON.stringify(b) }), onSuccess: invalidate }),
    remove: useMutation({ mutationFn: (id: number) => api(`/categories/${id}`, { method: 'DELETE' }), onSuccess: invalidate }),
  };
}

// Services -------------------------------------------------------------------
// Admin sees inactive rows too (so they can be reactivated).
export function useServices() {
  return useQuery({ queryKey: ['services'], queryFn: () => api<ListResult<Service>>('/services?limit=100&includeInactive=1') });
}

export function useServiceMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ['services'] });
  return {
    create: useMutation({ mutationFn: (b: Record<string, unknown>) => api('/services', { method: 'POST', body: JSON.stringify(b) }), onSuccess: invalidate }),
    update: useMutation({ mutationFn: ({ id, ...b }: { id: number } & Record<string, unknown>) => api(`/services/${id}`, { method: 'PUT', body: JSON.stringify(b) }), onSuccess: invalidate }),
    remove: useMutation({ mutationFn: (id: number) => api(`/services/${id}`, { method: 'DELETE' }), onSuccess: invalidate }),
  };
}

// Bookings -------------------------------------------------------------------
export function useBookings() {
  return useQuery({ queryKey: ['bookings'], queryFn: () => api<ListResult<Booking>>('/bookings?limit=100') });
}

export function useUpdateBookingStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      api(`/bookings/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bookings'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
