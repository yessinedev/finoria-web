import { apiClient } from './api-client';

export interface PurchaseOrderItem {
  id?: number;
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  discount?: number;
  totalPrice: number;
}

export interface PurchaseOrder {
  id?: number;
  number?: string;
  saleId?: number;
  clientId: number;
  amount: number;
  taxAmount?: number;
  totalAmount: number;
  deliveryDate?: string;
  orderDate?: string;
  createdAt?: string;
  items: PurchaseOrderItem[];
  // Joined fields
  clientName?: string;
  clientCompany?: string;
  clientAddress?: string;
  clientTaxId?: string;
  saleNumber?: number;
}

export const purchaseOrdersService = {
  async getAll(): Promise<PurchaseOrder[]> {
    return apiClient.get<PurchaseOrder[]>('/purchase-orders');
  },

  async getById(id: number): Promise<PurchaseOrder> {
    return apiClient.get<PurchaseOrder>(`/purchase-orders/${id}`);
  },

  async getItems(purchaseOrderId: number): Promise<PurchaseOrderItem[]> {
    return apiClient.get<PurchaseOrderItem[]>(`/purchase-orders/${purchaseOrderId}/items`);
  },

  async create(data: Partial<PurchaseOrder>): Promise<PurchaseOrder> {
    return apiClient.post<PurchaseOrder>('/purchase-orders', data);
  },

  async generateFromSale(saleId: number, deliveryDate?: string): Promise<PurchaseOrder> {
    return apiClient.post<PurchaseOrder>(`/purchase-orders/from-sale/${saleId}`, {
      deliveryDate,
    });
  },
};

