import { apiClient } from './api-client';

export interface User {
  id: number;
  organization_id: number;
  email: string;
  first_name?: string;
  last_name?: string;
  role?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  assigned_role?: {
    id: number;
    name: string;
    description?: string;
  };
}

export interface CreateUserData {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  roleId?: number;
  isActive?: boolean;
}

export interface UpdateUserData {
  email?: string;
  firstName?: string;
  lastName?: string;
  isActive?: boolean;
}

export const usersService = {
  async getAllUsers(): Promise<User[]> {
    return apiClient.get<User[]>('/users');
  },

  async getUserById(id: number): Promise<User> {
    return apiClient.get<User>(`/users/${id}`);
  },

  async createUser(data: CreateUserData): Promise<User> {
    return apiClient.post<User>('/users', data);
  },

  async updateUser(id: number, data: UpdateUserData): Promise<User> {
    return apiClient.put<User>(`/users/${id}`, data);
  },

  async deleteUser(id: number): Promise<void> {
    return apiClient.delete(`/users/${id}`);
  },

  async setUserRole(userId: number, roleId: number): Promise<User> {
    return apiClient.put<User>(`/users/${userId}/role`, { roleId });
  },

  async resetPassword(userId: number, password: string): Promise<void> {
    return apiClient.post(`/users/${userId}/reset-password`, { password });
  },
};

