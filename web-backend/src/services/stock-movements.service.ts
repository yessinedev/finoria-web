import { pool } from '../config/database';

export class StockMovementsService {
  static async getAll(organizationId: number) {
    const result = await pool.query(
      `SELECT sm.* 
       FROM stock_movements sm
       INNER JOIN products p ON sm.product_id = p.id
       WHERE p.organization_id = $1
       ORDER BY sm.created_at DESC`,
      [organizationId]
    );
    return result.rows;
  }

  static async getByProduct(productId: number, organizationId: number) {
    // Verify product belongs to organization
    const productCheck = await pool.query(
      'SELECT id FROM products WHERE id = $1 AND organization_id = $2',
      [productId, organizationId]
    );

    if (productCheck.rows.length === 0) {
      return [];
    }

    const result = await pool.query(
      `SELECT * FROM stock_movements 
       WHERE product_id = $1 
       ORDER BY created_at DESC`,
      [productId]
    );
    return result.rows;
  }

  static async create(data: any, organizationId: number) {
    // Verify product belongs to organization
    const productCheck = await pool.query(
      'SELECT id, name FROM products WHERE id = $1 AND organization_id = $2',
      [data.productId, organizationId]
    );

    if (productCheck.rows.length === 0) {
      throw new Error('Product not found or does not belong to organization');
    }

    const product = productCheck.rows[0];

    const result = await pool.query(
      `INSERT INTO stock_movements (
        product_id, product_name, quantity, movement_type, source_type, source_id, reference, reason
      )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        data.productId,
        data.productName || product.name,
        data.quantity,
        data.movementType, // 'IN' or 'OUT'
        data.sourceType || null,
        data.sourceId || null,
        data.reference || null,
        data.reason || null,
      ]
    );
    return result.rows[0];
  }
}

