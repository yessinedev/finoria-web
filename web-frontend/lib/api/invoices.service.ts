import { apiClient } from './api-client';

export interface InvoiceItem {
  id?: number;
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  discount?: number;
  totalPrice: number;
  fodecApplicable?: boolean;
}

export interface Invoice {
  id?: number;
  number?: string;
  saleId?: number;
  quoteId?: number;
  clientId: number;
  amount: number;
  taxAmount?: number;
  fodecAmount?: number;
  totalAmount: number;
  status?: string;
  issueDate?: string;
  dueDate?: string;
  createdAt?: string;
  items: InvoiceItem[];
  // Joined fields
  clientName?: string;
  clientCompany?: string;
  clientEmail?: string;
  clientPhone?: string;
  clientAddress?: string;
  clientTaxId?: string;
  notes?: string;
  paymentTerms?: string;
}

export const invoicesService = {
  async getAll(): Promise<Invoice[]> {
    return apiClient.get<Invoice[]>('/invoices');
  },

  async getById(id: number): Promise<Invoice> {
    return apiClient.get<Invoice>(`/invoices/${id}`);
  },

  async getItems(invoiceId: number): Promise<InvoiceItem[]> {
    return apiClient.get<InvoiceItem[]>(`/invoices/${invoiceId}/items`);
  },

  async create(data: Partial<Invoice>): Promise<Invoice> {
    return apiClient.post<Invoice>('/invoices', data);
  },

  async generateFromSale(saleId: number): Promise<Invoice> {
    return apiClient.post<Invoice>(`/invoices/from-sale/${saleId}`);
  },

  async generateFromQuote(quoteId: number): Promise<Invoice> {
    return apiClient.post<Invoice>(`/invoices/from-quote/${quoteId}`);
  },

  async updateStatus(id: number, status: string): Promise<Invoice> {
    return apiClient.patch<Invoice>(`/invoices/${id}/status`, { status });
  },
};

