import { Request, Response } from 'express';
import { RolesService } from '../services/roles.service';
import { AuthRequest } from '../types/auth';
import { z } from 'zod';

const createRoleSchema = z.object({
  name: z.string().min(1, 'Role name is required'),
  description: z.string().optional(),
  permissionIds: z.array(z.number()).optional(),
});

const updateRoleSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
  permissionIds: z.array(z.number()).optional(),
});

export class RolesController {
  static async getAllPermissions(req: Request, res: Response) {
    try {
      const permissions = await RolesService.getAllPermissions();
      res.json(permissions);
    } catch (error) {
      console.error('Error fetching permissions:', error);
      res.status(500).json({ error: 'Failed to fetch permissions' });
    }
  }

  static async getAllRoles(req: Request, res: Response) {
    try {
      const authReq = req as AuthRequest;
      if (!authReq.organizationId) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      const roles = await RolesService.getAllRoles(authReq.organizationId);
      res.json(roles);
    } catch (error) {
      console.error('Error fetching roles:', error);
      res.status(500).json({ error: 'Failed to fetch roles' });
    }
  }

  static async getRoleById(req: Request, res: Response) {
    try {
      const authReq = req as AuthRequest;
      const roleId = parseInt(req.params.id);

      if (!authReq.organizationId) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      const role = await RolesService.getRoleWithPermissions(roleId, authReq.organizationId);
      if (!role) {
        return res.status(404).json({ error: 'Role not found' });
      }

      res.json(role);
    } catch (error) {
      console.error('Error fetching role:', error);
      res.status(500).json({ error: 'Failed to fetch role' });
    }
  }

  static async createRole(req: Request, res: Response) {
    try {
      const authReq = req as AuthRequest;
      if (!authReq.organizationId) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      const validated = createRoleSchema.parse(req.body);
      
      let role;
      try {
        role = await RolesService.createRole(
          authReq.organizationId,
          validated.name,
          validated.description
        );
      } catch (error) {
        if (error instanceof Error && error.message.includes('already exists')) {
          return res.status(400).json({ error: error.message });
        }
        throw error;
      }

      // Assign permissions if provided
      if (validated.permissionIds && validated.permissionIds.length > 0) {
        await RolesService.setRolePermissions(role.id, validated.permissionIds);
      }

      const roleWithPermissions = await RolesService.getRoleWithPermissions(
        role.id,
        authReq.organizationId
      );

      res.status(201).json(roleWithPermissions);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      console.error('Error creating role:', error);
      res.status(500).json({ error: 'Failed to create role' });
    }
  }

  static async updateRole(req: Request, res: Response) {
    try {
      const authReq = req as AuthRequest;
      const roleId = parseInt(req.params.id);

      if (!authReq.organizationId) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      const validated = updateRoleSchema.parse(req.body);
      
      let role;
      try {
        role = await RolesService.updateRole(
          roleId,
          authReq.organizationId,
          validated.name,
          validated.description
        );
      } catch (error) {
        if (error instanceof Error && error.message.includes('already exists')) {
          return res.status(400).json({ error: error.message });
        }
        throw error;
      }

      if (!role) {
        return res.status(404).json({ error: 'Role not found or cannot be updated' });
      }

      // Update permissions if provided
      if (validated.permissionIds !== undefined) {
        await RolesService.setRolePermissions(role.id, validated.permissionIds);
      }

      const roleWithPermissions = await RolesService.getRoleWithPermissions(
        role.id,
        authReq.organizationId
      );

      res.json(roleWithPermissions);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      console.error('Error updating role:', error);
      res.status(500).json({ error: 'Failed to update role' });
    }
  }

  static async deleteRole(req: Request, res: Response) {
    try {
      const authReq = req as AuthRequest;
      const roleId = parseInt(req.params.id);

      if (!authReq.organizationId) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      const deleted = await RolesService.deleteRole(roleId, authReq.organizationId);
      if (!deleted) {
        return res.status(404).json({ error: 'Role not found or cannot be deleted' });
      }

      res.json({ message: 'Role deleted successfully' });
    } catch (error) {
      console.error('Error deleting role:', error);
      res.status(500).json({ error: 'Failed to delete role' });
    }
  }

  static async getRolePermissions(req: Request, res: Response) {
    try {
      const authReq = req as AuthRequest;
      const roleId = parseInt(req.params.id);

      if (!authReq.organizationId) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      const role = await RolesService.getRoleWithPermissions(roleId, authReq.organizationId);
      if (!role) {
        return res.status(404).json({ error: 'Role not found' });
      }

      res.json(role.permissions || []);
    } catch (error) {
      console.error('Error fetching role permissions:', error);
      res.status(500).json({ error: 'Failed to fetch role permissions' });
    }
  }

  static async setRolePermissions(req: Request, res: Response) {
    try {
      const authReq = req as AuthRequest;
      const roleId = parseInt(req.params.id);
      const { permissionIds } = req.body;

      if (!authReq.organizationId) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      if (!Array.isArray(permissionIds)) {
        return res.status(400).json({ error: 'permissionIds must be an array' });
      }

      await RolesService.setRolePermissions(roleId, permissionIds);

      const role = await RolesService.getRoleWithPermissions(roleId, authReq.organizationId);
      res.json(role);
    } catch (error) {
      console.error('Error setting role permissions:', error);
      res.status(500).json({ error: 'Failed to set role permissions' });
    }
  }

  static async createPermission(req: Request, res: Response) {
    try {
      const validated = z.object({
        name: z.string().min(1, 'Permission name is required'),
        resource: z.string().min(1, 'Resource is required'),
        action: z.string().min(1, 'Action is required'),
        description: z.string().optional(),
      }).parse(req.body);

      const permission = await RolesService.createPermission(validated);
      res.status(201).json(permission);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      if (error instanceof Error) {
        if (error.message.includes('already exists') || error.message.includes('duplicate key')) {
          return res.status(400).json({ error: error.message });
        }
      }
      console.error('Error creating permission:', error);
      res.status(500).json({ error: 'Failed to create permission' });
    }
  }

  static async updatePermission(req: Request, res: Response) {
    try {
      const permissionId = parseInt(req.params.id);
      if (isNaN(permissionId)) {
        return res.status(400).json({ error: 'Invalid permission ID' });
      }

      const validated = z.object({
        name: z.string().min(1).optional(),
        resource: z.string().min(1).optional(),
        action: z.string().min(1).optional(),
        description: z.string().optional(),
      }).parse(req.body);

      const permission = await RolesService.updatePermission(permissionId, validated);
      if (!permission) {
        return res.status(404).json({ error: 'Permission not found' });
      }

      res.json(permission);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      console.error('Error updating permission:', error);
      res.status(500).json({ error: 'Failed to update permission' });
    }
  }

  static async deletePermission(req: Request, res: Response) {
    try {
      const permissionId = parseInt(req.params.id);
      if (isNaN(permissionId)) {
        return res.status(400).json({ error: 'Invalid permission ID' });
      }

      const deleted = await RolesService.deletePermission(permissionId);
      if (!deleted) {
        return res.status(404).json({ error: 'Permission not found' });
      }

      res.json({ message: 'Permission deleted successfully' });
    } catch (error) {
      if (error instanceof Error && error.message.includes('in use')) {
        return res.status(400).json({ error: error.message });
      }
      console.error('Error deleting permission:', error);
      res.status(500).json({ error: 'Failed to delete permission' });
    }
  }
}

