import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth.middleware';
import { CategoriesService } from '../services/categories.service';
import { AuthRequest } from '../types/auth';

export const categoriesRoutes = Router();

categoriesRoutes.use(authenticateToken);

categoriesRoutes.get('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const categories = await CategoriesService.getAll(authReq.organizationId!);
    res.json(categories);
  } catch (error: any) {
    console.error('Error getting categories:', error);
    res.status(500).json({ error: 'Error fetching categories' });
  }
});

categoriesRoutes.get('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const category = await CategoriesService.getById(id, authReq.organizationId!);
    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }
    res.json(category);
  } catch (error: any) {
    console.error('Error getting category:', error);
    res.status(500).json({ error: 'Error fetching category' });
  }
});

categoriesRoutes.post('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const category = await CategoriesService.create(req.body, authReq.organizationId!);
    res.status(201).json(category);
  } catch (error: any) {
    console.error('Error creating category:', error);
    if (error.code === '23505') { // Unique violation
      return res.status(400).json({ error: 'Category with this name already exists' });
    }
    res.status(500).json({ error: 'Error creating category' });
  }
});

categoriesRoutes.put('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const category = await CategoriesService.update(id, req.body, authReq.organizationId!);
    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }
    res.json(category);
  } catch (error: any) {
    console.error('Error updating category:', error);
    if (error.code === '23505') { // Unique violation
      return res.status(400).json({ error: 'Category with this name already exists' });
    }
    res.status(500).json({ error: 'Error updating category' });
  }
});

categoriesRoutes.get('/:id/can-delete', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const canDelete = await CategoriesService.canDelete(id, authReq.organizationId!);
    res.json({ canDelete });
  } catch (error: any) {
    console.error('Error checking if category can be deleted:', error);
    res.status(500).json({ error: 'Error checking category deletion' });
  }
});

categoriesRoutes.delete('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const deleted = await CategoriesService.delete(id, authReq.organizationId!);
    if (!deleted) {
      return res.status(404).json({ error: 'Category not found' });
    }
    res.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting category:', error);
    res.status(500).json({ error: 'Error deleting category' });
  }
});

