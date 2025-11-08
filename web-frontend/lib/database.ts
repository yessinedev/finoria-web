// Database service wrapper for API calls
// Web-based database service using HTTP API calls

import { clientsService } from './api/clients.service';
import { productsService } from './api/products.service';
import { categoriesService } from './api/categories.service';
import { unitsService } from './api/units.service';
import { tvaService } from './api/tva.service';
import { settingsService } from './api/settings.service';
import { suppliersService } from './api/suppliers.service';
import { stockMovementsService } from './api/stock-movements.service';
import { dashboardService } from './api/dashboard.service';
import { salesService } from './api/sales.service';
import { purchaseOrdersService } from './api/purchase-orders.service';
import { quotesService } from './api/quotes.service';
import { invoicesService } from './api/invoices.service';
import { creditNotesService } from './api/credit-notes.service';
import { supplierOrdersService } from './api/supplier-orders.service';
import { supplierInvoicesService } from './api/supplier-invoices.service';
import { receptionNotesService } from './api/reception-notes.service';
import { deliveryReceiptsService } from './api/delivery-receipts.service';
import { clientPaymentsService, supplierPaymentsService } from './api/payments.service';
import { rolesService } from './api/roles.service';

// Re-export types for compatibility
export type { Client } from './api/clients.service';
export type { Product } from './api/products.service';
export type { Category } from './api/categories.service';
export type { Unit } from './api/units.service';
export type { TVA } from './api/tva.service';
export type { Supplier } from './api/suppliers.service';
export type { StockMovement } from './api/stock-movements.service';
export type { SupplierOrder } from './api/supplier-orders.service';
export type { SupplierInvoice } from './api/supplier-invoices.service';
export type { ReceptionNote } from './api/reception-notes.service';
export type { DeliveryReceipt } from './api/delivery-receipts.service';

class DatabaseService {
  // --- Clients API ---
  clients = {
    getAll: async () => {
      try {
        const data = await clientsService.getAll();
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting clients:', error);
        return { success: false, error: error.message || 'Failed to fetch clients' };
      }
    },
    create: async (client: any) => {
      try {
        const data = await clientsService.create(client);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error creating client:', error);
        return { success: false, error: error.message || 'Failed to create client' };
      }
    },
    update: async (id: number, client: any) => {
      try {
        const data = await clientsService.update(id, client);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error updating client:', error);
        return { success: false, error: error.message || 'Failed to update client' };
      }
    },
    canDelete: async (id: number) => {
      try {
        const canDelete = await clientsService.canDelete(id);
        return { success: true, data: canDelete };
      } catch (error: any) {
        console.error('Error checking if client can be deleted:', error);
        return { success: false, error: error.message || 'Failed to check deletion' };
      }
    },
    delete: async (id: number) => {
      try {
        await clientsService.delete(id);
        return { success: true, data: true };
      } catch (error: any) {
        console.error('Error deleting client:', error);
        return { success: false, error: error.message || 'Failed to delete client' };
      }
    },
  };

  // --- Categories API ---
  categories = {
    getAll: async () => {
      try {
        const data = await categoriesService.getAll();
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting categories:', error);
        return { success: false, error: error.message || 'Failed to fetch categories' };
      }
    },
    create: async (category: any) => {
      try {
        const data = await categoriesService.create(category);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error creating category:', error);
        return { success: false, error: error.message || 'Failed to create category' };
      }
    },
    update: async (id: number, category: any) => {
      try {
        const data = await categoriesService.update(id, category);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error updating category:', error);
        return { success: false, error: error.message || 'Failed to update category' };
      }
    },
    canDelete: async (id: number) => {
      try {
        const canDelete = await categoriesService.canDelete(id);
        return { success: true, data: canDelete };
      } catch (error: any) {
        console.error('Error checking if category can be deleted:', error);
        return { success: false, error: error.message || 'Failed to check deletion' };
      }
    },
    delete: async (id: number) => {
      try {
        await categoriesService.delete(id);
        return { success: true, data: true };
      } catch (error: any) {
        console.error('Error deleting category:', error);
        return { success: false, error: error.message || 'Failed to delete category' };
      }
    },
  };

  // --- Products API ---
  products = {
    getAll: async () => {
      try {
        const data = await productsService.getAll();
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting products:', error);
        return { success: false, error: error.message || 'Failed to fetch products' };
      }
    },
    getOne: async (id: number) => {
      try {
        const data = await productsService.getById(id);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting product:', error);
        return { success: false, error: error.message || 'Failed to fetch product' };
      }
    },
    create: async (product: any) => {
      try {
        const data = await productsService.create(product);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error creating product:', error);
        return { success: false, error: error.message || 'Failed to create product' };
      }
    },
    update: async (id: number, product: any) => {
      try {
        const data = await productsService.update(id, product);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error updating product:', error);
        return { success: false, error: error.message || 'Failed to update product' };
      }
    },
    getStock: async (id: number) => {
      try {
        const stock = await productsService.getStock(id);
        return { success: true, data: stock };
      } catch (error: any) {
        console.error('Error getting product stock:', error);
        return { success: false, error: error.message || 'Failed to fetch stock' };
      }
    },
    checkStock: async (id: number, requestedQuantity: number) => {
      try {
        const data = await productsService.checkStock(id, requestedQuantity);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error checking product stock:', error);
        return { success: false, error: error.message || 'Failed to check stock' };
      }
    },
    updateStock: async (id: number, quantity: number) => {
      try {
        const data = await productsService.updateStock(id, quantity);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error updating product stock:', error);
        return { success: false, error: error.message || 'Failed to update stock' };
      }
    },
    canDelete: async (id: number) => {
      try {
        const canDelete = await productsService.canDelete(id);
        return { success: true, data: canDelete };
      } catch (error: any) {
        console.error('Error checking if product can be deleted:', error);
        return { success: false, error: error.message || 'Failed to check deletion' };
      }
    },
    delete: async (id: number) => {
      try {
        await productsService.delete(id);
        return { success: true, data: true };
      } catch (error: any) {
        console.error('Error deleting product:', error);
        return { success: false, error: error.message || 'Failed to delete product' };
      }
    },
  };

  // Placeholder methods for other services that need to be implemented
  // These will return errors until the corresponding services are created
  // --- Suppliers API ---
  suppliers = {
    getAll: async () => {
      try {
        const data = await suppliersService.getAll();
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting suppliers:', error);
        return { success: false, error: error.message || 'Failed to fetch suppliers' };
      }
    },
    create: async (supplier: any) => {
      try {
        const data = await suppliersService.create(supplier);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error creating supplier:', error);
        return { success: false, error: error.message || 'Failed to create supplier' };
      }
    },
    update: async (id: number, supplier: any) => {
      try {
        const data = await suppliersService.update(id, supplier);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error updating supplier:', error);
        return { success: false, error: error.message || 'Failed to update supplier' };
      }
    },
    canDelete: async (id: number) => {
      try {
        const canDelete = await suppliersService.canDelete(id);
        return { success: true, data: canDelete };
      } catch (error: any) {
        console.error('Error checking if supplier can be deleted:', error);
        return { success: false, error: error.message || 'Failed to check deletion' };
      }
    },
    delete: async (id: number) => {
      try {
        await suppliersService.delete(id);
        return { success: true, data: true };
      } catch (error: any) {
        console.error('Error deleting supplier:', error);
        return { success: false, error: error.message || 'Failed to delete supplier' };
      }
    },
  };

  // --- Supplier Orders API ---
  supplierOrders = {
    getAll: async () => {
      try {
        const data = await supplierOrdersService.getAll();
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting supplier orders:', error);
        return { success: false, error: error.message || 'Failed to fetch supplier orders' };
      }
    },
    create: async (order: any) => {
      try {
        const data = await supplierOrdersService.create(order);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error creating supplier order:', error);
        return { success: false, error: error.message || 'Failed to create supplier order' };
      }
    },
    update: async (id: number, order: any) => {
      try {
        const data = await supplierOrdersService.update(id, order);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error updating supplier order:', error);
        return { success: false, error: error.message || 'Failed to update supplier order' };
      }
    },
    getItems: async (orderId: number) => {
      try {
        const data = await supplierOrdersService.getItems(orderId);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting supplier order items:', error);
        return { success: false, error: error.message || 'Failed to fetch supplier order items' };
      }
    },
    canDelete: async (id: number) => {
      try {
        const canDelete = await supplierOrdersService.canDelete(id);
        return { success: true, data: canDelete };
      } catch (error: any) {
        console.error('Error checking if supplier order can be deleted:', error);
        return { success: false, error: error.message || 'Failed to check deletion' };
      }
    },
    delete: async (id: number) => {
      try {
        await supplierOrdersService.delete(id);
        return { success: true, data: true };
      } catch (error: any) {
        console.error('Error deleting supplier order:', error);
        return { success: false, error: error.message || 'Failed to delete supplier order' };
      }
    },
  };

  // --- Supplier Invoices API ---
  supplierInvoices = {
    getAll: async () => {
      try {
        const data = await supplierInvoicesService.getAll();
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting supplier invoices:', error);
        return { success: false, error: error.message || 'Failed to fetch supplier invoices' };
      }
    },
    create: async (invoice: any) => {
      try {
        const data = await supplierInvoicesService.create(invoice);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error creating supplier invoice:', error);
        return { success: false, error: error.message || 'Failed to create supplier invoice' };
      }
    },
    update: async (id: number, invoice: any) => {
      try {
        const data = await supplierInvoicesService.update(id, invoice);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error updating supplier invoice:', error);
        return { success: false, error: error.message || 'Failed to update supplier invoice' };
      }
    },
    updateStatus: async (id: number, status: string) => {
      try {
        const data = await supplierInvoicesService.updateStatus(id, status);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error updating supplier invoice status:', error);
        return { success: false, error: error.message || 'Failed to update supplier invoice status' };
      }
    },
    generateFromOrder: async (orderId: number) => {
      try {
        const data = await supplierInvoicesService.generateFromOrder(orderId);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error generating supplier invoice from order:', error);
        return { success: false, error: error.message || 'Failed to generate supplier invoice' };
      }
    },
    getItems: async (invoiceId: number) => {
      try {
        const data = await supplierInvoicesService.getItems(invoiceId);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting supplier invoice items:', error);
        return { success: false, error: error.message || 'Failed to fetch supplier invoice items' };
      }
    },
    canDelete: async (id: number) => {
      try {
        const canDelete = await supplierInvoicesService.canDelete(id);
        return { success: true, data: canDelete };
      } catch (error: any) {
        console.error('Error checking if supplier invoice can be deleted:', error);
        return { success: false, error: error.message || 'Failed to check deletion' };
      }
    },
    delete: async (id: number) => {
      try {
        await supplierInvoicesService.delete(id);
        return { success: true, data: true };
      } catch (error: any) {
        console.error('Error deleting supplier invoice:', error);
        return { success: false, error: error.message || 'Failed to delete supplier invoice' };
      }
    },
  };

  // --- Sales API ---
  sales = {
    create: async (sale: any) => {
      try {
        const data = await salesService.create(sale);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error creating sale:', error);
        return { success: false, error: error.message || 'Failed to create sale' };
      }
    },
    getAll: async () => {
      try {
        const data = await salesService.getAll();
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting sales:', error);
        return { success: false, error: error.message || 'Failed to fetch sales' };
      }
    },
    getAllWithItems: async () => {
      try {
        const data = await salesService.getAllWithItems();
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting sales with items:', error);
        return { success: false, error: error.message || 'Failed to fetch sales with items' };
      }
    },
    getOne: async (id: number) => {
      try {
        const data = await salesService.getById(id);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting sale:', error);
        return { success: false, error: error.message || 'Failed to fetch sale' };
      }
    },
    getItems: async (saleId: number) => {
      try {
        const data = await salesService.getItems(saleId);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting sale items:', error);
        return { success: false, error: error.message || 'Failed to fetch sale items' };
      }
    },
    delete: async (id: number) => {
      try {
        await salesService.delete(id);
        return { success: true, data: true };
      } catch (error: any) {
        console.error('Error deleting sale:', error);
        return { success: false, error: error.message || 'Failed to delete sale' };
      }
    },
  };

  // --- Invoices API ---
  invoices = {
    getAll: async () => {
      try {
        const data = await invoicesService.getAll();
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting invoices:', error);
        return { success: false, error: error.message || 'Failed to fetch invoices' };
      }
    },
    create: async (invoice: any) => {
      try {
        const data = await invoicesService.create(invoice);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error creating invoice:', error);
        return { success: false, error: error.message || 'Failed to create invoice' };
      }
    },
    updateStatus: async (id: number, status: string) => {
      try {
        const data = await invoicesService.updateStatus(id, status);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error updating invoice status:', error);
        return { success: false, error: error.message || 'Failed to update invoice status' };
      }
    },
    generateFromSale: async (saleId: number) => {
      try {
        const data = await invoicesService.generateFromSale(saleId);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error generating invoice from sale:', error);
        return { success: false, error: error.message || 'Failed to generate invoice from sale' };
      }
    },
    generateFromQuote: async (quoteId: number) => {
      try {
        const data = await invoicesService.generateFromQuote(quoteId);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error generating invoice from quote:', error);
        return { success: false, error: error.message || 'Failed to generate invoice from quote' };
      }
    },
    getItems: async (invoiceId: number) => {
      try {
        const data = await invoicesService.getItems(invoiceId);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting invoice items:', error);
        return { success: false, error: error.message || 'Failed to fetch invoice items' };
      }
    },
  };

  // --- Quotes API ---
  quotes = {
    getAll: async () => {
      try {
        const data = await quotesService.getAll();
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting quotes:', error);
        return { success: false, error: error.message || 'Failed to fetch quotes' };
      }
    },
    create: async (quote: any) => {
      try {
        const data = await quotesService.create(quote);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error creating quote:', error);
        return { success: false, error: error.message || 'Failed to create quote' };
      }
    },
    update: async (id: number, quote: any) => {
      try {
        const data = await quotesService.update(id, quote);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error updating quote:', error);
        return { success: false, error: error.message || 'Failed to update quote' };
      }
    },
    updateStatus: async (id: number, status: string) => {
      try {
        const data = await quotesService.updateStatus(id, status);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error updating quote status:', error);
        return { success: false, error: error.message || 'Failed to update quote status' };
      }
    },
    canDelete: async (id: number) => {
      try {
        const canDelete = await quotesService.canDelete(id);
        return { success: true, data: canDelete };
      } catch (error: any) {
        console.error('Error checking if quote can be deleted:', error);
        return { success: false, error: error.message || 'Failed to check deletion' };
      }
    },
    delete: async (id: number) => {
      try {
        await quotesService.delete(id);
        return { success: true, data: true };
      } catch (error: any) {
        console.error('Error deleting quote:', error);
        return { success: false, error: error.message || 'Failed to delete quote' };
      }
    },
    getItems: async (quoteId: number) => {
      try {
        const data = await quotesService.getItems(quoteId);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting quote items:', error);
        return { success: false, error: error.message || 'Failed to fetch quote items' };
      }
    },
  };

  // --- Units API ---
  units = {
    getAll: async () => {
      try {
        const data = await unitsService.getAll();
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting units:', error);
        return { success: false, error: error.message || 'Failed to fetch units' };
      }
    },
    getOne: async (id: number) => {
      try {
        const data = await unitsService.getById(id);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting unit:', error);
        return { success: false, error: error.message || 'Failed to fetch unit' };
      }
    },
    create: async (unit: any) => {
      try {
        const data = await unitsService.create(unit);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error creating unit:', error);
        return { success: false, error: error.message || 'Failed to create unit' };
      }
    },
    update: async (id: number, unit: any) => {
      try {
        const data = await unitsService.update(id, unit);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error updating unit:', error);
        return { success: false, error: error.message || 'Failed to update unit' };
      }
    },
    canDelete: async (id: number) => {
      try {
        const canDelete = await unitsService.canDelete(id);
        return { success: true, data: canDelete };
      } catch (error: any) {
        console.error('Error checking if unit can be deleted:', error);
        return { success: false, error: error.message || 'Failed to check deletion' };
      }
    },
    delete: async (id: number) => {
      try {
        await unitsService.delete(id);
        return { success: true, data: true };
      } catch (error: any) {
        console.error('Error deleting unit:', error);
        return { success: false, error: error.message || 'Failed to delete unit' };
      }
    },
  };

  // --- Dashboard API ---
  dashboard = {
    getStats: async (dateRange?: string) => {
      try {
        const data = await dashboardService.getStats(dateRange);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting dashboard stats:', error);
        return { success: false, error: error.message || 'Failed to fetch dashboard stats' };
      }
    },
  };

  // --- Settings API ---
  settings = {
    get: async () => {
      try {
        const data = await settingsService.get();
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting settings:', error);
        return { success: false, error: error.message || 'Failed to fetch settings' };
      }
    },
    create: async (settings: any) => {
      try {
        const data = await settingsService.create(settings);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error creating settings:', error);
        return { success: false, error: error.message || 'Failed to create settings' };
      }
    },
    update: async (id: number, settings: any) => {
      try {
        const data = await settingsService.update(id, settings);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error updating settings:', error);
        return { success: false, error: error.message || 'Failed to update settings' };
      }
    },
  };

  // --- TVA API ---
  tva = {
    getAll: async () => {
      try {
        const data = await tvaService.getAll();
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting TVA rates:', error);
        return { success: false, error: error.message || 'Failed to fetch TVA rates' };
      }
    },
    create: async (tvaRate: any) => {
      try {
        const data = await tvaService.create(tvaRate);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error creating TVA rate:', error);
        return { success: false, error: error.message || 'Failed to create TVA rate' };
      }
    },
    update: async (id: number, tvaRate: any) => {
      try {
        const data = await tvaService.update(id, tvaRate);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error updating TVA rate:', error);
        return { success: false, error: error.message || 'Failed to update TVA rate' };
      }
    },
    canDelete: async (id: number) => {
      try {
        const canDelete = await tvaService.canDelete(id);
        return { success: true, data: canDelete };
      } catch (error: any) {
        console.error('Error checking if TVA rate can be deleted:', error);
        return { success: false, error: error.message || 'Failed to check deletion' };
      }
    },
    delete: async (id: number) => {
      try {
        await tvaService.delete(id);
        return { success: true, data: true };
      } catch (error: any) {
        console.error('Error deleting TVA rate:', error);
        return { success: false, error: error.message || 'Failed to delete TVA rate' };
      }
    },
    getOne: async (id: number) => {
      try {
        const data = await tvaService.getById(id);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting TVA rate:', error);
        return { success: false, error: error.message || 'Failed to fetch TVA rate' };
      }
    },
  };

  // --- Credit Notes API ---
  creditNotes = {
    getAll: async () => {
      try {
        const data = await creditNotesService.getAll();
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting credit notes:', error);
        return { success: false, error: error.message || 'Failed to fetch credit notes' };
      }
    },
    create: async (creditNote: any) => {
      try {
        const data = await creditNotesService.create(creditNote);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error creating credit note:', error);
        return { success: false, error: error.message || 'Failed to create credit note' };
      }
    },
    updateStatus: async (id: number, status: string) => {
      try {
        const data = await creditNotesService.updateStatus(id, status);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error updating credit note status:', error);
        return { success: false, error: error.message || 'Failed to update credit note status' };
      }
    },
    generateFromInvoice: async (invoiceId: number, reason?: string) => {
      try {
        const data = await creditNotesService.generateFromInvoice(invoiceId, reason);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error generating credit note from invoice:', error);
        return { success: false, error: error.message || 'Failed to generate credit note' };
      }
    },
    getItems: async (creditNoteId: number) => {
      try {
        const data = await creditNotesService.getItems(creditNoteId);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting credit note items:', error);
        return { success: false, error: error.message || 'Failed to fetch credit note items' };
      }
    },
  };

  // --- Purchase Orders API ---
  purchaseOrders = {
    getAll: async () => {
      try {
        const data = await purchaseOrdersService.getAll();
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting purchase orders:', error);
        return { success: false, error: error.message || 'Failed to fetch purchase orders' };
      }
    },
    create: async (purchaseOrder: any) => {
      try {
        const data = await purchaseOrdersService.create(purchaseOrder);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error creating purchase order:', error);
        return { success: false, error: error.message || 'Failed to create purchase order' };
      }
    },
    getItems: async (purchaseOrderId: number) => {
      try {
        const data = await purchaseOrdersService.getItems(purchaseOrderId);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting purchase order items:', error);
        return { success: false, error: error.message || 'Failed to fetch purchase order items' };
      }
    },
    generateFromSale: async (saleId: number, deliveryDate?: string) => {
      try {
        const data = await purchaseOrdersService.generateFromSale(saleId, deliveryDate);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error generating purchase order from sale:', error);
        return { success: false, error: error.message || 'Failed to generate purchase order' };
      }
    },
  };

  deliveryReceipts = {
    getAll: async () => {
      try {
        const data = await deliveryReceiptsService.getAll();
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting delivery receipts:', error);
        return { success: false, error: error.message || 'Failed to fetch delivery receipts' };
      }
    },
    getOne: async (id: number) => {
      try {
        const data = await deliveryReceiptsService.getById(id);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting delivery receipt:', error);
        return { success: false, error: error.message || 'Failed to fetch delivery receipt' };
      }
    },
    getBySale: async (saleId: number) => {
      try {
        const data = await deliveryReceiptsService.getBySale(saleId);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting delivery receipt by sale:', error);
        return { success: false, error: error.message || 'Failed to fetch delivery receipt by sale' };
      }
    },
    create: async (receipt: any) => {
      try {
        const data = await deliveryReceiptsService.create(receipt);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error creating delivery receipt:', error);
        return { success: false, error: error.message || 'Failed to create delivery receipt' };
      }
    },
    update: async (id: number, receipt: any) => {
      try {
        const data = await deliveryReceiptsService.update(id, receipt);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error updating delivery receipt:', error);
        return { success: false, error: error.message || 'Failed to update delivery receipt' };
      }
    },
    getItems: async (receiptId: number) => {
      try {
        const data = await deliveryReceiptsService.getItems(receiptId);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting delivery receipt items:', error);
        return { success: false, error: error.message || 'Failed to fetch delivery receipt items' };
      }
    },
    delete: async (id: number) => {
      try {
        await deliveryReceiptsService.delete(id);
        return { success: true, data: true };
      } catch (error: any) {
        console.error('Error deleting delivery receipt:', error);
        return { success: false, error: error.message || 'Failed to delete delivery receipt' };
      }
    },
  };

  receptionNotes = {
    getAll: async () => {
      try {
        const data = await receptionNotesService.getAll();
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting reception notes:', error);
        return { success: false, error: error.message || 'Failed to fetch reception notes' };
      }
    },
    getOne: async (id: number) => {
      try {
        const data = await receptionNotesService.getById(id);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting reception note:', error);
        return { success: false, error: error.message || 'Failed to fetch reception note' };
      }
    },
    getByOrder: async (supplierOrderId: number) => {
      try {
        const data = await receptionNotesService.getByOrder(supplierOrderId);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting reception notes by order:', error);
        return { success: false, error: error.message || 'Failed to fetch reception notes by order' };
      }
    },
    create: async (note: any) => {
      try {
        const data = await receptionNotesService.create(note);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error creating reception note:', error);
        return { success: false, error: error.message || 'Failed to create reception note' };
      }
    },
    update: async (id: number, note: any) => {
      try {
        const data = await receptionNotesService.update(id, note);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error updating reception note:', error);
        return { success: false, error: error.message || 'Failed to update reception note' };
      }
    },
    getItems: async (receptionNoteId: number) => {
      try {
        const data = await receptionNotesService.getItems(receptionNoteId);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting reception note items:', error);
        return { success: false, error: error.message || 'Failed to fetch reception note items' };
      }
    },
    canDelete: async (id: number) => {
      try {
        const canDelete = await receptionNotesService.canDelete(id);
        return { success: true, data: canDelete };
      } catch (error: any) {
        console.error('Error checking if reception note can be deleted:', error);
        return { success: false, error: error.message || 'Failed to check deletion' };
      }
    },
    delete: async (id: number) => {
      try {
        await receptionNotesService.delete(id);
        return { success: true, data: true };
      } catch (error: any) {
        console.error('Error deleting reception note:', error);
        return { success: false, error: error.message || 'Failed to delete reception note' };
      }
    },
  };

  payments = {
    clientPayments: {
      getAll: async (options?: { page?: number; limit?: number }) => {
        try {
          const result = await clientPaymentsService.getAll(options);
          return { success: true, data: result.data, total: result.total, page: result.page, limit: result.limit, totalPages: result.totalPages };
        } catch (error: any) {
          console.error('Error getting client payments:', error);
          return { success: false, error: error.message || 'Failed to fetch client payments' };
        }
      },
      getByInvoice: async (invoiceId: number) => {
        try {
          const data = await clientPaymentsService.getByInvoice(invoiceId);
          return { success: true, data };
        } catch (error: any) {
          console.error('Error getting client payments by invoice:', error);
          return { success: false, error: error.message || 'Failed to fetch client payments by invoice' };
        }
      },
      create: async (payment: any) => {
        try {
          const data = await clientPaymentsService.create(payment);
          return { success: true, data };
        } catch (error: any) {
          console.error('Error creating client payment:', error);
          return { success: false, error: error.message || 'Failed to create client payment' };
        }
      },
      update: async (id: number, payment: any) => {
        try {
          const data = await clientPaymentsService.update(id, payment);
          return { success: true, data };
        } catch (error: any) {
          console.error('Error updating client payment:', error);
          return { success: false, error: error.message || 'Failed to update client payment' };
        }
      },
      delete: async (id: number) => {
        try {
          await clientPaymentsService.delete(id);
          return { success: true, data: true };
        } catch (error: any) {
          console.error('Error deleting client payment:', error);
          return { success: false, error: error.message || 'Failed to delete client payment' };
        }
      },
      getStatement: async (options?: { clientId?: number; startDate?: string; endDate?: string }) => {
        // TODO: Implement client statement service
        return { success: false, error: 'Client statement service not yet implemented', data: null };
      },
    },
    supplierPayments: {
      getAll: async (options?: { page?: number; limit?: number }) => {
        try {
          const result = await supplierPaymentsService.getAll(options);
          return { success: true, data: result.data, total: result.total, page: result.page, limit: result.limit, totalPages: result.totalPages };
        } catch (error: any) {
          console.error('Error getting supplier payments:', error);
          return { success: false, error: error.message || 'Failed to fetch supplier payments' };
        }
      },
      getByInvoice: async (invoiceId: number) => {
        try {
          const data = await supplierPaymentsService.getByInvoice(invoiceId);
          return { success: true, data };
        } catch (error: any) {
          console.error('Error getting supplier payments by invoice:', error);
          return { success: false, error: error.message || 'Failed to fetch supplier payments by invoice' };
        }
      },
      create: async (payment: any) => {
        try {
          const data = await supplierPaymentsService.create(payment);
          return { success: true, data };
        } catch (error: any) {
          console.error('Error creating supplier payment:', error);
          return { success: false, error: error.message || 'Failed to create supplier payment' };
        }
      },
      update: async (id: number, payment: any) => {
        try {
          const data = await supplierPaymentsService.update(id, payment);
          return { success: true, data };
        } catch (error: any) {
          console.error('Error updating supplier payment:', error);
          return { success: false, error: error.message || 'Failed to update supplier payment' };
        }
      },
      delete: async (id: number) => {
        try {
          await supplierPaymentsService.delete(id);
          return { success: true, data: true };
        } catch (error: any) {
          console.error('Error deleting supplier payment:', error);
          return { success: false, error: error.message || 'Failed to delete supplier payment' };
        }
      },
      getStatement: async (options?: { supplierId?: number; startDate?: string; endDate?: string }) => {
        // TODO: Implement supplier statement service
        return { success: false, error: 'Supplier statement service not yet implemented', data: null };
      },
    },
  };

  // --- Stock Movements API ---
  stockMovements = {
    getAll: async () => {
      try {
        const data = await stockMovementsService.getAll();
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting stock movements:', error);
        return { success: false, error: error.message || 'Failed to fetch stock movements' };
      }
    },
    create: async (movement: any) => {
      try {
        const data = await stockMovementsService.create(movement);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error creating stock movement:', error);
        return { success: false, error: error.message || 'Failed to create stock movement' };
      }
    },
    getByProduct: async (productId: number) => {
      try {
        const data = await stockMovementsService.getByProduct(productId);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting stock movements by product:', error);
        return { success: false, error: error.message || 'Failed to fetch stock movements' };
      }
    },
  };

  // Roles and Permissions API
  roles = {
    getAllPermissions: async () => {
      try {
        const data = await rolesService.getAllPermissions();
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting permissions:', error);
        return { success: false, error: error.message || 'Failed to fetch permissions' };
      }
    },
    getAllRoles: async () => {
      try {
        const data = await rolesService.getAllRoles();
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting roles:', error);
        return { success: false, error: error.message || 'Failed to fetch roles' };
      }
    },
    getRoleById: async (id: number) => {
      try {
        const data = await rolesService.getRoleById(id);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting role:', error);
        return { success: false, error: error.message || 'Failed to fetch role' };
      }
    },
    createRole: async (roleData: any) => {
      try {
        const data = await rolesService.createRole(roleData);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error creating role:', error);
        return { success: false, error: error.message || 'Failed to create role' };
      }
    },
    updateRole: async (id: number, roleData: any) => {
      try {
        const data = await rolesService.updateRole(id, roleData);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error updating role:', error);
        return { success: false, error: error.message || 'Failed to update role' };
      }
    },
    deleteRole: async (id: number) => {
      try {
        await rolesService.deleteRole(id);
        return { success: true };
      } catch (error: any) {
        console.error('Error deleting role:', error);
        return { success: false, error: error.message || 'Failed to delete role' };
      }
    },
    getRolePermissions: async (id: number) => {
      try {
        const data = await rolesService.getRolePermissions(id);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error getting role permissions:', error);
        return { success: false, error: error.message || 'Failed to fetch role permissions' };
      }
    },
    setRolePermissions: async (id: number, permissionIds: number[]) => {
      try {
        const data = await rolesService.setRolePermissions(id, permissionIds);
        return { success: true, data };
      } catch (error: any) {
        console.error('Error setting role permissions:', error);
        return { success: false, error: error.message || 'Failed to set role permissions' };
      }
    },
  };

  // Device-related methods (not available in web version)
  device = {
    getFingerprint: async () => ({ success: false, error: 'Device service not available in web version' }),
    getAppVersion: async () => ({ success: false, error: 'Device service not available in web version' }),
    checkForUpdates: async () => ({ success: false, error: 'Device service not available in web version' }),
    downloadUpdate: async () => ({ success: false, error: 'Device service not available in web version' }),
    quitAndInstall: async () => ({ success: false, error: 'Device service not available in web version' }),
  };

  // Remove database export/import (not applicable in web version)
  database = {
    export: async () => ({ success: false, error: 'Database export not available in web version' }),
    import: async () => ({ success: false, error: 'Database import not available in web version' }),
  };

  // Data subscription (will be replaced with WebSocket or polling)
  subscribe = (callback: Function) => {
    console.warn('Real-time subscriptions not yet implemented in web version');
    return () => {};
  };
}

export const db = new DatabaseService();

