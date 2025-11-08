import { Router } from 'express';
import { RolesController } from '../controllers/roles.controller';
import { authenticateToken, requirePermission } from '../middleware/auth.middleware';

const router = Router();

// All routes require authentication
router.use(authenticateToken);

// Permissions
router.get('/permissions', RolesController.getAllPermissions);

// Roles
router.get('/', RolesController.getAllRoles);
router.get('/:id', RolesController.getRoleById);
router.post('/', requirePermission('roles.create'), RolesController.createRole);
router.put('/:id', requirePermission('roles.update'), RolesController.updateRole);
router.delete('/:id', requirePermission('roles.delete'), RolesController.deleteRole);

// Role permissions
router.get('/:id/permissions', RolesController.getRolePermissions);
router.put('/:id/permissions', requirePermission('roles.update'), RolesController.setRolePermissions);

// Permission management
router.post('/permissions', requirePermission('roles.create'), RolesController.createPermission);
router.put('/permissions/:id', requirePermission('roles.update'), RolesController.updatePermission);
router.delete('/permissions/:id', requirePermission('roles.delete'), RolesController.deletePermission);

export default router;

