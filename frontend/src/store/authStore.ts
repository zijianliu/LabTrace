import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User, AuthState, LoginCredentials, LoginResult } from '../types';
import { authApi } from '../services/api';

interface AuthStore extends AuthState {
  login: (credentials: LoginCredentials) => Promise<LoginResult>;
  logout: () => void;
  checkAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,

      login: async (credentials: LoginCredentials) => {
        const result = await authApi.login(credentials);
        
        set({
          user: result.user,
          token: result.token,
          isAuthenticated: true
        });

        return result;
      },

      logout: () => {
        set({
          user: null,
          token: null,
          isAuthenticated: false
        });
      },

      checkAuth: async () => {
        const { token } = get();
        
        if (!token) {
          set({
            user: null,
            token: null,
            isAuthenticated: false
          });
          return;
        }

        try {
          const user = await authApi.getCurrentUser();
          
          set({
            user,
            isAuthenticated: true
          });
        } catch {
          set({
            user: null,
            token: null,
            isAuthenticated: false
          });
        }
      }
    }),
    {
      name: 'labtrace-auth',
      partialize: (state) => ({
        token: state.token
      })
    }
  )
);
