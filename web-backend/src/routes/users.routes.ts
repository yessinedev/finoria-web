import { Router } from 'express';
import { UsersController } from '../controllers/users.controller';
import { authenticateToken, requirePermission } from '../middleware/auth.middleware';

const router = Router();

// All routes require authentication
router.use(authenticateToken);

// Get all users (requires users.read permission)
router.get('/', requirePermission('users.read'), UsersController.getAllUsers);

// Get user by ID (requires users.read permission)
router.get('/:id', requirePermission('users.read'), UsersController.getUserById);

// Create user (requires users.create permission)
router.post('/', requirePermission('users.create'), UsersController.createUser);

// Update user (requires users.update permission)
router.put('/:id', requirePermission('users.update'), UsersController.updateUser);

// Delete user (requires users.delete permission)
router.delete('/:id', requirePermission('users.delete'), UsersController.deleteUser);

// Set user role (requires users.update permission)
router.put('/:id/role', requirePermission('users.update'), UsersController.setUserRole);

// Reset user password (requires users.update permission)
router.post('/:id/reset-password', requirePermission('users.update'), UsersController.resetPassword);

export default router;

