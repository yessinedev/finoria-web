import { pool } from '../config/database';
import { AuthService } from '../auth/auth.service';
import { RolesService } from './roles.service';

export interface User {
  id: number;
  organization_id: number;
  email: string;
  first_name?: string;
  last_name?: string;
  role?: string; // Legacy role field
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
  assigned_role?: {
    id: number;
    name: string;
    description?: string;
  };
}

export interface CreateUserData {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  roleId?: number;
  isActive?: boolean;
}

export interface UpdateUserData {
  email?: string;
  firstName?: string;
  lastName?: string;
  isActive?: boolean;
}

export class UsersService {
  static async getAllUsers(organizationId: number): Promise<User[]> {
    const result = await pool.query(
      `SELECT 
        u.id,
        u.organization_id,
        u.email,
        u.first_name,
        u.last_name,
        u.role,
        u.is_active,
        u.created_at,
        u.updated_at,
        r.id as role_id,
        r.name as role_name,
        r.description as role_description
      FROM users u
      LEFT JOIN user_roles ur ON u.id = ur.user_id
      LEFT JOIN roles r ON ur.role_id = r.id AND (r.organization_id = $1 OR r.organization_id IS NULL)
      WHERE u.organization_id = $1
      ORDER BY u.created_at DESC`,
      [organizationId]
    );

    // Group users and their roles
    const userMap = new Map<number, User>();
    
    result.rows.forEach((row: any) => {
      if (!userMap.has(row.id)) {
        userMap.set(row.id, {
          id: row.id,
          organization_id: row.organization_id,
          email: row.email,
          first_name: row.first_name,
          last_name: row.last_name,
          role: row.role,
          is_active: row.is_active,
          created_at: row.created_at,
          updated_at: row.updated_at,
          assigned_role: row.role_id ? {
            id: row.role_id,
            name: row.role_name,
            description: row.role_description,
          } : undefined,
        });
      }
    });

    return Array.from(userMap.values());
  }

  static async getUserById(id: number, organizationId: number): Promise<User | null> {
    const result = await pool.query(
      `SELECT 
        u.id,
        u.organization_id,
        u.email,
        u.first_name,
        u.last_name,
        u.role,
        u.is_active,
        u.created_at,
        u.updated_at,
        r.id as role_id,
        r.name as role_name,
        r.description as role_description
      FROM users u
      LEFT JOIN user_roles ur ON u.id = ur.user_id
      LEFT JOIN roles r ON ur.role_id = r.id AND (r.organization_id = $2 OR r.organization_id IS NULL)
      WHERE u.id = $1 AND u.organization_id = $2
      LIMIT 1`,
      [id, organizationId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const row = result.rows[0];
    return {
      id: row.id,
      organization_id: row.organization_id,
      email: row.email,
      first_name: row.first_name,
      last_name: row.last_name,
      role: row.role,
      is_active: row.is_active,
      created_at: row.created_at,
      updated_at: row.updated_at,
      assigned_role: row.role_id ? {
        id: row.role_id,
        name: row.role_name,
        description: row.role_description,
      } : undefined,
    };
  }

  static async getUserWithRole(userId: number, organizationId: number): Promise<User | null> {
    return this.getUserById(userId, organizationId);
  }

  static async createUser(organizationId: number, data: CreateUserData): Promise<User> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Check if email already exists in organization
      const existingUser = await AuthService.findUserByEmail(data.email, organizationId);
      if (existingUser) {
        throw new Error('Email already exists in this organization');
      }

      // Hash password
      const passwordHash = await AuthService.hashPassword(data.password);

      // Create user
      const userResult = await client.query(
        `INSERT INTO users (organization_id, email, password_hash, first_name, last_name, is_active)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, organization_id, email, first_name, last_name, role, is_active, created_at, updated_at`,
        [
          organizationId,
          data.email,
          passwordHash,
          data.firstName || null,
          data.lastName || null,
          data.isActive !== undefined ? data.isActive : true,
        ]
      );

      const user = userResult.rows[0];

      // Assign role if provided
      if (data.roleId) {
        // Verify role belongs to organization
        const role = await RolesService.getRoleById(data.roleId, organizationId);
        if (!role) {
          throw new Error('Role not found or does not belong to organization');
        }
        await this.setUserRole(user.id, data.roleId, organizationId, client);
      }

      await client.query('COMMIT');

      // Get user with role
      const userWithRole = await this.getUserById(user.id, organizationId);
      return userWithRole!;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async updateUser(
    id: number,
    organizationId: number,
    data: UpdateUserData
  ): Promise<User | null> {
    const updates: string[] = [];
    const params: any[] = [id, organizationId];
    let paramIndex = 3;

    if (data.email !== undefined) {
      // Check if email already exists for another user
      const existingUser = await AuthService.findUserByEmail(data.email, organizationId);
      if (existingUser && existingUser.id !== id) {
        throw new Error('Email already exists in this organization');
      }
      updates.push(`email = $${paramIndex++}`);
      params.push(data.email);
    }

    if (data.firstName !== undefined) {
      updates.push(`first_name = $${paramIndex++}`);
      params.push(data.firstName || null);
    }

    if (data.lastName !== undefined) {
      updates.push(`last_name = $${paramIndex++}`);
      params.push(data.lastName || null);
    }

    if (data.isActive !== undefined) {
      updates.push(`is_active = $${paramIndex++}`);
      params.push(data.isActive);
    }

    if (updates.length === 0) {
      return this.getUserById(id, organizationId);
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);

    const result = await pool.query(
      `UPDATE users 
       SET ${updates.join(', ')}
       WHERE id = $1 AND organization_id = $2
       RETURNING id, organization_id, email, first_name, last_name, role, is_active, created_at, updated_at`,
      params
    );

    if (result.rows.length === 0) {
      return null;
    }

    return this.getUserById(id, organizationId);
  }

  static async deleteUser(id: number, organizationId: number): Promise<boolean> {
    // Soft delete by setting is_active to false
    const result = await pool.query(
      `UPDATE users 
       SET is_active = false, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND organization_id = $2`,
      [id, organizationId]
    );
    return result.rowCount > 0;
  }

  static async setUserRole(
    userId: number,
    roleId: number,
    organizationId: number,
    client?: any
  ): Promise<void> {
    const query = client?.query.bind(client) || pool.query.bind(pool);

    // Verify user belongs to organization
    // If client is provided (transaction context), use it to verify user
    if (client) {
      const userResult = await client.query(
        'SELECT id FROM users WHERE id = $1 AND organization_id = $2',
        [userId, organizationId]
      );
      if (userResult.rows.length === 0) {
        throw new Error('User not found or does not belong to organization');
      }
    } else {
      const user = await AuthService.findUserById(userId, organizationId);
      if (!user) {
        throw new Error('User not found or does not belong to organization');
      }
    }

    // Verify role belongs to organization
    const role = await RolesService.getRoleById(roleId, organizationId);
    if (!role) {
      throw new Error('Role not found or does not belong to organization');
    }

    // Remove all existing roles (enforce single role)
    await query('DELETE FROM user_roles WHERE user_id = $1', [userId]);

    // Assign the new role
    await query(
      `INSERT INTO user_roles (user_id, role_id)
       VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [userId, roleId]
    );
  }

  static async resetUserPassword(
    userId: number,
    organizationId: number,
    newPassword: string
  ): Promise<void> {
    // Verify user belongs to organization
    const user = await AuthService.findUserById(userId, organizationId);
    if (!user) {
      throw new Error('User not found or does not belong to organization');
    }

    // Hash new password
    const passwordHash = await AuthService.hashPassword(newPassword);

    // Update password
    await pool.query(
      `UPDATE users 
       SET password_hash = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND organization_id = $3`,
      [passwordHash, userId, organizationId]
    );
  }
}

