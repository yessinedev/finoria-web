import { apiClient } from './api-client';

export interface StockMovement {
  id: number;
  productId: number;
  productName: string;
  quantity: number;
  movementType: 'IN' | 'OUT';
  sourceType?: string;
  sourceId?: number;
  reference?: string;
  reason?: string;
  createdAt?: string;
}

export const stockMovementsService = {
  async getAll(): Promise<StockMovement[]> {
    return apiClient.get<StockMovement[]>('/stock-movements');
  },

  async getByProduct(productId: number): Promise<StockMovement[]> {
    return apiClient.get<StockMovement[]>(`/stock-movements/product/${productId}`);
  },

  async create(data: Partial<StockMovement>): Promise<StockMovement> {
    return apiClient.post<StockMovement>('/stock-movements', data);
  },
};

