import { api } from './api';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: 'CUSTOMER' | 'PROVIDER' | 'ADMIN';
}

export function saveAuth(token: string, user: AuthUser): void {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
}

export function getUser(): AuthUser | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem('user');
  return raw ? (JSON.parse(raw) as AuthUser) : null;
}

export function clearAuth(): void {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

export async function login(email: string, password: string): Promise<AuthUser> {
  const { token, user } = await api<{ token: string; user: AuthUser }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  // This site is the customer web app. Providers use the mobile app; admins use
  // the admin panel — reject them here rather than showing the wrong UI.
  if (user.role !== 'CUSTOMER') {
    throw new Error('This site is for customers. Providers use the mobile app; admins use the admin panel.');
  }
  saveAuth(token, user);
  return user;
}

export async function signup(input: { name: string; email: string; password: string; phone: string }): Promise<AuthUser> {
  const { token, user } = await api<{ token: string; user: AuthUser }>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  saveAuth(token, user);
  return user;
}
