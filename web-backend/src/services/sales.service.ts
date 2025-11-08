import { pool } from '../config/database';

export class SalesService {
  static async getAll(organizationId: number) {
    const result = await pool.query(
      `SELECT s.*, c.name as client_name, c.company as client_company
       FROM sales s
       JOIN clients c ON s.client_id = c.id
       WHERE s.organization_id = $1
       ORDER BY s.sale_date DESC`,
      [organizationId]
    );
    return result.rows;
  }

  static async getAllWithItems(organizationId: number) {
    const sales = await pool.query(
      `SELECT s.*, c.name as client_name, c.company as client_company, 
              c.email as client_email, c.phone as client_phone, 
              c.address as client_address, c.tax_id as client_tax_id
       FROM sales s
       JOIN clients c ON s.client_id = c.id
       WHERE s.organization_id = $1
       ORDER BY s.sale_date DESC`,
      [organizationId]
    );

    // Get items for each sale
    const salesWithItems = await Promise.all(
      sales.rows.map(async (sale) => {
        const items = await pool.query(
          'SELECT * FROM sale_items WHERE sale_id = $1',
          [sale.id]
        );
        return {
          ...sale,
          items: items.rows,
        };
      })
    );

    return salesWithItems;
  }

  static async getById(id: number, organizationId: number) {
    const result = await pool.query(
      `SELECT s.*, c.name as client_name, c.company as client_company,
              c.email as client_email, c.phone as client_phone,
              c.address as client_address, c.tax_id as client_tax_id
       FROM sales s
       JOIN clients c ON s.client_id = c.id
       WHERE s.id = $1 AND s.organization_id = $2`,
      [id, organizationId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const sale = result.rows[0];

    // Get items
    const items = await pool.query('SELECT * FROM sale_items WHERE sale_id = $1', [id]);

    return {
      ...sale,
      items: items.rows,
    };
  }

  static async getItems(saleId: number, organizationId: number) {
    // Verify sale belongs to organization
    const saleCheck = await pool.query(
      'SELECT id FROM sales WHERE id = $1 AND organization_id = $2',
      [saleId, organizationId]
    );

    if (saleCheck.rows.length === 0) {
      return [];
    }

    const result = await pool.query('SELECT * FROM sale_items WHERE sale_id = $1', [saleId]);
    return result.rows;
  }

  static async create(data: any, organizationId: number) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Verify client belongs to organization
      const clientCheck = await client.query(
        'SELECT id FROM clients WHERE id = $1 AND organization_id = $2',
        [data.clientId, organizationId]
      );

      if (clientCheck.rows.length === 0) {
        throw new Error('Client not found or does not belong to organization');
      }

      // Insert sale
      const saleResult = await client.query(
        `INSERT INTO sales (organization_id, client_id, total_amount, tax_amount, discount_amount, fodec_amount, sale_date)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [
          organizationId,
          data.clientId,
          data.totalAmount,
          0, // Will be updated after calculating tax
          data.discountAmount || 0,
          data.fodecAmount || 0,
          data.saleDate || new Date().toISOString(),
        ]
      );

      const saleId = saleResult.rows[0].id;
      let totalTaxAmount = 0;

      // Process items and calculate tax
      for (const item of data.items || []) {
        // Verify product belongs to organization
        const productCheck = await client.query(
          `SELECT p.id, p.name, p.category_id, c.name as category_name
           FROM products p
           LEFT JOIN categories c ON p.category_id = c.id
           WHERE p.id = $1 AND p.organization_id = $2`,
          [item.productId, organizationId]
        );

        if (productCheck.rows.length === 0) {
          throw new Error(`Product ${item.productId} not found or does not belong to organization`);
        }

        const product = productCheck.rows[0];

        // Get product TVA rate
        const tvaResult = await client.query(
          `SELECT t.rate as tva_rate
           FROM products p
           LEFT JOIN tva t ON p.tva_id = t.id
           WHERE p.id = $1`,
          [item.productId]
        );

        const tvaRate = parseFloat(tvaResult.rows[0]?.tva_rate || '0');
        const itemTaxAmount = (item.totalPrice * tvaRate) / 100;
        totalTaxAmount += itemTaxAmount;

        // Insert sale item
        await client.query(
          `INSERT INTO sale_items (sale_id, product_id, product_name, quantity, unit_price, discount, total_price, fodec_applicable)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            saleId,
            item.productId,
            item.productName || product.name,
            item.quantity,
            item.unitPrice,
            item.discount || 0,
            item.totalPrice,
            item.fodecApplicable ? true : false,
          ]
        );

        // Update product stock (only for non-service products)
        if (product.category_name !== 'Service') {
          await client.query(
            `UPDATE products 
             SET stock = stock - $1 
             WHERE id = $2 AND organization_id = $3`,
            [item.quantity, item.productId, organizationId]
          );

          // Create stock movement
          await client.query(
            `INSERT INTO stock_movements (
              product_id, product_name, quantity, movement_type, source_type, source_id, reference, reason
            )
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [
              item.productId,
              item.productName || product.name,
              item.quantity,
              'OUT',
              'sale',
              saleId,
              `SALE-${saleId}`,
              'Vente',
            ]
          );
        }
      }

      // Update sale with calculated tax amount
      await client.query(
        'UPDATE sales SET tax_amount = $1 WHERE id = $2',
        [totalTaxAmount, saleId]
      );

      await client.query('COMMIT');

      // Return the complete sale
      return await this.getById(saleId, organizationId);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async delete(id: number, organizationId: number) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Verify sale belongs to organization
      const saleCheck = await client.query(
        'SELECT id FROM sales WHERE id = $1 AND organization_id = $2',
        [id, organizationId]
      );

      if (saleCheck.rows.length === 0) {
        throw new Error('Sale not found or does not belong to organization');
      }

      // Get sale items
      const items = await client.query('SELECT * FROM sale_items WHERE sale_id = $1', [id]);

      // Return stock for each item and create stock movements
      for (const item of items.rows) {
        // Get product category to check if it's a service
        const productCheck = await client.query(
          `SELECT p.id, p.category_id, c.name as category_name
           FROM products p
           LEFT JOIN categories c ON p.category_id = c.id
           WHERE p.id = $1 AND p.organization_id = $2`,
          [item.product_id, organizationId]
        );

        if (productCheck.rows.length > 0) {
          const product = productCheck.rows[0];
          // Only return stock for non-service products
          if (product.category_name !== 'Service') {
            await client.query(
              `UPDATE products 
               SET stock = stock + $1 
               WHERE id = $2 AND organization_id = $3`,
              [item.quantity, item.product_id, organizationId]
            );

            // Create stock movement for the return
            await client.query(
              `INSERT INTO stock_movements (
                product_id, product_name, quantity, movement_type, source_type, source_id, reference, reason
              )
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
              [
                item.product_id,
                item.product_name,
                item.quantity,
                'IN',
                'sale_cancellation',
                id,
                `SALE-${id}`,
                'Vente annulée',
              ]
            );
          }
        }
      }

      // Delete sale items
      await client.query('DELETE FROM sale_items WHERE sale_id = $1', [id]);

      // Delete the sale
      await client.query('DELETE FROM sales WHERE id = $1', [id]);

      await client.query('COMMIT');
      return true;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}

