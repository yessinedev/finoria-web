import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth.middleware';
import { ReceptionNotesService } from '../services/reception-notes.service';
import { AuthRequest } from '../types/auth';

export const receptionNotesRoutes = Router();

receptionNotesRoutes.use(authenticateToken);

receptionNotesRoutes.get('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const notes = await ReceptionNotesService.getAll(authReq.organizationId!);
    res.json(notes);
  } catch (error: any) {
    console.error('Error getting reception notes:', error);
    res.status(500).json({ error: 'Error fetching reception notes' });
  }
});

receptionNotesRoutes.get('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const note = await ReceptionNotesService.getById(id, authReq.organizationId!);
    if (!note) {
      return res.status(404).json({ error: 'Reception note not found' });
    }
    res.json(note);
  } catch (error: any) {
    console.error('Error getting reception note:', error);
    res.status(500).json({ error: 'Error fetching reception note' });
  }
});

receptionNotesRoutes.get('/order/:orderId', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const orderId = parseInt(req.params.orderId);
    const notes = await ReceptionNotesService.getByOrder(orderId, authReq.organizationId!);
    res.json(notes);
  } catch (error: any) {
    console.error('Error getting reception notes by order:', error);
    res.status(500).json({ error: 'Error fetching reception notes by order' });
  }
});

receptionNotesRoutes.get('/:id/items', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const items = await ReceptionNotesService.getItems(id, authReq.organizationId!);
    res.json(items);
  } catch (error: any) {
    console.error('Error getting reception note items:', error);
    res.status(500).json({ error: 'Error fetching reception note items' });
  }
});

receptionNotesRoutes.post('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const note = await ReceptionNotesService.create(req.body, authReq.organizationId!);
    res.status(201).json(note);
  } catch (error: any) {
    console.error('Error creating reception note:', error);
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Reception note with this number already exists' });
    }
    res.status(500).json({ error: 'Error creating reception note' });
  }
});

receptionNotesRoutes.put('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const note = await ReceptionNotesService.update(id, req.body, authReq.organizationId!);
    if (!note) {
      return res.status(404).json({ error: 'Reception note not found' });
    }
    res.json(note);
  } catch (error: any) {
    console.error('Error updating reception note:', error);
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Error updating reception note' });
  }
});

receptionNotesRoutes.get('/:id/can-delete', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const canDelete = await ReceptionNotesService.canDelete(id, authReq.organizationId!);
    res.json({ canDelete });
  } catch (error: any) {
    console.error('Error checking if reception note can be deleted:', error);
    res.status(500).json({ error: 'Error checking reception note deletion' });
  }
});

receptionNotesRoutes.delete('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const deleted = await ReceptionNotesService.delete(id, authReq.organizationId!);
    if (!deleted) {
      return res.status(404).json({ error: 'Reception note not found' });
    }
    res.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting reception note:', error);
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Error deleting reception note' });
  }
});

