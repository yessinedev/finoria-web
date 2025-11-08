import { apiClient } from './api-client';

export interface ReceptionNoteItem {
  id?: number;
  productId: number;
  productName: string;
  orderedQuantity: number;
  receivedQuantity: number;
  unitPrice: number;
}

export interface ReceptionNote {
  id?: number;
  supplierOrderId: number;
  receptionNumber?: string;
  driverName?: string;
  vehicleRegistration?: string;
  receptionDate?: string;
  notes?: string;
  createdAt?: string;
  items: ReceptionNoteItem[];
  // Joined fields
  supplierOrderNumber?: string;
  supplierId?: number;
  supplierName?: string;
  supplierCompany?: string;
  supplierEmail?: string;
  supplierPhone?: string;
  supplierAddress?: string;
}

export const receptionNotesService = {
  async getAll(): Promise<ReceptionNote[]> {
    return apiClient.get<ReceptionNote[]>('/reception-notes');
  },

  async getById(id: number): Promise<ReceptionNote> {
    return apiClient.get<ReceptionNote>(`/reception-notes/${id}`);
  },

  async getByOrder(orderId: number): Promise<ReceptionNote[]> {
    return apiClient.get<ReceptionNote[]>(`/reception-notes/order/${orderId}`);
  },

  async getItems(receptionNoteId: number): Promise<ReceptionNoteItem[]> {
    return apiClient.get<ReceptionNoteItem[]>(`/reception-notes/${receptionNoteId}/items`);
  },

  async create(data: Partial<ReceptionNote>): Promise<ReceptionNote> {
    return apiClient.post<ReceptionNote>('/reception-notes', data);
  },

  async update(id: number, data: Partial<ReceptionNote>): Promise<ReceptionNote> {
    return apiClient.put<ReceptionNote>(`/reception-notes/${id}`, data);
  },

  async canDelete(id: number): Promise<boolean> {
    const result = await apiClient.get<{ canDelete: boolean }>(`/reception-notes/${id}/can-delete`);
    return result.canDelete;
  },

  async delete(id: number): Promise<void> {
    await apiClient.delete(`/reception-notes/${id}`);
  },
};

