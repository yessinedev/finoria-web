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

  const refreshAuth = useCallback(async (setLoadingOnComplete = false) => {
    const token = authService.getToken();
    
    // If there's no token, don't try to refresh
    if (!token) {
      if (setLoadingOnComplete) {
        setIsLoading(false);
      }
      setUser(null);
      setOrganization(null);
      return;
    }

    try {
      const data = await authService.getMe();
      setUser(data.user);
      setOrganization(data.organization);
      authService.setAuthData(data);
    } catch (error: any) {
      console.error('Failed to refresh auth:', error);
      // Only clear auth if we got a definitive 401 or 403 response
      // Don't clear on network errors, timeouts, or other issues
      const status = error?.response?.status;
      if (status === 401 || status === 403) {
        // Token is definitely invalid - clear auth
        console.log('Token invalid, clearing auth state');
        // Only clear if this is not during initial load (to prevent clearing before components mount)
        // The API client will handle redirecting on subsequent failed requests
        const currentToken = authService.getToken();
        if (currentToken === token) {
          // Token hasn't changed, so it's still invalid - clear it
          authService.logout();
          setUser(null);
          setOrganization(null);
        }
      } else {
        // Network error, timeout, or other issue - keep existing auth data
        // User stays logged in with cached data from localStorage
        console.log('Auth refresh failed but keeping cached auth data:', error?.message || 'Unknown error');
      }
    } finally {
      if (setLoadingOnComplete) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    // Initialize auth state from localStorage immediately
    const initializeAuth = () => {
      const authData = authService.getAuthData();
      const token = authService.getToken();
      
      if (authData && token) {
        // Set state from localStorage immediately so user appears authenticated
        setUser(authData.user);
        setOrganization(authData.organization);
        // Set loading to false immediately so UI doesn't block
        setIsLoading(false);
        // Verify token in background (don't block UI)
        // Use a small delay to ensure localStorage is fully available
        setTimeout(() => {
          refreshAuth(false).catch(() => {
            // Error already handled in refreshAuth, just catch to prevent unhandled promise
          });
        }, 100);
      } else {
        // No token, set loading to false
        setIsLoading(false);
        setUser(null);
        setOrganization(null);
      }
    };

    initializeAuth();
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

