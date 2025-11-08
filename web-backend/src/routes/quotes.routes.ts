import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth.middleware';
import { QuotesService } from '../services/quotes.service';
import { AuthRequest } from '../types/auth';

export const quotesRoutes = Router();

quotesRoutes.use(authenticateToken);

quotesRoutes.get('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const quotes = await QuotesService.getAll(authReq.organizationId!);
    res.json(quotes);
  } catch (error: any) {
    console.error('Error getting quotes:', error);
    res.status(500).json({ error: 'Error fetching quotes' });
  }
});

quotesRoutes.get('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const quote = await QuotesService.getById(id, authReq.organizationId!);
    if (!quote) {
      return res.status(404).json({ error: 'Quote not found' });
    }
    res.json(quote);
  } catch (error: any) {
    console.error('Error getting quote:', error);
    res.status(500).json({ error: 'Error fetching quote' });
  }
});

quotesRoutes.get('/:id/items', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const items = await QuotesService.getItems(id, authReq.organizationId!);
    res.json(items);
  } catch (error: any) {
    console.error('Error getting quote items:', error);
    res.status(500).json({ error: 'Error fetching quote items' });
  }
});

quotesRoutes.post('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const quote = await QuotesService.create(req.body, authReq.organizationId!);
    res.status(201).json(quote);
  } catch (error: any) {
    console.error('Error creating quote:', error);
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    if (error.code === '23505') {
      // Unique violation
      return res.status(400).json({ error: 'Quote with this number already exists' });
    }
    res.status(500).json({ error: 'Error creating quote' });
  }
});

quotesRoutes.put('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const quote = await QuotesService.update(id, req.body, authReq.organizationId!);
    if (!quote) {
      return res.status(404).json({ error: 'Quote not found' });
    }
    res.json(quote);
  } catch (error: any) {
    console.error('Error updating quote:', error);
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Error updating quote' });
  }
});

quotesRoutes.patch('/:id/status', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const { status } = req.body;
    const quote = await QuotesService.updateStatus(id, status, authReq.organizationId!);
    if (!quote) {
      return res.status(404).json({ error: 'Quote not found' });
    }
    res.json(quote);
  } catch (error: any) {
    console.error('Error updating quote status:', error);
    res.status(500).json({ error: 'Error updating quote status' });
  }
});

quotesRoutes.get('/:id/can-delete', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const canDelete = await QuotesService.canDelete(id, authReq.organizationId!);
    res.json({ canDelete });
  } catch (error: any) {
    console.error('Error checking if quote can be deleted:', error);
    res.status(500).json({ error: 'Error checking quote deletion' });
  }
});

quotesRoutes.delete('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const deleted = await QuotesService.delete(id, authReq.organizationId!);
    if (!deleted) {
      return res.status(404).json({ error: 'Quote not found' });
    }
    res.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting quote:', error);
    res.status(500).json({ error: 'Error deleting quote' });
  }
});

