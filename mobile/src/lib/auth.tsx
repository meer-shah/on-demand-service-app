import React, { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQueryClient } from '@tanstack/react-query';
import { api } from './api';
import { setOnUnauthorized } from './authEvents';
import type { Role, User } from './types';

interface SignupInput {
  name: string;
  email: string;
  password: string;
  phone: string;
  role?: Extract<Role, 'CUSTOMER' | 'PROVIDER'>;
}

interface AuthState {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (input: SignupInput) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (u: User) => void;
}

const AuthContext = createContext<AuthState>({} as AuthState);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();

  // Restore a persisted session on launch.
  useEffect(() => {
    (async () => {
      const raw = await AsyncStorage.getItem('user');
      if (raw) setUserState(JSON.parse(raw) as User);
      setLoading(false);
    })();
  }, []);

  // Log out automatically when the API reports 401 (expired / deactivated).
  useEffect(() => {
    setOnUnauthorized(() => {
      AsyncStorage.multiRemove(['token', 'user']);
      queryClient.clear();
      setUserState(null);
    });
  }, [queryClient]);

  async function persist(token: string, u: User) {
    await AsyncStorage.multiSet([
      ['token', token],
      ['user', JSON.stringify(u)],
    ]);
    setUserState(u);
  }

  async function login(email: string, password: string) {
    const { token, user: u } = await api<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    await persist(token, u);
  }

  async function signup(input: SignupInput) {
    const { token, user: u } = await api<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    await persist(token, u);
  }

  async function logout() {
    await AsyncStorage.multiRemove(['token', 'user']);
    queryClient.clear(); // don't leak the previous account's cached data
    setUserState(null);
  }

  function setUser(u: User) {
    setUserState(u);
    AsyncStorage.setItem('user', JSON.stringify(u));
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
