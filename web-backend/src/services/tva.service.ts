import { pool } from '../config/database';

export class TvaService {
  static async getAll(organizationId: number) {
    const result = await pool.query(
      'SELECT * FROM tva WHERE organization_id = $1 ORDER BY rate',
      [organizationId]
    );
    return result.rows;
  }

  static async getById(id: number, organizationId: number) {
    const result = await pool.query(
      'SELECT * FROM tva WHERE id = $1 AND organization_id = $2',
      [id, organizationId]
    );
    return result.rows[0] || null;
  }

  static async create(data: any, organizationId: number) {
    const result = await pool.query(
      `INSERT INTO tva (organization_id, rate, is_active)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [
        organizationId,
        data.rate,
        data.isActive !== false,
      ]
    );
    return result.rows[0];
  }

  static async update(id: number, data: any, organizationId: number) {
    const result = await pool.query(
      `UPDATE tva 
       SET rate = $1, is_active = $2, updated_at = CURRENT_TIMESTAMP
       WHERE id = $3 AND organization_id = $4
       RETURNING *`,
      [
        data.rate,
        data.isActive !== false,
        id,
        organizationId,
      ]
    );
    return result.rows[0] || null;
  }

  static async canDelete(id: number, organizationId: number) {
    // Check if any products use this TVA rate
    const result = await pool.query(
      'SELECT COUNT(*) as count FROM products WHERE tva_id = $1 AND organization_id = $2',
      [id, organizationId]
    );
    return parseInt(result.rows[0].count) === 0;
  }

  static async delete(id: number, organizationId: number) {
    const result = await pool.query(
      'DELETE FROM tva WHERE id = $1 AND organization_id = $2 RETURNING id',
      [id, organizationId]
    );
    return result.rows.length > 0;
  }
}

