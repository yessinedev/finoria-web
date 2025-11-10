'use client';

import { useSession, signIn, signOut } from 'next-auth/react';
import { useCallback } from 'react';

interface AuthContextType {
  user: any | null;
  organization: any | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string, organizationSlug?: string) => Promise<boolean>;
  logout: () => Promise<void>;
  refreshAuth: () => Promise<void>;
}

export function useAuth(): AuthContextType {
  const { data: session, status } = useSession();

  const login = useCallback(async (email: string, password: string, organizationSlug?: string): Promise<boolean> => {
    try {
      const result = await signIn('credentials', {
        email,
        password,
        organizationSlug,
        redirect: false
      });
      
      return !result?.error;
    } catch (error) {
      console.error('Login error:', error);
      return false;
    }
  }, []);

  const logout = useCallback(async () => {
    await signOut();
  }, []);

  const refreshAuth = useCallback(async () => {
    // NextAuth handles session refresh automatically
    // This is kept for compatibility with existing code
  }, []);

  return {
    user: session?.user || null,
    organization: session?.user?.organization || null,
    isLoading: status === 'loading',
    isAuthenticated: status === 'authenticated',
    login,
    logout,
    refreshAuth
  };
}