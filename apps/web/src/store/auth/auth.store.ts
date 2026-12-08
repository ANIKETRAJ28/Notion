import { create } from 'zustand';

import type { IAuthUser } from '@/types/auth/auth.type';

interface AuthState {
  user: IAuthUser | null;
  accessToken: string | null;
  isInitialized: boolean;

  setAuth: (user: IAuthUser, accessToken: string) => void;
  setAccessToken: (accessToken: string) => void;
  setInitialized: (value: boolean) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  isInitialized: false,

  setAuth: (user, accessToken) => {
    set({ user, accessToken });
  },

  setAccessToken: (accessToken) => {
    set({ accessToken });
  },

  setInitialized: (isInitialized) => {
    set({ isInitialized });
  },

  clearAuth: () => {
    set({
      user: null,
      accessToken: null,
    });
  },
}));
