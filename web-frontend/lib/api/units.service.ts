import { apiClient } from './api-client';

export interface Unit {
  id: number;
  name: string;
  symbol?: string;
  description?: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export const unitsService = {
  async getAll(): Promise<Unit[]> {
    return apiClient.get<Unit[]>('/units');
  },

  async getById(id: number): Promise<Unit> {
    return apiClient.get<Unit>(`/units/${id}`);
  },

  async create(data: Partial<Unit>): Promise<Unit> {
    return apiClient.post<Unit>('/units', data);
  },

  async update(id: number, data: Partial<Unit>): Promise<Unit> {
    return apiClient.put<Unit>(`/units/${id}`, data);
  },

  async canDelete(id: number): Promise<boolean> {
    const result = await apiClient.get<{ canDelete: boolean }>(`/units/${id}/can-delete`);
    return result.canDelete;
  },

  async delete(id: number): Promise<void> {
    await apiClient.delete(`/units/${id}`);
  },
};

