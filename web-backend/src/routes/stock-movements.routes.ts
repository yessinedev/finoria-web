import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth.middleware';
import { StockMovementsService } from '../services/stock-movements.service';
import { AuthRequest } from '../types/auth';

export const stockMovementsRoutes = Router();

stockMovementsRoutes.use(authenticateToken);

stockMovementsRoutes.get('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const movements = await StockMovementsService.getAll(authReq.organizationId!);
    res.json(movements);
  } catch (error: any) {
    console.error('Error getting stock movements:', error);
    res.status(500).json({ error: 'Error fetching stock movements' });
  }
});

stockMovementsRoutes.get('/product/:productId', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const productId = parseInt(req.params.productId);
    const movements = await StockMovementsService.getByProduct(productId, authReq.organizationId!);
    res.json(movements);
  } catch (error: any) {
    console.error('Error getting stock movements by product:', error);
    res.status(500).json({ error: 'Error fetching stock movements' });
  }
});

stockMovementsRoutes.post('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const movement = await StockMovementsService.create(req.body, authReq.organizationId!);
    res.status(201).json(movement);
  } catch (error: any) {
    console.error('Error creating stock movement:', error);
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Error creating stock movement' });
  }
});

