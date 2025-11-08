import { apiClient } from './api-client';

export interface DeliveryReceiptItem {
  id?: number;
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
}

export interface DeliveryReceipt {
  id?: number;
  saleId: number;
  deliveryNumber?: string;
  driverName?: string;
  vehicleRegistration?: string;
  deliveryDate?: string;
  createdAt?: string;
  items: DeliveryReceiptItem[];
  // Joined fields
  clientId?: number;
  clientName?: string;
  clientCompany?: string;
  clientEmail?: string;
  clientPhone?: string;
  clientAddress?: string;
  clientTaxId?: string;
  saleTotalAmount?: number;
}

export const deliveryReceiptsService = {
  async getAll(): Promise<DeliveryReceipt[]> {
    return apiClient.get<DeliveryReceipt[]>('/delivery-receipts');
  },

  async getById(id: number): Promise<DeliveryReceipt> {
    return apiClient.get<DeliveryReceipt>(`/delivery-receipts/${id}`);
  },

  async getBySale(saleId: number): Promise<{ receipt: DeliveryReceipt; sale: any } | null> {
    return apiClient.get<{ receipt: DeliveryReceipt; sale: any }>(`/delivery-receipts/sale/${saleId}`);
  },

  async getItems(receiptId: number): Promise<DeliveryReceiptItem[]> {
    return apiClient.get<DeliveryReceiptItem[]>(`/delivery-receipts/${receiptId}/items`);
  },

  async create(data: Partial<DeliveryReceipt>): Promise<DeliveryReceipt> {
    return apiClient.post<DeliveryReceipt>('/delivery-receipts', data);
  },

  async update(id: number, data: Partial<DeliveryReceipt>): Promise<DeliveryReceipt> {
    return apiClient.put<DeliveryReceipt>(`/delivery-receipts/${id}`, data);
  },

  async delete(id: number): Promise<void> {
    await apiClient.delete(`/delivery-receipts/${id}`);
  },
};

