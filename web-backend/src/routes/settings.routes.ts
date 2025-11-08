import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth.middleware';
import { SettingsService } from '../services/settings.service';
import { AuthRequest } from '../types/auth';

export const settingsRoutes = Router();

settingsRoutes.use(authenticateToken);

settingsRoutes.get('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const settings = await SettingsService.get(authReq.organizationId!);
    res.json(settings);
  } catch (error: any) {
    console.error('Error getting settings:', error);
    res.status(500).json({ error: 'Error fetching settings' });
  }
});

settingsRoutes.post('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const settings = await SettingsService.create(req.body, authReq.organizationId!);
    res.status(201).json(settings);
  } catch (error: any) {
    console.error('Error creating settings:', error);
    if (error.message.includes('already exist')) {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Error creating settings' });
  }
});

settingsRoutes.put('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const settings = await SettingsService.update(id, req.body, authReq.organizationId!);
    if (!settings) {
      return res.status(404).json({ error: 'Settings not found' });
    }
    res.json(settings);
  } catch (error: any) {
    console.error('Error updating settings:', error);
    res.status(500).json({ error: 'Error updating settings' });
  }
});

