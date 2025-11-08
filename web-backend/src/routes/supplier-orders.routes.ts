import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth.middleware';
import { SupplierOrdersService } from '../services/supplier-orders.service';
import { AuthRequest } from '../types/auth';

export const supplierOrdersRoutes = Router();

supplierOrdersRoutes.use(authenticateToken);

supplierOrdersRoutes.get('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const orders = await SupplierOrdersService.getAll(authReq.organizationId!);
    res.json(orders);
  } catch (error: any) {
    console.error('Error getting supplier orders:', error);
    res.status(500).json({ error: 'Error fetching supplier orders' });
  }
});

supplierOrdersRoutes.get('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const order = await SupplierOrdersService.getById(id, authReq.organizationId!);
    if (!order) {
      return res.status(404).json({ error: 'Supplier order not found' });
    }
    res.json(order);
  } catch (error: any) {
    console.error('Error getting supplier order:', error);
    res.status(500).json({ error: 'Error fetching supplier order' });
  }
});

supplierOrdersRoutes.get('/:id/items', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const items = await SupplierOrdersService.getItems(id, authReq.organizationId!);
    res.json(items);
  } catch (error: any) {
    console.error('Error getting supplier order items:', error);
    res.status(500).json({ error: 'Error fetching supplier order items' });
  }
});

supplierOrdersRoutes.post('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const order = await SupplierOrdersService.create(req.body, authReq.organizationId!);
    res.status(201).json(order);
  } catch (error: any) {
    console.error('Error creating supplier order:', error);
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Error creating supplier order' });
  }
});

supplierOrdersRoutes.put('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const order = await SupplierOrdersService.update(id, req.body, authReq.organizationId!);
    if (!order) {
      return res.status(404).json({ error: 'Supplier order not found' });
    }
    res.json(order);
  } catch (error: any) {
    console.error('Error updating supplier order:', error);
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Error updating supplier order' });
  }
});

supplierOrdersRoutes.get('/:id/can-delete', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const canDelete = await SupplierOrdersService.canDelete(id, authReq.organizationId!);
    res.json({ canDelete });
  } catch (error: any) {
    console.error('Error checking if supplier order can be deleted:', error);
    res.status(500).json({ error: 'Error checking supplier order deletion' });
  }
});

supplierOrdersRoutes.delete('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const deleted = await SupplierOrdersService.delete(id, authReq.organizationId!);
    if (!deleted) {
      return res.status(404).json({ error: 'Supplier order not found' });
    }
    res.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting supplier order:', error);
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    if (error.message.includes('Cannot delete')) {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Error deleting supplier order' });
  }
});

