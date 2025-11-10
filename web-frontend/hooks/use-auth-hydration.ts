'use client';

import { useSession, signIn, signOut } from "next-auth/react";
import { useEffect, useState, useCallback } from "react";

interface AuthContextType {
  user: any | null;
  organization: any | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string, organizationSlug?: string) => Promise<boolean>;
  logout: () => Promise<void>;
  refreshAuth: () => Promise<void>;
}

export function useAuthWithHydration(): AuthContextType {
  const { data: session, status } = useSession();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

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
    try {
      await signOut();
    } catch (error) {
      console.error('Logout error:', error);
    }
  }, []);

  const refreshAuth = useCallback(async () => {
    // NextAuth handles session refresh automatically
    // This is kept for compatibility with existing code
  }, []);

  // Prevent hydration mismatch
  const isLoading = !mounted ? true : status === 'loading';
  const isAuthenticated = mounted && status === 'authenticated';

  return {
    user: session?.user || null,
    organization: session?.user?.organization || null,
    isLoading,
    isAuthenticated,
    login,
    logout,
    refreshAuth
  };
}