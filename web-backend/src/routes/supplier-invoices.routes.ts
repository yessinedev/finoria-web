import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth.middleware';
import { SupplierInvoicesService } from '../services/supplier-invoices.service';
import { AuthRequest } from '../types/auth';

export const supplierInvoicesRoutes = Router();

supplierInvoicesRoutes.use(authenticateToken);

supplierInvoicesRoutes.get('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const invoices = await SupplierInvoicesService.getAll(authReq.organizationId!);
    res.json(invoices);
  } catch (error: any) {
    console.error('Error getting supplier invoices:', error);
    res.status(500).json({ error: 'Error fetching supplier invoices' });
  }
});

supplierInvoicesRoutes.get('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const invoice = await SupplierInvoicesService.getById(id, authReq.organizationId!);
    if (!invoice) {
      return res.status(404).json({ error: 'Supplier invoice not found' });
    }
    res.json(invoice);
  } catch (error: any) {
    console.error('Error getting supplier invoice:', error);
    res.status(500).json({ error: 'Error fetching supplier invoice' });
  }
});

supplierInvoicesRoutes.get('/:id/items', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const items = await SupplierInvoicesService.getItems(id, authReq.organizationId!);
    res.json(items);
  } catch (error: any) {
    console.error('Error getting supplier invoice items:', error);
    res.status(500).json({ error: 'Error fetching supplier invoice items' });
  }
});

supplierInvoicesRoutes.post('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const invoice = await SupplierInvoicesService.create(req.body, authReq.organizationId!);
    res.status(201).json(invoice);
  } catch (error: any) {
    console.error('Error creating supplier invoice:', error);
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Supplier invoice with this number already exists' });
    }
    res.status(500).json({ error: 'Error creating supplier invoice' });
  }
});

supplierInvoicesRoutes.post('/from-order/:orderId', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const orderId = parseInt(req.params.orderId);
    const invoice = await SupplierInvoicesService.generateFromOrder(orderId, authReq.organizationId!);
    res.status(201).json(invoice);
  } catch (error: any) {
    console.error('Error generating supplier invoice from order:', error);
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Error generating supplier invoice from order' });
  }
});

supplierInvoicesRoutes.put('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const invoice = await SupplierInvoicesService.update(id, req.body, authReq.organizationId!);
    if (!invoice) {
      return res.status(404).json({ error: 'Supplier invoice not found' });
    }
    res.json(invoice);
  } catch (error: any) {
    console.error('Error updating supplier invoice:', error);
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Error updating supplier invoice' });
  }
});

supplierInvoicesRoutes.patch('/:id/status', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const { status } = req.body;
    const invoice = await SupplierInvoicesService.updateStatus(id, status, authReq.organizationId!);
    if (!invoice) {
      return res.status(404).json({ error: 'Supplier invoice not found' });
    }
    res.json(invoice);
  } catch (error: any) {
    console.error('Error updating supplier invoice status:', error);
    res.status(500).json({ error: 'Error updating supplier invoice status' });
  }
});

supplierInvoicesRoutes.get('/:id/can-delete', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const canDelete = await SupplierInvoicesService.canDelete(id, authReq.organizationId!);
    res.json({ canDelete });
  } catch (error: any) {
    console.error('Error checking if supplier invoice can be deleted:', error);
    res.status(500).json({ error: 'Error checking supplier invoice deletion' });
  }
});

supplierInvoicesRoutes.delete('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const deleted = await SupplierInvoicesService.delete(id, authReq.organizationId!);
    if (!deleted) {
      return res.status(404).json({ error: 'Supplier invoice not found' });
    }
    res.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting supplier invoice:', error);
    res.status(500).json({ error: 'Error deleting supplier invoice' });
  }
});

