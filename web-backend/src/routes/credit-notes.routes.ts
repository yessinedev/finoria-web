import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth.middleware';
import { CreditNotesService } from '../services/credit-notes.service';
import { AuthRequest } from '../types/auth';

export const creditNotesRoutes = Router();

creditNotesRoutes.use(authenticateToken);

creditNotesRoutes.get('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const creditNotes = await CreditNotesService.getAll(authReq.organizationId!);
    res.json(creditNotes);
  } catch (error: any) {
    console.error('Error getting credit notes:', error);
    res.status(500).json({ error: 'Error fetching credit notes' });
  }
});

creditNotesRoutes.get('/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const creditNote = await CreditNotesService.getById(id, authReq.organizationId!);
    if (!creditNote) {
      return res.status(404).json({ error: 'Credit note not found' });
    }
    res.json(creditNote);
  } catch (error: any) {
    console.error('Error getting credit note:', error);
    res.status(500).json({ error: 'Error fetching credit note' });
  }
});

creditNotesRoutes.get('/:id/items', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const items = await CreditNotesService.getItems(id, authReq.organizationId!);
    res.json(items);
  } catch (error: any) {
    console.error('Error getting credit note items:', error);
    res.status(500).json({ error: 'Error fetching credit note items' });
  }
});

creditNotesRoutes.post('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const creditNote = await CreditNotesService.create(req.body, authReq.organizationId!);
    res.status(201).json(creditNote);
  } catch (error: any) {
    console.error('Error creating credit note:', error);
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Credit note with this number already exists' });
    }
    res.status(500).json({ error: 'Error creating credit note' });
  }
});

creditNotesRoutes.post('/from-invoice/:invoiceId', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const invoiceId = parseInt(req.params.invoiceId);
    const { reason } = req.body;
    const creditNote = await CreditNotesService.generateFromInvoice(
      invoiceId,
      reason || '',
      authReq.organizationId!
    );
    res.status(201).json(creditNote);
  } catch (error: any) {
    console.error('Error generating credit note from invoice:', error);
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Error generating credit note from invoice' });
  }
});

creditNotesRoutes.patch('/:id/status', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const id = parseInt(req.params.id);
    const { status } = req.body;
    const creditNote = await CreditNotesService.updateStatus(
      id,
      status,
      authReq.organizationId!
    );
    if (!creditNote) {
      return res.status(404).json({ error: 'Credit note not found' });
    }
    res.json(creditNote);
  } catch (error: any) {
    console.error('Error updating credit note status:', error);
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Error updating credit note status' });
  }
});

