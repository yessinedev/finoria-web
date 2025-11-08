import { apiClient } from './api-client';

export interface TVA {
  id: number;
  rate: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export const tvaService = {
  async getAll(): Promise<TVA[]> {
    return apiClient.get<TVA[]>('/tva');
  },

  async getById(id: number): Promise<TVA> {
    return apiClient.get<TVA>(`/tva/${id}`);
  },

  async create(data: Partial<TVA>): Promise<TVA> {
    return apiClient.post<TVA>('/tva', data);
  },

  async update(id: number, data: Partial<TVA>): Promise<TVA> {
    return apiClient.put<TVA>(`/tva/${id}`, data);
  },

  async canDelete(id: number): Promise<boolean> {
    const result = await apiClient.get<{ canDelete: boolean }>(`/tva/${id}/can-delete`);
    return result.canDelete;
  },

  async delete(id: number): Promise<void> {
    await apiClient.delete(`/tva/${id}`);
  },
};

