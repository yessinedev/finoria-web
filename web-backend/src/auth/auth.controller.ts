import { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { SeedService } from '../services/seed.service';
import { RolesService } from '../services/roles.service';
import { z } from 'zod';

const signupSchema = z.object({
  organizationName: z.string().min(1, 'Organization name is required'),
  organizationSlug: z.string().min(1, 'Organization slug is required').regex(/^[a-z0-9-]+$/, 'Slug must contain only lowercase letters, numbers, and hyphens'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
  organizationSlug: z.string().optional(),
});

export class AuthController {
  static async signup(req: Request, res: Response) {
    try {
      const validated = signupSchema.parse(req.body);

      // Check if organization slug already exists
      const existingOrg = await AuthService.findOrganizationBySlug(validated.organizationSlug);
      if (existingOrg) {
        return res.status(400).json({ error: 'Organization slug already exists' });
      }

      // Check if user email already exists
      const existingUser = await AuthService.findUserByEmail(validated.email);
      if (existingUser) {
        return res.status(400).json({ error: 'Email already registered' });
      }

      // Create organization
      const organization = await AuthService.createOrganization(
        validated.organizationName,
        validated.organizationSlug
      );

      // Seed default data for the organization
      await SeedService.seedDefaultData(organization.id);

      // Create user as owner
      const user = await AuthService.createUser(
        organization.id,
        validated.email,
        validated.password,
        validated.firstName,
        validated.lastName,
        'owner'
      );

      // Assign Owner role to the user
      const ownerRoles = await RolesService.getAllRoles(organization.id);
      const owner = ownerRoles.find(r => r.name === 'Owner');
      if (owner) {
        await RolesService.assignRoleToUser(user.id, owner.id);
      }

      // Get user roles and permissions
      const userRoles = await RolesService.getUserRoles(user.id, organization.id);
      const userPermissions = await RolesService.getUserPermissions(user.id, organization.id);

      // Generate token
      const token = AuthService.generateToken({
        userId: user.id,
        organizationId: organization.id,
        email: user.email,
        role: user.role,
      });

      res.status(201).json({
        token,
        user: {
          id: user.id,
          email: user.email,
          firstName: user.first_name,
          lastName: user.last_name,
          role: user.role,
          roles: userRoles,
          permissions: userPermissions.map(p => p.name),
        },
        organization: {
          id: organization.id,
          name: organization.name,
          slug: organization.slug,
        },
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      console.error('Signup error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  static async login(req: Request, res: Response) {
    try {
      const validated = loginSchema.parse(req.body);

      // Find user by email
      let user = await AuthService.findUserByEmail(validated.email);

      // If organization slug provided, filter by it
      if (validated.organizationSlug) {
        const org = await AuthService.findOrganizationBySlug(validated.organizationSlug);
        if (!org) {
          return res.status(404).json({ error: 'Organization not found' });
        }
        user = await AuthService.findUserByEmail(validated.email, org.id);
      }

      if (!user) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      if (!user.is_active) {
        return res.status(403).json({ error: 'User account is inactive' });
      }

      // Verify password
      const isValidPassword = await AuthService.comparePassword(
        validated.password,
        user.password_hash
      );

      if (!isValidPassword) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      // Get organization
      const organization = await AuthService.findOrganizationById(user.organization_id);
      if (!organization) {
        return res.status(404).json({ error: 'Organization not found' });
      }

      // Get user roles and permissions
      const userRoles = await RolesService.getUserRoles(user.id, organization.id);
      const userPermissions = await RolesService.getUserPermissions(user.id, organization.id);

      // Generate token
      const token = AuthService.generateToken({
        userId: user.id,
        organizationId: user.organization_id,
        email: user.email,
        role: user.role,
      });

      res.json({
        token,
        user: {
          id: user.id,
          email: user.email,
          firstName: user.first_name,
          lastName: user.last_name,
          role: user.role,
          roles: userRoles,
          permissions: userPermissions.map(p => p.name),
        },
        organization: {
          id: organization.id,
          name: organization.name,
          slug: organization.slug,
        },
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      console.error('Login error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  static async me(req: Request, res: Response) {
    try {
      const authReq = req as any;
      if (!authReq.user) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      const user = await AuthService.findUserById(authReq.user.userId, authReq.user.organizationId);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      const organization = await AuthService.findOrganizationById(user.organization_id);
      if (!organization) {
        return res.status(404).json({ error: 'Organization not found' });
      }

      // Get user roles and permissions
      const userRoles = await RolesService.getUserRoles(user.id, organization.id);
      const userPermissions = await RolesService.getUserPermissions(user.id, organization.id);

      res.json({
        user: {
          id: user.id,
          email: user.email,
          firstName: user.first_name,
          lastName: user.last_name,
          role: user.role,
          roles: userRoles,
          permissions: userPermissions.map(p => p.name),
        },
        organization: {
          id: organization.id,
          name: organization.name,
          slug: organization.slug,
        },
      });
    } catch (error) {
      console.error('Me error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
}

