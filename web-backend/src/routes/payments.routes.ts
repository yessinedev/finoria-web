import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth.middleware';
import { ClientPaymentsService, SupplierPaymentsService } from '../services/payments.service';
import { AuthRequest } from '../types/auth';

export const paymentsRoutes = Router();

paymentsRoutes.use(authenticateToken);

// ==================== CLIENT PAYMENTS ====================

paymentsRoutes.get('/clients', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const { page, limit } = req.query;
    const result = await ClientPaymentsService.getAll(authReq.organizationId!, {
      page: page ? parseInt(page as string) : undefined,
      limit: limit ? parseInt(limit as string) : undefined,
    });
    res.json(result);
  } catch (error: any) {
    console.error('Error getting client payments:', error);
    res.status(500).json({ error: 'Error fetching client payments' });
  }
});

paymentsRoutes.get('/clients/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const payment = await ClientPaymentsService.getById(id, authReq.organizationId!);
    if (!payment) {
      return res.status(404).json({ error: 'Client payment not found' });
    }
    res.json(payment);
  } catch (error: any) {
    console.error('Error getting client payment:', error);
    res.status(500).json({ error: 'Error fetching client payment' });
  }
});

paymentsRoutes.get('/clients/invoice/:invoiceId', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const invoiceId = parseInt(req.params.invoiceId);
    const payments = await ClientPaymentsService.getByInvoice(invoiceId, authReq.organizationId!);
    res.json(payments);
  } catch (error: any) {
    console.error('Error getting client payments by invoice:', error);
    res.status(500).json({ error: 'Error fetching client payments by invoice' });
  }
});

paymentsRoutes.post('/clients', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const payment = await ClientPaymentsService.create(req.body, authReq.organizationId!);
    res.status(201).json(payment);
  } catch (error: any) {
    console.error('Error creating client payment:', error);
    if (error.message.includes('not found') || error.message.includes('required')) {
      return res.status(400).json({ error: error.message });
    }
    if (error.message.includes('exceeds')) {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Error creating client payment' });
  }
});

paymentsRoutes.put('/clients/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const payment = await ClientPaymentsService.update(id, req.body, authReq.organizationId!);
    if (!payment) {
      return res.status(404).json({ error: 'Client payment not found' });
    }
    res.json(payment);
  } catch (error: any) {
    console.error('Error updating client payment:', error);
    if (error.message.includes('not found') || error.message.includes('required')) {
      return res.status(400).json({ error: error.message });
    }
    if (error.message.includes('exceeds')) {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Error updating client payment' });
  }
});

paymentsRoutes.delete('/clients/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const deleted = await ClientPaymentsService.delete(id, authReq.organizationId!);
    if (!deleted) {
      return res.status(404).json({ error: 'Client payment not found' });
    }
    res.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting client payment:', error);
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Error deleting client payment' });
  }
});

// ==================== SUPPLIER PAYMENTS ====================

paymentsRoutes.get('/suppliers', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const { page, limit } = req.query;
    const result = await SupplierPaymentsService.getAll(authReq.organizationId!, {
      page: page ? parseInt(page as string) : undefined,
      limit: limit ? parseInt(limit as string) : undefined,
    });
    res.json(result);
  } catch (error: any) {
    console.error('Error getting supplier payments:', error);
    res.status(500).json({ error: 'Error fetching supplier payments' });
  }
});

paymentsRoutes.get('/suppliers/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const payment = await SupplierPaymentsService.getById(id, authReq.organizationId!);
    if (!payment) {
      return res.status(404).json({ error: 'Supplier payment not found' });
    }
    res.json(payment);
  } catch (error: any) {
    console.error('Error getting supplier payment:', error);
    res.status(500).json({ error: 'Error fetching supplier payment' });
  }
});

paymentsRoutes.get('/suppliers/invoice/:invoiceId', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const invoiceId = parseInt(req.params.invoiceId);
    const payments = await SupplierPaymentsService.getByInvoice(invoiceId, authReq.organizationId!);
    res.json(payments);
  } catch (error: any) {
    console.error('Error getting supplier payments by invoice:', error);
    res.status(500).json({ error: 'Error fetching supplier payments by invoice' });
  }
});

paymentsRoutes.post('/suppliers', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const payment = await SupplierPaymentsService.create(req.body, authReq.organizationId!);
    res.status(201).json(payment);
  } catch (error: any) {
    console.error('Error creating supplier payment:', error);
    if (error.message.includes('not found') || error.message.includes('required')) {
      return res.status(400).json({ error: error.message });
    }
    if (error.message.includes('exceeds')) {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Error creating supplier payment' });
  }
});

paymentsRoutes.put('/suppliers/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const payment = await SupplierPaymentsService.update(id, req.body, authReq.organizationId!);
    if (!payment) {
      return res.status(404).json({ error: 'Supplier payment not found' });
    }
    res.json(payment);
  } catch (error: any) {
    console.error('Error updating supplier payment:', error);
    if (error.message.includes('not found') || error.message.includes('required')) {
      return res.status(400).json({ error: error.message });
    }
    if (error.message.includes('exceeds')) {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Error updating supplier payment' });
  }
});

paymentsRoutes.delete('/suppliers/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const deleted = await SupplierPaymentsService.delete(id, authReq.organizationId!);
    if (!deleted) {
      return res.status(404).json({ error: 'Supplier payment not found' });
    }
    res.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting supplier payment:', error);
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Error deleting supplier payment' });
  }
});

