import { pool } from '../config/database';
import { RolesService } from './roles.service';

export class SeedService {
  static async seedDefaultData(organizationId: number) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Insert default categories
      const defaultCategories = [
        { name: 'Service', description: 'Services professionnels' },
        { name: 'Matériel Informatique', description: 'Équipements informatiques et électroniques' },
      ];

      for (const category of defaultCategories) {
        await client.query(
          `INSERT INTO categories (organization_id, name, description, is_active)
           VALUES ($1, $2, $3, true)
           ON CONFLICT (organization_id, name) DO NOTHING`,
          [organizationId, category.name, category.description]
        );
      }

      // Insert default units
      const defaultUnits = [
        { name: 'Kilogramme', symbol: 'kg', description: 'Unité de masse' },
        { name: 'Mètre', symbol: 'm', description: 'Unité de longueur' },
        { name: 'Pièce', symbol: 'pce', description: 'Unité par pièce' },
        { name: 'Litre', symbol: 'L', description: 'Unité de volume' },
        { name: 'Heure', symbol: 'h', description: 'Unité de temps' },
      ];

      for (const unit of defaultUnits) {
        await client.query(
          `INSERT INTO units (organization_id, name, symbol, description, is_active)
           VALUES ($1, $2, $3, $4, true)
           ON CONFLICT (organization_id, name) DO NOTHING`,
          [organizationId, unit.name, unit.symbol, unit.description]
        );
      }

      // Insert default TVA rates (check if they already exist)
      const defaultTvaRates = [3, 7, 13, 19];

      for (const rate of defaultTvaRates) {
        const existing = await client.query(
          'SELECT id FROM tva WHERE organization_id = $1 AND rate = $2',
          [organizationId, rate]
        );
        if (existing.rows.length === 0) {
          await client.query(
            `INSERT INTO tva (organization_id, rate, is_active)
             VALUES ($1, $2, true)`,
            [organizationId, rate]
          );
        }
      }

      // Create default roles for the organization
      await this.seedDefaultRoles(organizationId, client);

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async seedDefaultRoles(organizationId: number, client?: any) {
    const query = client?.query.bind(client) || pool.query.bind(pool);

    // Get all permissions
    const permissionsResult = await query('SELECT id, name FROM permissions');
    const allPermissions = permissionsResult.rows;
    
    const permissionMap = new Map(allPermissions.map((p: any) => [p.name, p.id]));

    // Create Owner role with all permissions
    const ownerRole = await query(
      `INSERT INTO roles (organization_id, name, description, is_system)
       VALUES ($1, 'Owner', 'Organization owner with full access', true)
       ON CONFLICT (organization_id, name) DO UPDATE SET name = EXCLUDED.name
       RETURNING *`,
      [organizationId]
    );
    
    if (ownerRole.rows[0]) {
      const ownerPermIds = allPermissions.map((p: any) => p.id);
      if (ownerPermIds.length > 0) {
        const values = ownerPermIds.map((_: any, i: number) => `($1, $${i + 2})`).join(', ');
        await query(
          `INSERT INTO role_permissions (role_id, permission_id) 
           VALUES ${values}
           ON CONFLICT DO NOTHING`,
          [ownerRole.rows[0].id, ...ownerPermIds]
        );
      }
    }

    // Create Admin role with most permissions (except user/role management)
    const adminRole = await query(
      `INSERT INTO roles (organization_id, name, description, is_system)
       VALUES ($1, 'Admin', 'Administrator with management access', true)
       ON CONFLICT (organization_id, name) DO UPDATE SET name = EXCLUDED.name
       RETURNING *`,
      [organizationId]
    );
    
    if (adminRole.rows[0]) {
      const adminPermIds = allPermissions
        .filter((p: any) => !p.name.startsWith('users.') && !p.name.startsWith('roles.'))
        .map((p: any) => p.id);
      if (adminPermIds.length > 0) {
        const values = adminPermIds.map((_: any, i: number) => `($1, $${i + 2})`).join(', ');
        await query(
          `INSERT INTO role_permissions (role_id, permission_id) 
           VALUES ${values}
           ON CONFLICT DO NOTHING`,
          [adminRole.rows[0].id, ...adminPermIds]
        );
      }
    }

    // Create Manager role with read/write permissions
    const managerRole = await query(
      `INSERT INTO roles (organization_id, name, description, is_system)
       VALUES ($1, 'Manager', 'Manager with read and write access', true)
       ON CONFLICT (organization_id, name) DO UPDATE SET name = EXCLUDED.name
       RETURNING *`,
      [organizationId]
    );
    
    if (managerRole.rows[0]) {
      const managerPermIds = allPermissions
        .filter((p: any) => {
          const resource = p.name.split('.')[0];
          return ['clients', 'products', 'sales', 'invoices', 'quotes', 'dashboard', 'reports'].includes(resource);
        })
        .map((p: any) => p.id);
      if (managerPermIds.length > 0) {
        const values = managerPermIds.map((_: any, i: number) => `($1, $${i + 2})`).join(', ');
        await query(
          `INSERT INTO role_permissions (role_id, permission_id) 
           VALUES ${values}
           ON CONFLICT DO NOTHING`,
          [managerRole.rows[0].id, ...managerPermIds]
        );
      }
    }

    // Create Employee role with limited write permissions
    const employeeRole = await query(
      `INSERT INTO roles (organization_id, name, description, is_system)
       VALUES ($1, 'Employee', 'Employee with limited access', true)
       ON CONFLICT (organization_id, name) DO UPDATE SET name = EXCLUDED.name
       RETURNING *`,
      [organizationId]
    );
    
    if (employeeRole.rows[0]) {
      const employeePermIds = allPermissions
        .filter((p: any) => {
          const [resource, action] = p.name.split('.');
          return (resource === 'sales' || resource === 'invoices' || resource === 'quotes' || resource === 'dashboard') 
            && (action === 'read' || action === 'create');
        })
        .map((p: any) => p.id);
      if (employeePermIds.length > 0) {
        const values = employeePermIds.map((_: any, i: number) => `($1, $${i + 2})`).join(', ');
        await query(
          `INSERT INTO role_permissions (role_id, permission_id) 
           VALUES ${values}
           ON CONFLICT DO NOTHING`,
          [employeeRole.rows[0].id, ...employeePermIds]
        );
      }
    }

    // Create Viewer role with read-only permissions
    const viewerRole = await query(
      `INSERT INTO roles (organization_id, name, description, is_system)
       VALUES ($1, 'Viewer', 'Viewer with read-only access', true)
       ON CONFLICT (organization_id, name) DO UPDATE SET name = EXCLUDED.name
       RETURNING *`,
      [organizationId]
    );
    
    if (viewerRole.rows[0]) {
      const viewerPermIds = allPermissions
        .filter((p: any) => p.name.endsWith('.read'))
        .map((p: any) => p.id);
      if (viewerPermIds.length > 0) {
        const values = viewerPermIds.map((_: any, i: number) => `($1, $${i + 2})`).join(', ');
        await query(
          `INSERT INTO role_permissions (role_id, permission_id) 
           VALUES ${values}
           ON CONFLICT DO NOTHING`,
          [viewerRole.rows[0].id, ...viewerPermIds]
        );
      }
    }
  }
}

