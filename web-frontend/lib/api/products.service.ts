import { apiClient } from './api-client';

export interface Product {
  id: number;
  name: string;
  description?: string;
  category: string;
  stock: number;
  isActive: boolean;
  reference?: string;
  tvaId?: number;
  tvaRate?: number;
  unitId?: number;
  unitName?: string;
  unitSymbol?: string;
  sellingPriceHT?: number;
  sellingPriceTTC?: number;
  purchasePriceHT?: number;
  fodecApplicable?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export const productsService = {
  async getAll(): Promise<Product[]> {
    return apiClient.get<Product[]>('/products');
  },

  async getById(id: number): Promise<Product> {
    return apiClient.get<Product>(`/products/${id}`);
  },

  async create(data: Partial<Product>): Promise<Product> {
    return apiClient.post<Product>('/products', data);
  },

  async update(id: number, data: Partial<Product>): Promise<Product> {
    return apiClient.put<Product>(`/products/${id}`, data);
  },

  async getStock(id: number): Promise<number> {
    const result = await apiClient.get<{ stock: number }>(`/products/${id}/stock`);
    return result.stock;
  },

  async checkStock(id: number, quantity: number): Promise<{ available: boolean; stock: number }> {
    return apiClient.post<{ available: boolean; stock: number }>(`/products/${id}/check-stock`, { quantity });
  },

  async updateStock(id: number, stock: number): Promise<Product> {
    return apiClient.put<Product>(`/products/${id}/stock`, { stock });
  },

  async canDelete(id: number): Promise<boolean> {
    const result = await apiClient.get<{ canDelete: boolean }>(`/products/${id}/can-delete`);
    return result.canDelete;
  },

  async delete(id: number): Promise<void> {
    await apiClient.delete(`/products/${id}`);
  },
};

