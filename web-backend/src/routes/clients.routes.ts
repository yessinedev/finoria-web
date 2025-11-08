import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth.middleware';
import { ClientsService } from '../services/clients.service';
import { AuthRequest } from '../types/auth';

export const clientsRoutes = Router();

clientsRoutes.use(authenticateToken);

clientsRoutes.get('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const clients = await ClientsService.getAll(authReq.organizationId!);
    res.json(clients);
  } catch (error: any) {
    console.error('Error getting clients:', error);
    res.status(500).json({ error: 'Error fetching clients' });
  }
});

clientsRoutes.get('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const client = await ClientsService.getById(id, authReq.organizationId!);
    if (!client) {
      return res.status(404).json({ error: 'Client not found' });
    }
    res.json(client);
  } catch (error: any) {
    console.error('Error getting client:', error);
    res.status(500).json({ error: 'Error fetching client' });
  }
});

clientsRoutes.post('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const client = await ClientsService.create(req.body, authReq.organizationId!);
    res.status(201).json(client);
  } catch (error: any) {
    console.error('Error creating client:', error);
    if (error.code === '23505') { // Unique violation
      return res.status(400).json({ error: 'Client already exists' });
    }
    res.status(500).json({ error: 'Error creating client' });
  }
});

clientsRoutes.put('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const client = await ClientsService.update(id, req.body, authReq.organizationId!);
    if (!client) {
      return res.status(404).json({ error: 'Client not found' });
    }
    res.json(client);
  } catch (error: any) {
    console.error('Error updating client:', error);
    res.status(500).json({ error: 'Error updating client' });
  }
});

clientsRoutes.get('/:id/can-delete', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const canDelete = await ClientsService.canDelete(id, authReq.organizationId!);
    res.json({ canDelete });
  } catch (error: any) {
    console.error('Error checking if client can be deleted:', error);
    res.status(500).json({ error: 'Error checking client deletion' });
  }
});

clientsRoutes.delete('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const deleted = await ClientsService.delete(id, authReq.organizationId!);
    if (!deleted) {
      return res.status(404).json({ error: 'Client not found' });
    }
    res.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting client:', error);
    res.status(500).json({ error: 'Error deleting client' });
  }
});

