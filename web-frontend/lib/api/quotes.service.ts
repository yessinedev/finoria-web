import { apiClient } from './api-client';

export interface QuoteItem {
  id?: number;
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  discount?: number;
  totalPrice: number;
}

export interface Quote {
  id?: number;
  number?: string;
  clientId: number;
  amount: number;
  taxAmount?: number;
  totalAmount: number;
  status?: string;
  issueDate?: string;
  dueDate?: string;
  createdAt?: string;
  updatedAt?: string;
  items: QuoteItem[];
  // Joined fields
  clientName?: string;
  clientCompany?: string;
  clientAddress?: string;
  clientEmail?: string;
  clientPhone?: string;
  clientTaxId?: string;
}

export const quotesService = {
  async getAll(): Promise<Quote[]> {
    return apiClient.get<Quote[]>('/quotes');
  },

  async getById(id: number): Promise<Quote> {
    return apiClient.get<Quote>(`/quotes/${id}`);
  },

  async getItems(quoteId: number): Promise<QuoteItem[]> {
    return apiClient.get<QuoteItem[]>(`/quotes/${quoteId}/items`);
  },

  async create(data: Partial<Quote>): Promise<Quote> {
    return apiClient.post<Quote>('/quotes', data);
  },

  async update(id: number, data: Partial<Quote>): Promise<Quote> {
    return apiClient.put<Quote>(`/quotes/${id}`, data);
  },

  async updateStatus(id: number, status: string): Promise<Quote> {
    return apiClient.patch<Quote>(`/quotes/${id}/status`, { status });
  },

  async canDelete(id: number): Promise<boolean> {
    const result = await apiClient.get<{ canDelete: boolean }>(`/quotes/${id}/can-delete`);
    return result.canDelete;
  },

  async delete(id: number): Promise<void> {
    await apiClient.delete(`/quotes/${id}`);
  },
};

