import { apiClient } from './api-client';

export interface SupplierOrderItem {
  id?: number;
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  discount?: number;
  totalPrice: number;
}

export interface SupplierOrder {
  id?: number;
  orderNumber?: string;
  supplierId: number;
  totalAmount: number;
  taxAmount?: number;
  status?: string;
  orderDate?: string;
  deliveryDate?: string;
  createdAt?: string;
  updatedAt?: string;
  items: SupplierOrderItem[];
  // Joined fields
  supplierName?: string;
  supplierCompany?: string;
  supplierEmail?: string;
  supplierPhone?: string;
  supplierAddress?: string;
}

export const supplierOrdersService = {
  async getAll(): Promise<SupplierOrder[]> {
    return apiClient.get<SupplierOrder[]>('/supplier-orders');
  },

  async getById(id: number): Promise<SupplierOrder> {
    return apiClient.get<SupplierOrder>(`/supplier-orders/${id}`);
  },

  async getItems(orderId: number): Promise<SupplierOrderItem[]> {
    return apiClient.get<SupplierOrderItem[]>(`/supplier-orders/${orderId}/items`);
  },

  async create(data: Partial<SupplierOrder>): Promise<SupplierOrder> {
    return apiClient.post<SupplierOrder>('/supplier-orders', data);
  },

  async update(id: number, data: Partial<SupplierOrder>): Promise<SupplierOrder> {
    return apiClient.put<SupplierOrder>(`/supplier-orders/${id}`, data);
  },

  async canDelete(id: number): Promise<boolean> {
    const result = await apiClient.get<{ canDelete: boolean }>(`/supplier-orders/${id}/can-delete`);
    return result.canDelete;
  },

  async delete(id: number): Promise<void> {
    await apiClient.delete(`/supplier-orders/${id}`);
  },
};

