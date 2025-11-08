import { apiClient } from './api-client';

export interface SaleItem {
  id?: number;
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  discount?: number;
  totalPrice: number;
  fodecApplicable?: boolean;
}

export interface Sale {
  id?: number;
  clientId: number;
  totalAmount: number;
  taxAmount?: number;
  discountAmount?: number;
  fodecAmount?: number;
  saleDate?: string;
  createdAt?: string;
  items: SaleItem[];
  // Joined fields
  clientName?: string;
  clientCompany?: string;
  clientEmail?: string;
  clientPhone?: string;
  clientAddress?: string;
  clientTaxId?: string;
}

export const salesService = {
  async getAll(): Promise<Sale[]> {
    return apiClient.get<Sale[]>('/sales');
  },

  async getAllWithItems(): Promise<Sale[]> {
    return apiClient.get<Sale[]>('/sales/with-items');
  },

  async getById(id: number): Promise<Sale> {
    return apiClient.get<Sale>(`/sales/${id}`);
  },

  async getItems(saleId: number): Promise<SaleItem[]> {
    return apiClient.get<SaleItem[]>(`/sales/${saleId}/items`);
  },

  async create(data: Partial<Sale>): Promise<Sale> {
    return apiClient.post<Sale>('/sales', data);
  },

  async delete(id: number): Promise<void> {
    await apiClient.delete(`/sales/${id}`);
  },
};

