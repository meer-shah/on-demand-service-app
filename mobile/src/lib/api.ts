import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireUnauthorized } from './authEvents';

const BASE = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:4300/api';

export class ApiError extends Error {
  status: number;
  body: unknown;
  constructor(status: number, message: string, body?: unknown) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

// Fetch wrapper: attaches the Bearer token (from AsyncStorage) and normalizes errors.
export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = await AsyncStorage.getItem('token');
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    // 401 on a *session* request = token expired / account deactivated → log out.
    // A 401 from a login/register attempt is just wrong credentials — don't wipe state.
    const isAuthAttempt = path === '/auth/login' || path === '/auth/register';
    if (res.status === 401 && !isAuthAttempt) fireUnauthorized();
    throw new ApiError(res.status, (data as { error?: string })?.error ?? 'Request failed', data);
  }
  return data as T;
}
