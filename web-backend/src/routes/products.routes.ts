import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth.middleware';
import { ProductsService } from '../services/products.service';
import { AuthRequest } from '../types/auth';

export const productsRoutes = Router();

productsRoutes.use(authenticateToken);

productsRoutes.get('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const products = await ProductsService.getAll(authReq.organizationId!);
    res.json(products);
  } catch (error: any) {
    console.error('Error getting products:', error);
    res.status(500).json({ error: 'Error fetching products' });
  }
});

productsRoutes.get('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const product = await ProductsService.getById(id, authReq.organizationId!);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json(product);
  } catch (error: any) {
    console.error('Error getting product:', error);
    res.status(500).json({ error: 'Error fetching product' });
  }
});

productsRoutes.post('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const product = await ProductsService.create(req.body, authReq.organizationId!);
    res.status(201).json(product);
  } catch (error: any) {
    console.error('Error creating product:', error);
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Product with this name already exists' });
    }
    res.status(500).json({ error: 'Error creating product' });
  }
});

productsRoutes.put('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const product = await ProductsService.update(id, req.body, authReq.organizationId!);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json(product);
  } catch (error: any) {
    console.error('Error updating product:', error);
    res.status(500).json({ error: 'Error updating product' });
  }
});

productsRoutes.get('/:id/stock', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const stock = await ProductsService.getStock(id, authReq.organizationId!);
    res.json({ stock });
  } catch (error: any) {
    console.error('Error getting product stock:', error);
    res.status(500).json({ error: 'Error fetching product stock' });
  }
});

productsRoutes.post('/:id/check-stock', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const { quantity } = req.body;
    const result = await ProductsService.checkStock(id, quantity, authReq.organizationId!);
    res.json(result);
  } catch (error: any) {
    console.error('Error checking product stock:', error);
    res.status(500).json({ error: 'Error checking product stock' });
  }
});

productsRoutes.put('/:id/stock', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const { stock } = req.body;
    const product = await ProductsService.updateStock(id, stock, authReq.organizationId!);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json(product);
  } catch (error: any) {
    console.error('Error updating product stock:', error);
    res.status(500).json({ error: 'Error updating product stock' });
  }
});

productsRoutes.get('/:id/can-delete', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const canDelete = await ProductsService.canDelete(id, authReq.organizationId!);
    res.json({ canDelete });
  } catch (error: any) {
    console.error('Error checking if product can be deleted:', error);
    res.status(500).json({ error: 'Error checking product deletion' });
  }
});

productsRoutes.delete('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const deleted = await ProductsService.delete(id, authReq.organizationId!);
    if (!deleted) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting product:', error);
    res.status(500).json({ error: 'Error deleting product' });
  }
});

