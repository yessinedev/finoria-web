import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth.middleware';
import { InvoicesService } from '../services/invoices.service';
import { AuthRequest } from '../types/auth';

export const invoicesRoutes = Router();

invoicesRoutes.use(authenticateToken);

invoicesRoutes.get('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const invoices = await InvoicesService.getAll(authReq.organizationId!);
    res.json(invoices);
  } catch (error: any) {
    console.error('Error getting invoices:', error);
    res.status(500).json({ error: 'Error fetching invoices' });
  }
});

invoicesRoutes.get('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const invoice = await InvoicesService.getById(id, authReq.organizationId!);
    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }
    res.json(invoice);
  } catch (error: any) {
    console.error('Error getting invoice:', error);
    res.status(500).json({ error: 'Error fetching invoice' });
  }
});

invoicesRoutes.get('/:id/items', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const items = await InvoicesService.getItems(id, authReq.organizationId!);
    res.json(items);
  } catch (error: any) {
    console.error('Error getting invoice items:', error);
    res.status(500).json({ error: 'Error fetching invoice items' });
  }
});

invoicesRoutes.post('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const invoice = await InvoicesService.create(req.body, authReq.organizationId!);
    res.status(201).json(invoice);
  } catch (error: any) {
    console.error('Error creating invoice:', error);
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Invoice with this number already exists' });
    }
    res.status(500).json({ error: 'Error creating invoice' });
  }
});

invoicesRoutes.post('/from-sale/:saleId', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const saleId = parseInt(req.params.saleId);
    const invoice = await InvoicesService.generateFromSale(saleId, authReq.organizationId!);
    res.status(201).json(invoice);
  } catch (error: any) {
    console.error('Error generating invoice from sale:', error);
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Error generating invoice from sale' });
  }
});

invoicesRoutes.post('/from-quote/:quoteId', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const quoteId = parseInt(req.params.quoteId);
    const invoice = await InvoicesService.generateFromQuote(quoteId, authReq.organizationId!);
    res.status(201).json(invoice);
  } catch (error: any) {
    console.error('Error generating invoice from quote:', error);
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Error generating invoice from quote' });
  }
});

invoicesRoutes.patch('/:id/status', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const { status } = req.body;
    const invoice = await InvoicesService.updateStatus(id, status, authReq.organizationId!);
    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }
    res.json(invoice);
  } catch (error: any) {
    console.error('Error updating invoice status:', error);
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Error updating invoice status' });
  }
});

