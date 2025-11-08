import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth.middleware';
import { SuppliersService } from '../services/suppliers.service';
import { AuthRequest } from '../types/auth';

export const suppliersRoutes = Router();

suppliersRoutes.use(authenticateToken);

suppliersRoutes.get('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const suppliers = await SuppliersService.getAll(authReq.organizationId!);
    res.json(suppliers);
  } catch (error: any) {
    console.error('Error getting suppliers:', error);
    res.status(500).json({ error: 'Error fetching suppliers' });
  }
});

suppliersRoutes.get('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const supplier = await SuppliersService.getById(id, authReq.organizationId!);
    if (!supplier) {
      return res.status(404).json({ error: 'Supplier not found' });
    }
    res.json(supplier);
  } catch (error: any) {
    console.error('Error getting supplier:', error);
    res.status(500).json({ error: 'Error fetching supplier' });
  }
});

suppliersRoutes.post('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const supplier = await SuppliersService.create(req.body, authReq.organizationId!);
    res.status(201).json(supplier);
  } catch (error: any) {
    console.error('Error creating supplier:', error);
    res.status(500).json({ error: 'Error creating supplier' });
  }
});

suppliersRoutes.put('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const supplier = await SuppliersService.update(id, req.body, authReq.organizationId!);
    if (!supplier) {
      return res.status(404).json({ error: 'Supplier not found' });
    }
    res.json(supplier);
  } catch (error: any) {
    console.error('Error updating supplier:', error);
    res.status(500).json({ error: 'Error updating supplier' });
  }
});

suppliersRoutes.get('/:id/can-delete', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const canDelete = await SuppliersService.canDelete(id, authReq.organizationId!);
    res.json({ canDelete });
  } catch (error: any) {
    console.error('Error checking if supplier can be deleted:', error);
    res.status(500).json({ error: 'Error checking supplier deletion' });
  }
});

suppliersRoutes.delete('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const deleted = await SuppliersService.delete(id, authReq.organizationId!);
    if (!deleted) {
      return res.status(404).json({ error: 'Supplier not found' });
    }
    res.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting supplier:', error);
    res.status(500).json({ error: 'Error deleting supplier' });
  }
});

