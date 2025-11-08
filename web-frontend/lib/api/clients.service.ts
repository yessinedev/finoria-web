import { apiClient } from './api-client';

export interface Client {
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

export const clientsService = {
  async getAll(): Promise<Client[]> {
    return apiClient.get<Client[]>('/clients');
  },

  async getById(id: number): Promise<Client> {
    return apiClient.get<Client>(`/clients/${id}`);
  },

  async create(data: Partial<Client>): Promise<Client> {
    return apiClient.post<Client>('/clients', data);
  },

  async update(id: number, data: Partial<Client>): Promise<Client> {
    return apiClient.put<Client>(`/clients/${id}`, data);
  },

  async canDelete(id: number): Promise<boolean> {
    const result = await apiClient.get<{ canDelete: boolean }>(`/clients/${id}/can-delete`);
    return result.canDelete;
  },

  async delete(id: number): Promise<void> {
    await apiClient.delete(`/clients/${id}`);
  },
};

