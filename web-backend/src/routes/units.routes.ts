import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth.middleware';
import { UnitsService } from '../services/units.service';
import { AuthRequest } from '../types/auth';

export const unitsRoutes = Router();

unitsRoutes.use(authenticateToken);

unitsRoutes.get('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const units = await UnitsService.getAll(authReq.organizationId!);
    res.json(units);
  } catch (error: any) {
    console.error('Error getting units:', error);
    res.status(500).json({ error: 'Error fetching units' });
  }
});

unitsRoutes.get('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const unit = await UnitsService.getById(id, authReq.organizationId!);
    if (!unit) {
      return res.status(404).json({ error: 'Unit not found' });
    }
    res.json(unit);
  } catch (error: any) {
    console.error('Error getting unit:', error);
    res.status(500).json({ error: 'Error fetching unit' });
  }
});

unitsRoutes.post('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const unit = await UnitsService.create(req.body, authReq.organizationId!);
    res.status(201).json(unit);
  } catch (error: any) {
    console.error('Error creating unit:', error);
    if (error.code === '23505') { // Unique violation
      return res.status(400).json({ error: 'Unit with this name already exists' });
    }
    res.status(500).json({ error: 'Error creating unit' });
  }
});

unitsRoutes.put('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const unit = await UnitsService.update(id, req.body, authReq.organizationId!);
    if (!unit) {
      return res.status(404).json({ error: 'Unit not found' });
    }
    res.json(unit);
  } catch (error: any) {
    console.error('Error updating unit:', error);
    if (error.code === '23505') { // Unique violation
      return res.status(400).json({ error: 'Unit with this name already exists' });
    }
    res.status(500).json({ error: 'Error updating unit' });
  }
});

unitsRoutes.get('/:id/can-delete', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const canDelete = await UnitsService.canDelete(id, authReq.organizationId!);
    res.json({ canDelete });
  } catch (error: any) {
    console.error('Error checking if unit can be deleted:', error);
    res.status(500).json({ error: 'Error checking unit deletion' });
  }
});

unitsRoutes.delete('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const deleted = await UnitsService.delete(id, authReq.organizationId!);
    if (!deleted) {
      return res.status(404).json({ error: 'Unit not found' });
    }
    res.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting unit:', error);
    res.status(500).json({ error: 'Error deleting unit' });
  }
});

