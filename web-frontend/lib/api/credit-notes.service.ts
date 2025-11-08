import { apiClient } from './api-client';

export interface CreditNoteItem {
  id?: number;
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  discount?: number;
  totalPrice: number;
}

export interface CreditNote {
  id?: number;
  number?: string;
  originalInvoiceId: number;
  clientId: number;
  amount: number;
  taxAmount?: number;
  totalAmount: number;
  reason?: string;
  status?: string;
  issueDate?: string;
  dueDate?: string;
  createdAt?: string;
  updatedAt?: string;
  items: CreditNoteItem[];
  // Joined fields
  clientName?: string;
  clientCompany?: string;
  clientAddress?: string;
  clientTaxId?: string;
  originalInvoiceNumber?: string;
}

export const creditNotesService = {
  async getAll(): Promise<CreditNote[]> {
    return apiClient.get<CreditNote[]>('/credit-notes');
  },

  async getById(id: number): Promise<CreditNote> {
    return apiClient.get<CreditNote>(`/credit-notes/${id}`);
  },

  async getItems(creditNoteId: number): Promise<CreditNoteItem[]> {
    return apiClient.get<CreditNoteItem[]>(`/credit-notes/${creditNoteId}/items`);
  },

  async create(data: Partial<CreditNote>): Promise<CreditNote> {
    return apiClient.post<CreditNote>('/credit-notes', data);
  },

  async generateFromInvoice(invoiceId: number, reason?: string): Promise<CreditNote> {
    return apiClient.post<CreditNote>(`/credit-notes/from-invoice/${invoiceId}`, { reason });
  },

  async updateStatus(id: number, status: string): Promise<CreditNote> {
    return apiClient.patch<CreditNote>(`/credit-notes/${id}/status`, { status });
  },
};

