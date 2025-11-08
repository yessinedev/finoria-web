import { apiClient } from './api-client';

export interface Category {
  id: number;
  name: string;
  description?: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export const categoriesService = {
  async getAll(): Promise<Category[]> {
    return apiClient.get<Category[]>('/categories');
  },

  async getById(id: number): Promise<Category> {
    return apiClient.get<Category>(`/categories/${id}`);
  },

  async create(data: Partial<Category>): Promise<Category> {
    return apiClient.post<Category>('/categories', data);
  },

  async update(id: number, data: Partial<Category>): Promise<Category> {
    return apiClient.put<Category>(`/categories/${id}`, data);
  },

  async canDelete(id: number): Promise<boolean> {
    const result = await apiClient.get<{ canDelete: boolean }>(`/categories/${id}/can-delete`);
    return result.canDelete;
  },

  async delete(id: number): Promise<void> {
    await apiClient.delete(`/categories/${id}`);
  },
};

