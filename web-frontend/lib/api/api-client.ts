import axios, { AxiosInstance, AxiosError } from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

class ApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor to add auth token
    this.client.interceptors.request.use(
      (config) => {
        if (typeof window !== 'undefined') {
          try {
            const token = localStorage.getItem('authToken');
            if (token) {
              config.headers.Authorization = `Bearer ${token}`;
            } else {
              // Log warning if token is missing for protected routes
              const url = config.url || '';
              if (url && !url.includes('/auth/')) {
                console.warn('No auth token found in localStorage for request:', url);
              }
            }
          } catch (error) {
            console.error('Error reading token from localStorage:', error);
          }
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor to handle errors
    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        // Handle both 401 (Unauthorized) and 403 (Forbidden) as authentication errors
        // 403 is returned by the backend for invalid/expired tokens
        // Note: We don't clear localStorage here - let the auth context handle it
        // This prevents race conditions during initial auth check
        if (error.response?.status === 401 || error.response?.status === 403) {
          // Just reject the error - the auth context will handle clearing and redirecting
          // This allows the auth context to manage the auth state properly
        }
        return Promise.reject(error);
      }
    );
  }

  get instance() {
    return this.client;
  }

  async get<T>(url: string, config?: any): Promise<T> {
    const response = await this.client.get<T>(url, config);
    return response.data;
  }

  async post<T>(url: string, data?: any, config?: any): Promise<T> {
    const response = await this.client.post<T>(url, data, config);
    return response.data;
  }

  async put<T>(url: string, data?: any, config?: any): Promise<T> {
    const response = await this.client.put<T>(url, data, config);
    return response.data;
  }

  async patch<T>(url: string, data?: any, config?: any): Promise<T> {
    const response = await this.client.patch<T>(url, data, config);
    return response.data;
  }

  async delete<T>(url: string, config?: any): Promise<T> {
    const response = await this.client.delete<T>(url, config);
    return response.data;
  }
}

export const apiClient = new ApiClient();

