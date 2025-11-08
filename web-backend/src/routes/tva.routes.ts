import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth.middleware';
import { TvaService } from '../services/tva.service';
import { AuthRequest } from '../types/auth';

export const tvaRoutes = Router();

tvaRoutes.use(authenticateToken);

tvaRoutes.get('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const tvaRates = await TvaService.getAll(authReq.organizationId!);
    res.json(tvaRates);
  } catch (error: any) {
    console.error('Error getting TVA rates:', error);
    res.status(500).json({ error: 'Error fetching TVA rates' });
  }
});

tvaRoutes.get('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const tvaRate = await TvaService.getById(id, authReq.organizationId!);
    if (!tvaRate) {
      return res.status(404).json({ error: 'TVA rate not found' });
    }
    res.json(tvaRate);
  } catch (error: any) {
    console.error('Error getting TVA rate:', error);
    res.status(500).json({ error: 'Error fetching TVA rate' });
  }
});

tvaRoutes.post('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const tvaRate = await TvaService.create(req.body, authReq.organizationId!);
    res.status(201).json(tvaRate);
  } catch (error: any) {
    console.error('Error creating TVA rate:', error);
    res.status(500).json({ error: 'Error creating TVA rate' });
  }
});

tvaRoutes.put('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const tvaRate = await TvaService.update(id, req.body, authReq.organizationId!);
    if (!tvaRate) {
      return res.status(404).json({ error: 'TVA rate not found' });
    }
    res.json(tvaRate);
  } catch (error: any) {
    console.error('Error updating TVA rate:', error);
    res.status(500).json({ error: 'Error updating TVA rate' });
  }
});

tvaRoutes.get('/:id/can-delete', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const canDelete = await TvaService.canDelete(id, authReq.organizationId!);
    res.json({ canDelete });
  } catch (error: any) {
    console.error('Error checking if TVA rate can be deleted:', error);
    res.status(500).json({ error: 'Error checking TVA rate deletion' });
  }
});

tvaRoutes.delete('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const deleted = await TvaService.delete(id, authReq.organizationId!);
    if (!deleted) {
      return res.status(404).json({ error: 'TVA rate not found' });
    }
    res.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting TVA rate:', error);
    res.status(500).json({ error: 'Error deleting TVA rate' });
  }
});

