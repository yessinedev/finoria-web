import { apiClient } from './api-client';

export interface ClientPayment {
  id?: number;
  clientId: number;
  invoiceId: number;
  amount: number;
  paymentDate: string;
  paymentMethod: string;
  reference?: string;
  notes?: string;
  createdAt?: string;
  // Joined fields
  clientName?: string;
  clientCompany?: string;
  invoiceNumber?: string;
}

export interface SupplierPayment {
  id?: number;
  supplierId: number;
  invoiceId: number;
  amount: number;
  rasAmount?: number;
  netAmountAfterRas?: number;
  paymentDate: string;
  paymentMethod: string;
  reference?: string;
  notes?: string;
  createdAt?: string;
  // Joined fields
  supplierName?: string;
  supplierCompany?: string;
  invoiceNumber?: string;
}

export interface PaymentsListResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const clientPaymentsService = {
  async getAll(options?: { page?: number; limit?: number }): Promise<PaymentsListResponse<ClientPayment>> {
    const params = new URLSearchParams();
    if (options?.page) params.append('page', options.page.toString());
    if (options?.limit) params.append('limit', options.limit.toString());
    const query = params.toString();
    return apiClient.get<PaymentsListResponse<ClientPayment>>(
      `/payments/clients${query ? `?${query}` : ''}`
    );
  },

  async getById(id: number): Promise<ClientPayment> {
    return apiClient.get<ClientPayment>(`/payments/clients/${id}`);
  },

  async getByInvoice(invoiceId: number): Promise<ClientPayment[]> {
    return apiClient.get<ClientPayment[]>(`/payments/clients/invoice/${invoiceId}`);
  },

  async create(data: Partial<ClientPayment>): Promise<ClientPayment> {
    return apiClient.post<ClientPayment>('/payments/clients', data);
  },

  async update(id: number, data: Partial<ClientPayment>): Promise<ClientPayment> {
    return apiClient.put<ClientPayment>(`/payments/clients/${id}`, data);
  },

  async delete(id: number): Promise<void> {
    await apiClient.delete(`/payments/clients/${id}`);
  },
};

export const supplierPaymentsService = {
  async getAll(options?: { page?: number; limit?: number }): Promise<PaymentsListResponse<SupplierPayment>> {
    const params = new URLSearchParams();
    if (options?.page) params.append('page', options.page.toString());
    if (options?.limit) params.append('limit', options.limit.toString());
    const query = params.toString();
    return apiClient.get<PaymentsListResponse<SupplierPayment>>(
      `/payments/suppliers${query ? `?${query}` : ''}`
    );
  },

  async getById(id: number): Promise<SupplierPayment> {
    return apiClient.get<SupplierPayment>(`/payments/suppliers/${id}`);
  },

  async getByInvoice(invoiceId: number): Promise<SupplierPayment[]> {
    return apiClient.get<SupplierPayment[]>(`/payments/suppliers/invoice/${invoiceId}`);
  },

  async create(data: Partial<SupplierPayment>): Promise<SupplierPayment> {
    return apiClient.post<SupplierPayment>('/payments/suppliers', data);
  },

  async update(id: number, data: Partial<SupplierPayment>): Promise<SupplierPayment> {
    return apiClient.put<SupplierPayment>(`/payments/suppliers/${id}`, data);
  },

  async delete(id: number): Promise<void> {
    await apiClient.delete(`/payments/suppliers/${id}`);
  },
};

