import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth.middleware';
import { SalesService } from '../services/sales.service';
import { AuthRequest } from '../types/auth';

export const salesRoutes = Router();

salesRoutes.use(authenticateToken);

salesRoutes.get('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const sales = await SalesService.getAll(authReq.organizationId!);
    res.json(sales);
  } catch (error: any) {
    console.error('Error getting sales:', error);
    res.status(500).json({ error: 'Error fetching sales' });
  }
});

salesRoutes.get('/with-items', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const sales = await SalesService.getAllWithItems(authReq.organizationId!);
    res.json(sales);
  } catch (error: any) {
    console.error('Error getting sales with items:', error);
    res.status(500).json({ error: 'Error fetching sales with items' });
  }
});

salesRoutes.get('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const sale = await SalesService.getById(id, authReq.organizationId!);
    if (!sale) {
      return res.status(404).json({ error: 'Sale not found' });
    }
    res.json(sale);
  } catch (error: any) {
    console.error('Error getting sale:', error);
    res.status(500).json({ error: 'Error fetching sale' });
  }
});

salesRoutes.get('/:id/items', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const items = await SalesService.getItems(id, authReq.organizationId!);
    res.json(items);
  } catch (error: any) {
    console.error('Error getting sale items:', error);
    res.status(500).json({ error: 'Error fetching sale items' });
  }
});

salesRoutes.post('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const sale = await SalesService.create(req.body, authReq.organizationId!);
    res.status(201).json(sale);
  } catch (error: any) {
    console.error('Error creating sale:', error);
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Error creating sale' });
  }
});

salesRoutes.delete('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const deleted = await SalesService.delete(id, authReq.organizationId!);
    if (!deleted) {
      return res.status(404).json({ error: 'Sale not found' });
    }
    res.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting sale:', error);
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Error deleting sale' });
  }
});

