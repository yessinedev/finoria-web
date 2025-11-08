import { pool } from '../config/database';
import { DocumentNumberingService } from './document-numbering.service';

export class SupplierOrdersService {
  static async getAll(organizationId: number) {
    const result = await pool.query(
      `SELECT so.*, s.name as supplier_name, s.company as supplier_company,
              s.email as supplier_email, s.phone as supplier_phone,
              s.address as supplier_address
       FROM supplier_orders so
       JOIN suppliers s ON so.supplier_id = s.id
       WHERE so.organization_id = $1
       ORDER BY so.order_date DESC`,
      [organizationId]
    );

    // Get items for each order
    const ordersWithItems = await Promise.all(
      result.rows.map(async (order) => {
        const items = await pool.query(
          'SELECT * FROM supplier_order_items WHERE order_id = $1',
          [order.id]
        );
        return {
          ...order,
          items: items.rows,
        };
      })
    );

    return ordersWithItems;
  }

  static async getById(id: number, organizationId: number) {
    const result = await pool.query(
      `SELECT so.*, s.name as supplier_name, s.company as supplier_company,
              s.email as supplier_email, s.phone as supplier_phone,
              s.address as supplier_address
       FROM supplier_orders so
       JOIN suppliers s ON so.supplier_id = s.id
       WHERE so.id = $1 AND so.organization_id = $2`,
      [id, organizationId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const order = result.rows[0];

    // Get items
    const items = await pool.query(
      'SELECT * FROM supplier_order_items WHERE order_id = $1',
      [id]
    );

    return {
      ...order,
      items: items.rows,
    };
  }

  static async getItems(orderId: number, organizationId: number) {
    // Verify order belongs to organization
    const orderCheck = await pool.query(
      'SELECT id FROM supplier_orders WHERE id = $1 AND organization_id = $2',
      [orderId, organizationId]
    );

    if (orderCheck.rows.length === 0) {
      return [];
    }

    const result = await pool.query(
      'SELECT * FROM supplier_order_items WHERE order_id = $1',
      [orderId]
    );
    return result.rows;
  }

  static async create(data: any, organizationId: number) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Verify supplier belongs to organization
      const supplierCheck = await client.query(
        'SELECT id FROM suppliers WHERE id = $1 AND organization_id = $2',
        [data.supplierId, organizationId]
      );

      if (supplierCheck.rows.length === 0) {
        throw new Error('Supplier not found or does not belong to organization');
      }

      // Generate order number
      const orderNumber = await DocumentNumberingService.generateDocumentNumber(
        'BC',
        organizationId
      );

      // Calculate total tax amount
      let totalTaxAmount = 0;
      for (const item of data.items || []) {
        // Verify product belongs to organization
        const productCheck = await client.query(
          `SELECT p.id, t.rate as tva_rate
           FROM products p
           LEFT JOIN tva t ON p.tva_id = t.id
           WHERE p.id = $1 AND p.organization_id = $2`,
          [item.productId, organizationId]
        );

        if (productCheck.rows.length === 0) {
          throw new Error(`Product ${item.productId} not found or does not belong to organization`);
        }

        const product = productCheck.rows[0];
        const tvaRate = parseFloat(product.tva_rate || '0');
        const itemTaxAmount = (item.totalPrice * tvaRate) / 100;
        totalTaxAmount += itemTaxAmount;
      }

      // Insert supplier order
      const orderResult = await client.query(
        `INSERT INTO supplier_orders (
          organization_id, supplier_id, order_number, total_amount, tax_amount, status, order_date, delivery_date
        )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [
          organizationId,
          data.supplierId,
          orderNumber,
          data.totalAmount,
          totalTaxAmount,
          data.status || 'En attente',
          data.orderDate || new Date().toISOString(),
          data.deliveryDate || null,
        ]
      );

      const orderId = orderResult.rows[0].id;

      // Insert order items
      for (const item of data.items || []) {
        await client.query(
          `INSERT INTO supplier_order_items (
            order_id, product_id, product_name, quantity, unit_price, discount, total_price
          )
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            orderId,
            item.productId,
            item.productName,
            item.quantity,
            item.unitPrice,
            item.discount || 0,
            item.totalPrice,
          ]
        );
      }

      await client.query('COMMIT');

      // Return the complete order
      return await this.getById(orderId, organizationId);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async update(id: number, data: any, organizationId: number) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Verify order belongs to organization
      const orderCheck = await client.query(
        'SELECT id FROM supplier_orders WHERE id = $1 AND organization_id = $2',
        [id, organizationId]
      );

      if (orderCheck.rows.length === 0) {
        throw new Error('Supplier order not found or does not belong to organization');
      }

      // Calculate total tax amount
      let totalTaxAmount = 0;
      if (data.items && Array.isArray(data.items)) {
        for (const item of data.items) {
          const productCheck = await client.query(
            `SELECT t.rate as tva_rate
             FROM products p
             LEFT JOIN tva t ON p.tva_id = t.id
             WHERE p.id = $1 AND p.organization_id = $2`,
            [item.productId, organizationId]
          );

          if (productCheck.rows.length > 0) {
            const product = productCheck.rows[0];
            const tvaRate = parseFloat(product.tva_rate || '0');
            const itemTaxAmount = (item.totalPrice * tvaRate) / 100;
            totalTaxAmount += itemTaxAmount;
          }
        }
      }

      // Update supplier order
      await client.query(
        `UPDATE supplier_orders 
         SET supplier_id = $1, order_number = $2, total_amount = $3, tax_amount = $4,
             status = $5, order_date = $6, delivery_date = $7, updated_at = CURRENT_TIMESTAMP
         WHERE id = $8 AND organization_id = $9`,
        [
          data.supplierId,
          data.orderNumber,
          data.totalAmount,
          totalTaxAmount,
          data.status,
          data.orderDate,
          data.deliveryDate || null,
          id,
          organizationId,
        ]
      );

      // Delete existing items and insert new ones
      if (data.items && Array.isArray(data.items)) {
        await client.query('DELETE FROM supplier_order_items WHERE order_id = $1', [id]);

        for (const item of data.items) {
          await client.query(
            `INSERT INTO supplier_order_items (
              order_id, product_id, product_name, quantity, unit_price, discount, total_price
            )
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [
              id,
              item.productId,
              item.productName,
              item.quantity,
              item.unitPrice,
              item.discount || 0,
              item.totalPrice,
            ]
          );
        }
      }

      await client.query('COMMIT');

      // Return the updated order
      return await this.getById(id, organizationId);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async canDelete(id: number, organizationId: number) {
    const result = await pool.query(
      `SELECT COUNT(*) as count 
       FROM supplier_invoices 
       WHERE order_id = $1 AND organization_id = $2`,
      [id, organizationId]
    );
    return parseInt(result.rows[0].count) === 0;
  }

  static async delete(id: number, organizationId: number) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Verify order belongs to organization
      const orderCheck = await client.query(
        'SELECT id FROM supplier_orders WHERE id = $1 AND organization_id = $2',
        [id, organizationId]
      );

      if (orderCheck.rows.length === 0) {
        throw new Error('Supplier order not found or does not belong to organization');
      }

      // Check if order has invoices
      const invoicesCheck = await client.query(
        'SELECT COUNT(*) as count FROM supplier_invoices WHERE order_id = $1 AND organization_id = $2',
        [id, organizationId]
      );

      if (parseInt(invoicesCheck.rows[0].count) > 0) {
        throw new Error('Cannot delete order: it has associated invoices');
      }

      // Delete order items
      await client.query('DELETE FROM supplier_order_items WHERE order_id = $1', [id]);

      // Delete order
      await client.query('DELETE FROM supplier_orders WHERE id = $1', [id]);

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

