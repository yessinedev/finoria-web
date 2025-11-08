import { Router } from 'express';
import { AuthController } from '../auth/auth.controller';
import { authenticateToken } from '../middleware/auth.middleware';

export const authRoutes = Router();

authRoutes.post('/signup', AuthController.signup);
authRoutes.post('/login', AuthController.login);
authRoutes.get('/me', authenticateToken, AuthController.me);

