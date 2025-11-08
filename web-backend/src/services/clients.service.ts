import { pool } from '../config/database';

export class ClientsService {
  static async getAll(organizationId: number) {
    const result = await pool.query(
      'SELECT * FROM clients WHERE organization_id = $1 ORDER BY name',
      [organizationId]
    );
    return result.rows;
  }

  static async getById(id: number, organizationId: number) {
    const result = await pool.query(
      'SELECT * FROM clients WHERE id = $1 AND organization_id = $2',
      [id, organizationId]
    );
    return result.rows[0] || null;
  }

  static async create(data: any, organizationId: number) {
    const result = await pool.query(
      `INSERT INTO clients (organization_id, name, email, phone, address, company, tax_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        organizationId,
        data.name,
        data.email || null,
        data.phone || null,
        data.address || null,
        data.company || null,
        data.taxId || null,
      ]
    );
    return result.rows[0];
  }

  static async update(id: number, data: any, organizationId: number) {
    const result = await pool.query(
      `UPDATE clients 
       SET name = $1, email = $2, phone = $3, address = $4, company = $5, tax_id = $6, updated_at = CURRENT_TIMESTAMP
       WHERE id = $7 AND organization_id = $8
       RETURNING *`,
      [
        data.name,
        data.email || null,
        data.phone || null,
        data.address || null,
        data.company || null,
        data.taxId || null,
        id,
        organizationId,
      ]
    );
    return result.rows[0] || null;
  }

  static async canDelete(id: number, organizationId: number) {
    const checks = [
      { table: 'sales', column: 'client_id' },
      { table: 'quotes', column: 'client_id' },
      { table: 'invoices', column: 'client_id' },
    ];

    for (const check of checks) {
      const result = await pool.query(
        `SELECT COUNT(*) as count FROM ${check.table} WHERE ${check.column} = $1 AND organization_id = $2`,
        [id, organizationId]
      );
      if (parseInt(result.rows[0].count) > 0) {
        return false;
      }
    }
    return true;
  }

  static async delete(id: number, organizationId: number) {
    const result = await pool.query(
      'DELETE FROM clients WHERE id = $1 AND organization_id = $2 RETURNING id',
      [id, organizationId]
    );
    return result.rows.length > 0;
  }
}

