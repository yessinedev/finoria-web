import { apiClient } from './api-client';

export interface Settings {
  id: number;
  name?: string;
  address?: string;
  city?: string;
  country?: string;
  phone?: string;
  email?: string;
  website?: string;
  taxId?: string;
  taxStatus?: string;
  tvaNumber?: number;
  logo?: string;
  timbreFiscal?: number;
  fodecRate?: number;
  rasRate?: number;
}

export const settingsService = {
  async get(): Promise<Settings> {
    return apiClient.get<Settings>('/settings');
  },

  async create(data: Partial<Settings>): Promise<Settings> {
    return apiClient.post<Settings>('/settings', data);
  },

  async update(id: number, data: Partial<Settings>): Promise<Settings> {
    return apiClient.put<Settings>(`/settings/${id}`, data);
  },
};

