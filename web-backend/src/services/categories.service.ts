import { pool } from '../config/database';

export class CategoriesService {
  static async getAll(organizationId: number) {
    const result = await pool.query(
      'SELECT * FROM categories WHERE organization_id = $1 ORDER BY name',
      [organizationId]
    );
    return result.rows;
  }

  static async getById(id: number, organizationId: number) {
    const result = await pool.query(
      'SELECT * FROM categories WHERE id = $1 AND organization_id = $2',
      [id, organizationId]
    );
    return result.rows[0] || null;
  }

  static async create(data: any, organizationId: number) {
    const result = await pool.query(
      `INSERT INTO categories (organization_id, name, description, is_active)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        organizationId,
        data.name,
        data.description || null,
        data.isActive !== false,
      ]
    );
    return result.rows[0];
  }

  static async update(id: number, data: any, organizationId: number) {
    const result = await pool.query(
      `UPDATE categories 
       SET name = $1, description = $2, is_active = $3, updated_at = CURRENT_TIMESTAMP
       WHERE id = $4 AND organization_id = $5
       RETURNING *`,
      [
        data.name,
        data.description || null,
        data.isActive !== false,
        id,
        organizationId,
      ]
    );
    return result.rows[0] || null;
  }

  static async canDelete(id: number, organizationId: number) {
    // Check if any products use this category
    const category = await this.getById(id, organizationId);
    if (!category) return false;

    const result = await pool.query(
      'SELECT COUNT(*) as count FROM products WHERE category = $1 AND organization_id = $2',
      [category.name, organizationId]
    );
    return parseInt(result.rows[0].count) === 0;
  }

  static async delete(id: number, organizationId: number) {
    const result = await pool.query(
      'DELETE FROM categories WHERE id = $1 AND organization_id = $2 RETURNING id',
      [id, organizationId]
    );
    return result.rows.length > 0;
  }
}

