import { pool } from '../config/database';

export interface Permission {
  id: number;
  name: string;
  resource: string;
  action: string;
  description?: string;
}

export interface Role {
  id: number;
  organization_id?: number;
  name: string;
  description?: string;
  is_system: boolean;
  permissions?: Permission[];
  created_at: Date;
  updated_at: Date;
}

export interface UserRole {
  user_id: number;
  role_id: number;
}

export class RolesService {
  // Permissions
  static async getAllPermissions(): Promise<Permission[]> {
    const result = await pool.query('SELECT * FROM permissions ORDER BY resource, action');
    return result.rows;
  }

  static async getPermissionById(id: number): Promise<Permission | null> {
    const result = await pool.query('SELECT * FROM permissions WHERE id = $1', [id]);
    return result.rows[0] || null;
  }

  static async getPermissionByName(name: string): Promise<Permission | null> {
    const result = await pool.query('SELECT * FROM permissions WHERE name = $1', [name]);
    return result.rows[0] || null;
  }

  static async createPermission(data: {
    name: string;
    resource: string;
    action: string;
    description?: string;
  }): Promise<Permission> {
    // Check if permission with same resource and action already exists
    const existing = await pool.query(
      'SELECT * FROM permissions WHERE resource = $1 AND action = $2',
      [data.resource, data.action]
    );
    
    if (existing.rows.length > 0) {
      throw new Error('Permission with this resource and action already exists');
    }

    const result = await pool.query(
      `INSERT INTO permissions (name, resource, action, description)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [data.name, data.resource, data.action, data.description || null]
    );
    return result.rows[0];
  }

  static async updatePermission(
    id: number,
    data: {
      name?: string;
      resource?: string;
      action?: string;
      description?: string;
    }
  ): Promise<Permission | null> {
    const updates: string[] = [];
    const params: any[] = [id];
    let paramIndex = 2;

    if (data.name !== undefined) {
      updates.push(`name = $${paramIndex++}`);
      params.push(data.name);
    }
    if (data.resource !== undefined) {
      updates.push(`resource = $${paramIndex++}`);
      params.push(data.resource);
    }
    if (data.action !== undefined) {
      updates.push(`action = $${paramIndex++}`);
      params.push(data.action);
    }
    if (data.description !== undefined) {
      updates.push(`description = $${paramIndex++}`);
      params.push(data.description || null);
    }

    if (updates.length === 0) {
      return this.getPermissionById(id);
    }

    const result = await pool.query(
      `UPDATE permissions 
       SET ${updates.join(', ')}
       WHERE id = $1
       RETURNING *`,
      params
    );

    return result.rows[0] || null;
  }

  static async deletePermission(id: number): Promise<boolean> {
    // Check if permission is in use by any roles
    const inUseResult = await pool.query(
      'SELECT 1 FROM role_permissions WHERE permission_id = $1 LIMIT 1',
      [id]
    );

    if (inUseResult.rows.length > 0) {
      throw new Error('Permission is in use by one or more roles and cannot be deleted');
    }

    const result = await pool.query('DELETE FROM permissions WHERE id = $1', [id]);
    return result.rowCount > 0;
  }

  // Roles
  static async getAllRoles(organizationId: number): Promise<Role[]> {
    const result = await pool.query(
      `SELECT * FROM roles 
       WHERE organization_id = $1 OR organization_id IS NULL
       ORDER BY is_system DESC, name`,
      [organizationId]
    );
    return result.rows;
  }

  static async getRoleById(id: number, organizationId?: number): Promise<Role | null> {
    let query = 'SELECT * FROM roles WHERE id = $1';
    const params: any[] = [id];
    
    if (organizationId) {
      query += ' AND (organization_id = $2 OR organization_id IS NULL)';
      params.push(organizationId);
    }
    
    const result = await pool.query(query, params);
    return result.rows[0] || null;
  }

  static async getRoleWithPermissions(id: number, organizationId?: number): Promise<Role | null> {
    const role = await this.getRoleById(id, organizationId);
    if (!role) return null;

    const permissionsResult = await pool.query(
      `SELECT p.* FROM permissions p
       INNER JOIN role_permissions rp ON p.id = rp.permission_id
       WHERE rp.role_id = $1
       ORDER BY p.resource, p.action`,
      [id]
    );

    role.permissions = permissionsResult.rows;
    return role;
  }

  static async createRole(
    organizationId: number | null,
    name: string,
    description?: string,
    isSystem: boolean = false
  ): Promise<Role> {
    // Check if role with same name already exists in organization
    const existing = await pool.query(
      'SELECT * FROM roles WHERE organization_id = $1 AND name = $2',
      [organizationId, name]
    );
    
    if (existing.rows.length > 0) {
      throw new Error('Role with this name already exists in this organization');
    }

    const result = await pool.query(
      `INSERT INTO roles (organization_id, name, description, is_system)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [organizationId, name, description || null, isSystem]
    );
    return result.rows[0];
  }

  static async updateRole(
    id: number,
    organizationId: number,
    name?: string,
    description?: string
  ): Promise<Role | null> {
    // If name is being updated, check for duplicates
    if (name !== undefined) {
      const existing = await pool.query(
        'SELECT * FROM roles WHERE organization_id = $1 AND name = $2 AND id != $3',
        [organizationId, name, id]
      );
      
      if (existing.rows.length > 0) {
        throw new Error('Role with this name already exists in this organization');
      }
    }

    const updates: string[] = [];
    const params: any[] = [id, organizationId];
    let paramIndex = 3;

    if (name !== undefined) {
      updates.push(`name = $${paramIndex++}`);
      params.push(name);
    }
    if (description !== undefined) {
      updates.push(`description = $${paramIndex++}`);
      params.push(description);
    }

    if (updates.length === 0) {
      return this.getRoleById(id, organizationId);
    }

    updates.push(`updated_at = current_timestamp`);

    const result = await pool.query(
      `UPDATE roles 
       SET ${updates.join(', ')}
       WHERE id = $1 AND (organization_id = $2 OR organization_id IS NULL) AND is_system = false
       RETURNING *`,
      params
    );

    return result.rows[0] || null;
  }

  static async deleteRole(id: number, organizationId: number): Promise<boolean> {
    const result = await pool.query(
      `DELETE FROM roles 
       WHERE id = $1 AND organization_id = $2 AND is_system = false`,
      [id, organizationId]
    );
    return result.rowCount > 0;
  }

  // Role Permissions
  static async assignPermissionToRole(roleId: number, permissionId: number): Promise<void> {
    await pool.query(
      `INSERT INTO role_permissions (role_id, permission_id)
       VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [roleId, permissionId]
    );
  }

  static async removePermissionFromRole(roleId: number, permissionId: number): Promise<void> {
    await pool.query(
      `DELETE FROM role_permissions 
       WHERE role_id = $1 AND permission_id = $2`,
      [roleId, permissionId]
    );
  }

  static async setRolePermissions(roleId: number, permissionIds: number[]): Promise<void> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Remove all existing permissions
      await client.query('DELETE FROM role_permissions WHERE role_id = $1', [roleId]);

      // Add new permissions
      if (permissionIds.length > 0) {
        const values = permissionIds.map((_, index) => `($1, $${index + 2})`).join(', ');
        const params = [roleId, ...permissionIds];
        await client.query(
          `INSERT INTO role_permissions (role_id, permission_id) VALUES ${values}`,
          params
        );
      }

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // User Roles
  static async getUserRoles(userId: number, organizationId: number): Promise<Role[]> {
    const result = await pool.query(
      `SELECT r.* FROM roles r
       INNER JOIN user_roles ur ON r.id = ur.role_id
       WHERE ur.user_id = $1 AND (r.organization_id = $2 OR r.organization_id IS NULL)
       ORDER BY r.is_system DESC, r.name`,
      [userId, organizationId]
    );
    return result.rows;
  }

  static async getUserPermissions(userId: number, organizationId: number): Promise<Permission[]> {
    const result = await pool.query(
      `SELECT DISTINCT p.* FROM permissions p
       INNER JOIN role_permissions rp ON p.id = rp.permission_id
       INNER JOIN user_roles ur ON rp.role_id = ur.role_id
       INNER JOIN roles r ON ur.role_id = r.id
       WHERE ur.user_id = $1 AND (r.organization_id = $2 OR r.organization_id IS NULL)
       ORDER BY p.resource, p.action`,
      [userId, organizationId]
    );
    return result.rows;
  }

  static async assignRoleToUser(userId: number, roleId: number): Promise<void> {
    await pool.query(
      `INSERT INTO user_roles (user_id, role_id)
       VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [userId, roleId]
    );
  }

  static async removeRoleFromUser(userId: number, roleId: number): Promise<void> {
    await pool.query(
      `DELETE FROM user_roles 
       WHERE user_id = $1 AND role_id = $2`,
      [userId, roleId]
    );
  }

  static async setUserRoles(userId: number, roleIds: number[]): Promise<void> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Remove all existing roles
      await client.query('DELETE FROM user_roles WHERE user_id = $1', [userId]);

      // Add new roles
      if (roleIds.length > 0) {
        const values = roleIds.map((_, index) => `($1, $${index + 2})`).join(', ');
        const params = [userId, ...roleIds];
        await client.query(
          `INSERT INTO user_roles (user_id, role_id) VALUES ${values}`,
          params
        );
      }

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async userHasPermission(
    userId: number,
    organizationId: number,
    permissionName: string
  ): Promise<boolean> {
    const result = await pool.query(
      `SELECT 1 FROM permissions p
       INNER JOIN role_permissions rp ON p.id = rp.permission_id
       INNER JOIN user_roles ur ON rp.role_id = ur.role_id
       INNER JOIN roles r ON ur.role_id = r.id
       WHERE ur.user_id = $1 
         AND (r.organization_id = $2 OR r.organization_id IS NULL)
         AND p.name = $3
       LIMIT 1`,
      [userId, organizationId, permissionName]
    );
    return result.rows.length > 0;
  }
}

