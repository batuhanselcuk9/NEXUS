'use client';

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  ReactNode,
} from 'react';
import { User, AuthLoginRequest, AuthRegisterRequest, AuthResponse } from '@/entities/user/model/types';
import apiClient from '@/shared/lib/api-client';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (data: AuthLoginRequest) => Promise<void>;
  register: (data: AuthRegisterRequest) => Promise<void>;
  logout: () => void;
  updateUser: (user: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load user from localStorage on mount
  useEffect(() => {
    const savedUser = localStorage.getItem('nexus_user');
    const savedToken = localStorage.getItem('nexus_token');

    if (savedUser && savedToken) {
      try {
        setUser(JSON.parse(savedUser));
      } catch {
        localStorage.removeItem('nexus_user');
        localStorage.removeItem('nexus_token');
      }
    }
    setIsLoading(false);
  }, []);

  const login = useCallback(async (data: AuthLoginRequest) => {
    const response = await apiClient.post<AuthResponse>('/auth/login', data);
    const { accessToken, user: userData } = response.data;

    localStorage.setItem('nexus_token', accessToken);
    localStorage.setItem('nexus_user', JSON.stringify(userData));
    setUser(userData);
  }, []);

  const register = useCallback(async (data: AuthRegisterRequest) => {
    const response = await apiClient.post<AuthResponse>('/auth/register', data);
    const { accessToken, user: userData } = response.data;

    localStorage.setItem('nexus_token', accessToken);
    localStorage.setItem('nexus_user', JSON.stringify(userData));
    setUser(userData);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('nexus_token');
    localStorage.removeItem('nexus_user');
    setUser(null);
  }, []);

  const updateUser = useCallback((updates: Partial<User>) => {
    setUser((prev) => {
      if (!prev) return null;
      const updated = { ...prev, ...updates };
      localStorage.setItem('nexus_user', JSON.stringify(updated));
      return updated;
    });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
