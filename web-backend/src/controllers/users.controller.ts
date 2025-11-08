import { Request, Response } from 'express';
import { UsersService, CreateUserData, UpdateUserData } from '../services/users.service';
import { AuthRequest } from '../types/auth';
import { z } from 'zod';

const createUserSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  roleId: z.number().int().positive().optional(),
  isActive: z.boolean().optional(),
});

const updateUserSchema = z.object({
  email: z.string().email('Invalid email address').optional(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  isActive: z.boolean().optional(),
});

const setUserRoleSchema = z.object({
  roleId: z.number().int().positive('Role ID is required'),
});

const resetPasswordSchema = z.object({
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export class UsersController {
  static async getAllUsers(req: Request, res: Response) {
    try {
      const authReq = req as AuthRequest;
      if (!authReq.organizationId) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      const users = await UsersService.getAllUsers(authReq.organizationId);
      res.json(users);
    } catch (error) {
      console.error('Error fetching users:', error);
      res.status(500).json({ error: 'Failed to fetch users' });
    }
  }

  static async getUserById(req: Request, res: Response) {
    try {
      const authReq = req as AuthRequest;
      const userId = parseInt(req.params.id);

      if (!authReq.organizationId) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      if (isNaN(userId)) {
        return res.status(400).json({ error: 'Invalid user ID' });
      }

      const user = await UsersService.getUserById(userId, authReq.organizationId);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json(user);
    } catch (error) {
      console.error('Error fetching user:', error);
      res.status(500).json({ error: 'Failed to fetch user' });
    }
  }

  static async createUser(req: Request, res: Response) {
    try {
      const authReq = req as AuthRequest;
      if (!authReq.organizationId) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      const validated = createUserSchema.parse(req.body);
      const userData: CreateUserData = {
        email: validated.email,
        password: validated.password,
        firstName: validated.firstName,
        lastName: validated.lastName,
        roleId: validated.roleId,
        isActive: validated.isActive,
      };

      const user = await UsersService.createUser(authReq.organizationId, userData);
      res.status(201).json(user);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      if (error instanceof Error && error.message.includes('already exists')) {
        return res.status(400).json({ error: error.message });
      }
      console.error('Error creating user:', error);
      res.status(500).json({ error: 'Failed to create user' });
    }
  }

  static async updateUser(req: Request, res: Response) {
    try {
      const authReq = req as AuthRequest;
      const userId = parseInt(req.params.id);

      if (!authReq.organizationId) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      if (isNaN(userId)) {
        return res.status(400).json({ error: 'Invalid user ID' });
      }

      const validated = updateUserSchema.parse(req.body);
      const userData: UpdateUserData = {
        email: validated.email,
        firstName: validated.firstName,
        lastName: validated.lastName,
        isActive: validated.isActive,
      };

      const user = await UsersService.updateUser(userId, authReq.organizationId, userData);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json(user);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      if (error instanceof Error && error.message.includes('already exists')) {
        return res.status(400).json({ error: error.message });
      }
      console.error('Error updating user:', error);
      res.status(500).json({ error: 'Failed to update user' });
    }
  }

  static async deleteUser(req: Request, res: Response) {
    try {
      const authReq = req as AuthRequest;
      const userId = parseInt(req.params.id);

      if (!authReq.organizationId) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      if (isNaN(userId)) {
        return res.status(400).json({ error: 'Invalid user ID' });
      }

      const deleted = await UsersService.deleteUser(userId, authReq.organizationId);
      if (!deleted) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json({ message: 'User deleted successfully' });
    } catch (error) {
      console.error('Error deleting user:', error);
      res.status(500).json({ error: 'Failed to delete user' });
    }
  }

  static async setUserRole(req: Request, res: Response) {
    try {
      const authReq = req as AuthRequest;
      const userId = parseInt(req.params.id);

      if (!authReq.organizationId) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      if (isNaN(userId)) {
        return res.status(400).json({ error: 'Invalid user ID' });
      }

      const validated = setUserRoleSchema.parse(req.body);
      await UsersService.setUserRole(userId, validated.roleId, authReq.organizationId);

      const user = await UsersService.getUserById(userId, authReq.organizationId);
      res.json(user);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      if (error instanceof Error) {
        return res.status(400).json({ error: error.message });
      }
      console.error('Error setting user role:', error);
      res.status(500).json({ error: 'Failed to set user role' });
    }
  }

  static async resetPassword(req: Request, res: Response) {
    try {
      const authReq = req as AuthRequest;
      const userId = parseInt(req.params.id);

      if (!authReq.organizationId) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      if (isNaN(userId)) {
        return res.status(400).json({ error: 'Invalid user ID' });
      }

      const validated = resetPasswordSchema.parse(req.body);
      await UsersService.resetUserPassword(userId, authReq.organizationId, validated.password);

      res.json({ message: 'Password reset successfully' });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      if (error instanceof Error) {
        return res.status(400).json({ error: error.message });
      }
      console.error('Error resetting password:', error);
      res.status(500).json({ error: 'Failed to reset password' });
    }
  }
}

