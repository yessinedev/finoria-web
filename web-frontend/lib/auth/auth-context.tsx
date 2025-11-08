'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { authService, AuthResponse } from '../api/auth.service';

interface AuthContextType {
  user: any | null;
  organization: any | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (data: AuthResponse) => void;
  logout: () => void;
  refreshAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<any | null>(null);
  const [organization, setOrganization] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshAuth = useCallback(async () => {
    const token = authService.getToken();
    
    // If there's no token, don't try to refresh
    if (!token) {
      setIsLoading(false);
      setUser(null);
      setOrganization(null);
      return;
    }

    try {
      const data = await authService.getMe();
      setUser(data.user);
      setOrganization(data.organization);
      authService.setAuthData(data);
    } catch (error) {
      console.error('Failed to refresh auth:', error);
      // Only clear auth if we got a 401 (unauthorized)
      // Don't clear on network errors or other issues
      authService.logout();
      setUser(null);
      setOrganization(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const authData = authService.getAuthData();
    const token = authService.getToken();
    
    // Set initial state from localStorage if available
    if (authData && token) {
      setUser(authData.user);
      setOrganization(authData.organization);
      // Still refresh to verify token is valid
      refreshAuth();
    } else {
      // No token, just set loading to false
      setIsLoading(false);
      setUser(null);
      setOrganization(null);
    }
  }, [refreshAuth]);

  const login = (data: AuthResponse) => {
    authService.setAuthData(data);
    setUser(data.user);
    setOrganization(data.organization);
  };

  const logout = () => {
    authService.logout();
    setUser(null);
    setOrganization(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        organization,
        isLoading,
        isAuthenticated: !!user,
        login,
        logout,
        refreshAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

