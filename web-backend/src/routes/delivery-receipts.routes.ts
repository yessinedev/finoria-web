import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth.middleware';
import { DeliveryReceiptsService } from '../services/delivery-receipts.service';
import { AuthRequest } from '../types/auth';

export const deliveryReceiptsRoutes = Router();

deliveryReceiptsRoutes.use(authenticateToken);

deliveryReceiptsRoutes.get('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const receipts = await DeliveryReceiptsService.getAll(authReq.organizationId!);
    res.json(receipts);
  } catch (error: any) {
    console.error('Error getting delivery receipts:', error);
    res.status(500).json({ error: 'Error fetching delivery receipts' });
  }
});

deliveryReceiptsRoutes.get('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const receipt = await DeliveryReceiptsService.getById(id, authReq.organizationId!);
    if (!receipt) {
      return res.status(404).json({ error: 'Delivery receipt not found' });
    }
    res.json(receipt);
  } catch (error: any) {
    console.error('Error getting delivery receipt:', error);
    res.status(500).json({ error: 'Error fetching delivery receipt' });
  }
});

deliveryReceiptsRoutes.get('/sale/:saleId', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const saleId = parseInt(req.params.saleId);
    const result = await DeliveryReceiptsService.getBySale(saleId, authReq.organizationId!);
    if (!result) {
      return res.status(404).json({ error: 'Delivery receipt not found for this sale' });
    }
    res.json(result);
  } catch (error: any) {
    console.error('Error getting delivery receipt by sale:', error);
    res.status(500).json({ error: 'Error fetching delivery receipt by sale' });
  }
});

deliveryReceiptsRoutes.get('/:id/items', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const items = await DeliveryReceiptsService.getItems(id, authReq.organizationId!);
    res.json(items);
  } catch (error: any) {
    console.error('Error getting delivery receipt items:', error);
    res.status(500).json({ error: 'Error fetching delivery receipt items' });
  }
});

deliveryReceiptsRoutes.post('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const receipt = await DeliveryReceiptsService.create(req.body, authReq.organizationId!);
    res.status(201).json(receipt);
  } catch (error: any) {
    console.error('Error creating delivery receipt:', error);
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Delivery receipt with this number already exists' });
    }
    res.status(500).json({ error: 'Error creating delivery receipt' });
  }
});

deliveryReceiptsRoutes.put('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const receipt = await DeliveryReceiptsService.update(id, req.body, authReq.organizationId!);
    if (!receipt) {
      return res.status(404).json({ error: 'Delivery receipt not found' });
    }
    res.json(receipt);
  } catch (error: any) {
    console.error('Error updating delivery receipt:', error);
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Error updating delivery receipt' });
  }
});

deliveryReceiptsRoutes.delete('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const deleted = await DeliveryReceiptsService.delete(id, authReq.organizationId!);
    if (!deleted) {
      return res.status(404).json({ error: 'Delivery receipt not found' });
    }
    res.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting delivery receipt:', error);
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Error deleting delivery receipt' });
  }
});

