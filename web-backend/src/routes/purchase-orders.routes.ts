import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth.middleware';
import { PurchaseOrdersService } from '../services/purchase-orders.service';
import { AuthRequest } from '../types/auth';

export const purchaseOrdersRoutes = Router();

purchaseOrdersRoutes.use(authenticateToken);

purchaseOrdersRoutes.get('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const purchaseOrders = await PurchaseOrdersService.getAll(authReq.organizationId!);
    res.json(purchaseOrders);
  } catch (error: any) {
    console.error('Error getting purchase orders:', error);
    res.status(500).json({ error: 'Error fetching purchase orders' });
  }
});

purchaseOrdersRoutes.get('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const po = await PurchaseOrdersService.getById(id, authReq.organizationId!);
    if (!po) {
      return res.status(404).json({ error: 'Purchase order not found' });
    }
    res.json(po);
  } catch (error: any) {
    console.error('Error getting purchase order:', error);
    res.status(500).json({ error: 'Error fetching purchase order' });
  }
});

purchaseOrdersRoutes.get('/:id/items', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const items = await PurchaseOrdersService.getItems(id, authReq.organizationId!);
    res.json(items);
  } catch (error: any) {
    console.error('Error getting purchase order items:', error);
    res.status(500).json({ error: 'Error fetching purchase order items' });
  }
});

purchaseOrdersRoutes.post('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const po = await PurchaseOrdersService.create(req.body, authReq.organizationId!);
    res.status(201).json(po);
  } catch (error: any) {
    console.error('Error creating purchase order:', error);
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Error creating purchase order' });
  }
});

purchaseOrdersRoutes.post('/from-sale/:saleId', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const saleId = parseInt(req.params.saleId);
    const deliveryDate = req.body.deliveryDate;
    const po = await PurchaseOrdersService.generateFromSale(
      saleId,
      deliveryDate,
      authReq.organizationId!
    );
    res.status(201).json(po);
  } catch (error: any) {
    console.error('Error generating purchase order from sale:', error);
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Error generating purchase order from sale' });
  }
});

