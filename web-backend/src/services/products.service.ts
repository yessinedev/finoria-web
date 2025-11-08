import { pool } from '../config/database';

export class ProductsService {
  static async getAll(organizationId: number) {
    const result = await pool.query(
      `SELECT p.*, t.rate as "tvaRate", u.name as "unitName", u.symbol as "unitSymbol"
       FROM products p 
       LEFT JOIN tva t ON p.tva_id = t.id 
       LEFT JOIN units u ON p.unit_id = u.id
       WHERE p.organization_id = $1
       ORDER BY p.name`,
      [organizationId]
    );
    return result.rows;
  }

  static async getById(id: number, organizationId: number) {
    const result = await pool.query(
      `SELECT p.*, t.rate as "tvaRate", u.name as "unitName", u.symbol as "unitSymbol"
       FROM products p 
       LEFT JOIN tva t ON p.tva_id = t.id 
       LEFT JOIN units u ON p.unit_id = u.id
       WHERE p.id = $1 AND p.organization_id = $2`,
      [id, organizationId]
    );
    return result.rows[0] || null;
  }

  static async create(data: any, organizationId: number) {
    const result = await pool.query(
      `INSERT INTO products (organization_id, name, description, category, stock, is_active, reference, tva_id, unit_id, selling_price_ht, selling_price_ttc, purchase_price_ht, fodec_applicable)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
       RETURNING *`,
      [
        organizationId,
        data.name,
        data.description || null,
        data.category,
        data.stock || 0,
        data.isActive !== false,
        data.reference || null,
        data.tvaId || null,
        data.unitId || null,
        data.sellingPriceHT || null,
        data.sellingPriceTTC || null,
        data.purchasePriceHT || null,
        data.fodecApplicable || false,
      ]
    );
    return result.rows[0];
  }

  static async update(id: number, data: any, organizationId: number) {
    const result = await pool.query(
      `UPDATE products 
       SET name = $1, description = $2, category = $3, stock = $4, is_active = $5, reference = $6, 
           tva_id = $7, unit_id = $8, selling_price_ht = $9, selling_price_ttc = $10, 
           purchase_price_ht = $11, fodec_applicable = $12, updated_at = CURRENT_TIMESTAMP
       WHERE id = $13 AND organization_id = $14
       RETURNING *`,
      [
        data.name,
        data.description || null,
        data.category,
        data.stock || 0,
        data.isActive !== false,
        data.reference || null,
        data.tvaId || null,
        data.unitId || null,
        data.sellingPriceHT || null,
        data.sellingPriceTTC || null,
        data.purchasePriceHT || null,
        data.fodecApplicable || false,
        id,
        organizationId,
      ]
    );
    return result.rows[0] || null;
  }

  static async getStock(id: number, organizationId: number) {
    const result = await pool.query(
      'SELECT stock FROM products WHERE id = $1 AND organization_id = $2',
      [id, organizationId]
    );
    return result.rows[0]?.stock || 0;
  }

  static async checkStock(id: number, requestedQuantity: number, organizationId: number) {
    const result = await pool.query(
      'SELECT stock, category FROM products WHERE id = $1 AND organization_id = $2',
      [id, organizationId]
    );
    
    if (!result.rows[0]) {
      return { available: false, stock: 0 };
    }
    
    const product = result.rows[0];
    // Services don't have stock limitations
    if (product.category === 'Service') {
      return { available: true, stock: product.stock };
    }
    
    return { 
      available: product.stock >= requestedQuantity, 
      stock: product.stock 
    };
  }

  static async updateStock(id: number, stock: number, organizationId: number) {
    const result = await pool.query(
      'UPDATE products SET stock = $1 WHERE id = $2 AND organization_id = $3 RETURNING *',
      [stock, id, organizationId]
    );
    return result.rows[0] || null;
  }

  static async canDelete(id: number, organizationId: number) {
    const checks = [
      { table: 'sale_items', column: 'product_id' },
      { table: 'invoice_items', column: 'product_id' },
      { table: 'quote_items', column: 'product_id' },
      { table: 'supplier_order_items', column: 'product_id' },
      { table: 'supplier_invoice_items', column: 'product_id' },
      { table: 'delivery_receipt_items', column: 'product_id' },
      { table: 'reception_note_items', column: 'product_id' },
      { table: 'credit_note_items', column: 'product_id' },
      { table: 'purchase_order_items', column: 'product_id' },
      { table: 'stock_movements', column: 'product_id' },
    ];

    for (const check of checks) {
      const result = await pool.query(
        `SELECT COUNT(*) as count FROM ${check.table} WHERE ${check.column} = $1`,
        [id]
      );
      if (parseInt(result.rows[0].count) > 0) {
        return false;
      }
    }
    return true;
  }

  static async delete(id: number, organizationId: number) {
    const result = await pool.query(
      'DELETE FROM products WHERE id = $1 AND organization_id = $2 RETURNING id',
      [id, organizationId]
    );
    return result.rows.length > 0;
  }
}

