import { apiClient } from './api-client';

export interface SupplierInvoiceItem {
  id?: number;
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  discount?: number;
  totalPrice: number;
}

export interface SupplierInvoice {
  id?: number;
  invoiceNumber?: string;
  supplierId: number;
  orderId?: number;
  amount: number;
  taxAmount?: number;
  totalAmount: number;
  rasEnabled?: boolean;
  rasRate?: number;
  rasAmount?: number;
  netAmountAfterRas?: number;
  status?: string;
  issueDate?: string;
  dueDate?: string;
  paymentDate?: string;
  createdAt?: string;
  updatedAt?: string;
  items: SupplierInvoiceItem[];
  // Joined fields
  supplierName?: string;
  supplierCompany?: string;
  supplierEmail?: string;
  supplierPhone?: string;
  supplierAddress?: string;
  supplierTaxId?: string;
}

export const supplierInvoicesService = {
  async getAll(): Promise<SupplierInvoice[]> {
    return apiClient.get<SupplierInvoice[]>('/supplier-invoices');
  },

  async getById(id: number): Promise<SupplierInvoice> {
    return apiClient.get<SupplierInvoice>(`/supplier-invoices/${id}`);
  },

  async getItems(invoiceId: number): Promise<SupplierInvoiceItem[]> {
    return apiClient.get<SupplierInvoiceItem[]>(`/supplier-invoices/${invoiceId}/items`);
  },

  async create(data: Partial<SupplierInvoice>): Promise<SupplierInvoice> {
    return apiClient.post<SupplierInvoice>('/supplier-invoices', data);
  },

  async generateFromOrder(orderId: number): Promise<SupplierInvoice> {
    return apiClient.post<SupplierInvoice>(`/supplier-invoices/from-order/${orderId}`);
  },

  async update(id: number, data: Partial<SupplierInvoice>): Promise<SupplierInvoice> {
    return apiClient.put<SupplierInvoice>(`/supplier-invoices/${id}`, data);
  },

  async updateStatus(id: number, status: string): Promise<SupplierInvoice> {
    return apiClient.patch<SupplierInvoice>(`/supplier-invoices/${id}/status`, { status });
  },

  async canDelete(id: number): Promise<boolean> {
    const result = await apiClient.get<{ canDelete: boolean }>(`/supplier-invoices/${id}/can-delete`);
    return result.canDelete;
  },

  async delete(id: number): Promise<void> {
    await apiClient.delete(`/supplier-invoices/${id}`);
  },
};

