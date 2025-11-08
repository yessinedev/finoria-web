import { pool } from '../config/database';

export class UnitsService {
  static async getAll(organizationId: number) {
    const result = await pool.query(
      'SELECT * FROM units WHERE organization_id = $1 ORDER BY name',
      [organizationId]
    );
    return result.rows;
  }

  static async getById(id: number, organizationId: number) {
    const result = await pool.query(
      'SELECT * FROM units WHERE id = $1 AND organization_id = $2',
      [id, organizationId]
    );
    return result.rows[0] || null;
  }

  static async create(data: any, organizationId: number) {
    const result = await pool.query(
      `INSERT INTO units (organization_id, name, symbol, description, is_active)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        organizationId,
        data.name,
        data.symbol || null,
        data.description || null,
        data.isActive !== false,
      ]
    );
    return result.rows[0];
  }

  static async update(id: number, data: any, organizationId: number) {
    const result = await pool.query(
      `UPDATE units 
       SET name = $1, symbol = $2, description = $3, is_active = $4, updated_at = CURRENT_TIMESTAMP
       WHERE id = $5 AND organization_id = $6
       RETURNING *`,
      [
        data.name,
        data.symbol || null,
        data.description || null,
        data.isActive !== false,
        id,
        organizationId,
      ]
    );
    return result.rows[0] || null;
  }

  static async canDelete(id: number, organizationId: number) {
    // Check if any products use this unit
    const result = await pool.query(
      'SELECT COUNT(*) as count FROM products WHERE unit_id = $1 AND organization_id = $2',
      [id, organizationId]
    );
    return parseInt(result.rows[0].count) === 0;
  }

  static async delete(id: number, organizationId: number) {
    const result = await pool.query(
      'DELETE FROM units WHERE id = $1 AND organization_id = $2 RETURNING id',
      [id, organizationId]
    );
    return result.rows.length > 0;
  }
}

