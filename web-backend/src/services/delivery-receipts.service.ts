import { pool } from '../config/database';
import { DocumentNumberingService } from './document-numbering.service';

export class DeliveryReceiptsService {
  static async getAll(organizationId: number) {
    const result = await pool.query(
      `SELECT dr.*, s.client_id, s.total_amount as sale_total_amount,
              c.name as client_name, c.company as client_company,
              c.email as client_email, c.phone as client_phone,
              c.address as client_address, c.tax_id as client_tax_id
       FROM delivery_receipts dr
       JOIN sales s ON dr.sale_id = s.id
       JOIN clients c ON s.client_id = c.id
       WHERE dr.organization_id = $1
       ORDER BY dr.delivery_date DESC`,
      [organizationId]
    );

    // Get items for each delivery receipt
    const receiptsWithItems = await Promise.all(
      result.rows.map(async (receipt) => {
        const items = await pool.query(
          'SELECT * FROM delivery_receipt_items WHERE delivery_receipt_id = $1',
          [receipt.id]
        );
        return {
          ...receipt,
          items: items.rows,
        };
      })
    );

    return receiptsWithItems;
  }

  static async getById(id: number, organizationId: number) {
    const result = await pool.query(
      `SELECT dr.*, s.client_id, s.total_amount as sale_total_amount,
              c.name as client_name, c.company as client_company,
              c.email as client_email, c.phone as client_phone,
              c.address as client_address, c.tax_id as client_tax_id
       FROM delivery_receipts dr
       JOIN sales s ON dr.sale_id = s.id
       JOIN clients c ON s.client_id = c.id
       WHERE dr.id = $1 AND dr.organization_id = $2`,
      [id, organizationId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const receipt = result.rows[0];

    // Get items
    const items = await pool.query(
      'SELECT * FROM delivery_receipt_items WHERE delivery_receipt_id = $1',
      [id]
    );

    return {
      ...receipt,
      items: items.rows,
    };
  }

  static async getBySale(saleId: number, organizationId: number) {
    // Verify sale belongs to organization
    const saleCheck = await pool.query(
      'SELECT id FROM sales WHERE id = $1 AND organization_id = $2',
      [saleId, organizationId]
    );

    if (saleCheck.rows.length === 0) {
      return null;
    }

    const result = await pool.query(
      `SELECT dr.*, s.client_id, s.total_amount as sale_total_amount,
              c.name as client_name, c.company as client_company,
              c.email as client_email, c.phone as client_phone,
              c.address as client_address, c.tax_id as client_tax_id
       FROM delivery_receipts dr
       JOIN sales s ON dr.sale_id = s.id
       JOIN clients c ON s.client_id = c.id
       WHERE dr.sale_id = $1 AND dr.organization_id = $2`,
      [saleId, organizationId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const receipt = result.rows[0];

    // Get items
    const items = await pool.query(
      'SELECT * FROM delivery_receipt_items WHERE delivery_receipt_id = $1',
      [receipt.id]
    );

    // Get sale details with items
    const saleResult = await pool.query(
      `SELECT s.*, c.name as client_name, c.company as client_company,
              c.email as client_email, c.phone as client_phone,
              c.address as client_address, c.tax_id as client_tax_id
       FROM sales s
       JOIN clients c ON s.client_id = c.id
       WHERE s.id = $1 AND s.organization_id = $2`,
      [saleId, organizationId]
    );

    const sale = saleResult.rows[0];

    // Get sale items
    const saleItems = await pool.query(
      'SELECT * FROM sale_items WHERE sale_id = $1',
      [saleId]
    );

    return {
      receipt: {
        ...receipt,
        items: items.rows,
      },
      sale: {
        ...sale,
        items: saleItems.rows,
      },
    };
  }

  static async getItems(receiptId: number, organizationId: number) {
    // Verify receipt belongs to organization
    const receiptCheck = await pool.query(
      'SELECT id FROM delivery_receipts WHERE id = $1 AND organization_id = $2',
      [receiptId, organizationId]
    );

    if (receiptCheck.rows.length === 0) {
      return [];
    }

    const result = await pool.query(
      'SELECT * FROM delivery_receipt_items WHERE delivery_receipt_id = $1',
      [receiptId]
    );
    return result.rows;
  }

  static async create(data: any, organizationId: number) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Verify sale belongs to organization
      const saleCheck = await client.query(
        'SELECT id, client_id FROM sales WHERE id = $1 AND organization_id = $2',
        [data.saleId, organizationId]
      );

      if (saleCheck.rows.length === 0) {
        throw new Error('Sale not found or does not belong to organization');
      }

      const saleData = saleCheck.rows[0];

      // Generate delivery number
      const deliveryNumber = await DocumentNumberingService.generateDocumentNumber(
        'BL',
        organizationId
      );

      // Insert delivery receipt
      const receiptResult = await client.query(
        `INSERT INTO delivery_receipts (
          organization_id, sale_id, delivery_number, driver_name,
          vehicle_registration, delivery_date
        )
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [
          organizationId,
          data.saleId,
          deliveryNumber,
          data.driverName || null,
          data.vehicleRegistration || null,
          data.deliveryDate || new Date().toISOString(),
        ]
      );

      const receiptId = receiptResult.rows[0].id;

      // Insert delivery receipt items
      for (const item of data.items || []) {
        // Verify product belongs to organization
        const productCheck = await client.query(
          'SELECT id FROM products WHERE id = $1 AND organization_id = $2',
          [item.productId, organizationId]
        );

        if (productCheck.rows.length === 0) {
          throw new Error(`Product ${item.productId} not found or does not belong to organization`);
        }

        // Insert delivery receipt item
        await client.query(
          `INSERT INTO delivery_receipt_items (
            delivery_receipt_id, product_id, product_name, quantity, unit_price
          )
           VALUES ($1, $2, $3, $4, $5)`,
          [
            receiptId,
            item.productId,
            item.productName,
            item.quantity,
            item.unitPrice,
          ]
        );
      }

      await client.query('COMMIT');

      // Return the complete delivery receipt
      return await this.getById(receiptId, organizationId);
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

      // Verify receipt belongs to organization
      const receiptCheck = await client.query(
        'SELECT id FROM delivery_receipts WHERE id = $1 AND organization_id = $2',
        [id, organizationId]
      );

      if (receiptCheck.rows.length === 0) {
        throw new Error('Delivery receipt not found or does not belong to organization');
      }

      // Update delivery receipt
      await client.query(
        `UPDATE delivery_receipts 
         SET sale_id = $1, driver_name = $2, vehicle_registration = $3,
             delivery_date = $4
         WHERE id = $5 AND organization_id = $6`,
        [
          data.saleId,
          data.driverName || null,
          data.vehicleRegistration || null,
          data.deliveryDate,
          id,
          organizationId,
        ]
      );

      // Delete existing items
      await client.query('DELETE FROM delivery_receipt_items WHERE delivery_receipt_id = $1', [id]);

      // Insert new items
      for (const item of data.items || []) {
        // Verify product belongs to organization
        const productCheck = await client.query(
          'SELECT id FROM products WHERE id = $1 AND organization_id = $2',
          [item.productId, organizationId]
        );

        if (productCheck.rows.length === 0) {
          throw new Error(`Product ${item.productId} not found or does not belong to organization`);
        }

        // Insert delivery receipt item
        await client.query(
          `INSERT INTO delivery_receipt_items (
            delivery_receipt_id, product_id, product_name, quantity, unit_price
          )
           VALUES ($1, $2, $3, $4, $5)`,
          [
            id,
            item.productId,
            item.productName,
            item.quantity,
            item.unitPrice,
          ]
        );
      }

      await client.query('COMMIT');

      // Return the updated delivery receipt
      return await this.getById(id, organizationId);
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

      // Verify receipt belongs to organization
      const receiptCheck = await client.query(
        'SELECT id FROM delivery_receipts WHERE id = $1 AND organization_id = $2',
        [id, organizationId]
      );

      if (receiptCheck.rows.length === 0) {
        throw new Error('Delivery receipt not found or does not belong to organization');
      }

      // Delete delivery receipt items (cascade should handle this, but being explicit)
      await client.query('DELETE FROM delivery_receipt_items WHERE delivery_receipt_id = $1', [id]);

      // Delete delivery receipt
      await client.query('DELETE FROM delivery_receipts WHERE id = $1 AND organization_id = $2', [
        id,
        organizationId,
      ]);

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

