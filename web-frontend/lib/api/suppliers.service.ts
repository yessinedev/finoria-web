import { apiClient } from './api-client';

export interface Supplier {
  id: number;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  company?: string;
  taxId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export const suppliersService = {
  async getAll(): Promise<Supplier[]> {
    return apiClient.get<Supplier[]>('/suppliers');
  },

  async getById(id: number): Promise<Supplier> {
    return apiClient.get<Supplier>(`/suppliers/${id}`);
  },

  async create(data: Partial<Supplier>): Promise<Supplier> {
    return apiClient.post<Supplier>('/suppliers', data);
  },

  async update(id: number, data: Partial<Supplier>): Promise<Supplier> {
    return apiClient.put<Supplier>(`/suppliers/${id}`, data);
  },

  async canDelete(id: number): Promise<boolean> {
    const result = await apiClient.get<{ canDelete: boolean }>(`/suppliers/${id}/can-delete`);
    return result.canDelete;
  },

  async delete(id: number): Promise<void> {
    await apiClient.delete(`/suppliers/${id}`);
  },
};

