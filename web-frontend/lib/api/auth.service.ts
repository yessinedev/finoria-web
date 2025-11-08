import { apiClient } from './api-client';

export interface SignupData {
  organizationName: string;
  organizationSlug: string;
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
}

export interface LoginData {
  email: string;
  password: string;
  organizationSlug?: string;
}

export interface AuthResponse {
  token: string;
  user: {
    id: number;
    email: string;
    firstName?: string;
    lastName?: string;
    role: string;
    roles?: Array<{ id: number; name: string; description?: string }>;
    permissions?: string[];
  };
  organization: {
    id: number;
    name: string;
    slug: string;
  };
}

export const authService = {
  async signup(data: SignupData): Promise<AuthResponse> {
    return apiClient.post<AuthResponse>('/auth/signup', data);
  },

  async login(data: LoginData): Promise<AuthResponse> {
    return apiClient.post<AuthResponse>('/auth/login', data);
  },

  async getMe(): Promise<AuthResponse> {
    return apiClient.get<AuthResponse>('/auth/me');
  },

  logout() {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
      localStorage.removeItem('organization');
    }
  },

  getToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('authToken');
    }
    return null;
  },

  setAuthData(data: AuthResponse) {
    if (typeof window !== 'undefined') {
      localStorage.setItem('authToken', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      localStorage.setItem('organization', JSON.stringify(data.organization));
    }
  },

  getAuthData(): { user: any; organization: any } | null {
    if (typeof window !== 'undefined') {
      const user = localStorage.getItem('user');
      const organization = localStorage.getItem('organization');
      if (user && organization) {
        return {
          user: JSON.parse(user),
          organization: JSON.parse(organization),
        };
      }
    }
    return null;
  },
};

