import { pool } from '../config/database';
import { DocumentNumberingService } from './document-numbering.service';

export class PurchaseOrdersService {
  static async getAll(organizationId: number) {
    const result = await pool.query(
      `SELECT po.*, c.name as client_name, c.company as client_company, 
              c.address as client_address, c.tax_id as client_tax_id, s.id as sale_number
       FROM purchase_orders po
       JOIN clients c ON po.client_id = c.id
       LEFT JOIN sales s ON po.sale_id = s.id
       WHERE po.organization_id = $1
       ORDER BY po.order_date DESC`,
      [organizationId]
    );

    // Get items for each purchase order
    const purchaseOrdersWithItems = await Promise.all(
      result.rows.map(async (po) => {
        const items = await pool.query(
          'SELECT * FROM purchase_order_items WHERE purchase_order_id = $1',
          [po.id]
        );
        return {
          ...po,
          items: items.rows,
        };
      })
    );

    return purchaseOrdersWithItems;
  }

  static async getById(id: number, organizationId: number) {
    const result = await pool.query(
      `SELECT po.*, c.name as client_name, c.company as client_company,
              c.address as client_address, c.tax_id as client_tax_id, s.id as sale_number
       FROM purchase_orders po
       JOIN clients c ON po.client_id = c.id
       LEFT JOIN sales s ON po.sale_id = s.id
       WHERE po.id = $1 AND po.organization_id = $2`,
      [id, organizationId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const po = result.rows[0];

    // Get items
    const items = await pool.query(
      'SELECT * FROM purchase_order_items WHERE purchase_order_id = $1',
      [id]
    );

    return {
      ...po,
      items: items.rows,
    };
  }

  static async getItems(purchaseOrderId: number, organizationId: number) {
    // Verify purchase order belongs to organization
    const poCheck = await pool.query(
      'SELECT id FROM purchase_orders WHERE id = $1 AND organization_id = $2',
      [purchaseOrderId, organizationId]
    );

    if (poCheck.rows.length === 0) {
      return [];
    }

    const result = await pool.query(
      'SELECT * FROM purchase_order_items WHERE purchase_order_id = $1',
      [purchaseOrderId]
    );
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

      // Verify sale belongs to organization if provided
      if (data.saleId) {
        const saleCheck = await client.query(
          'SELECT id FROM sales WHERE id = $1 AND organization_id = $2',
          [data.saleId, organizationId]
        );

        if (saleCheck.rows.length === 0) {
          throw new Error('Sale not found or does not belong to organization');
        }
      }

      // Generate purchase order number
      const purchaseOrderNumber = await DocumentNumberingService.generateDocumentNumber(
        'BC',
        organizationId
      );

      // Calculate total tax amount
      let totalTaxAmount = 0;

      for (const item of data.items || []) {
        // Verify product belongs to organization
        const productCheck = await client.query(
          `SELECT p.id, p.name, t.rate as tva_rate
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

      // Insert purchase order
      const poResult = await client.query(
        `INSERT INTO purchase_orders (
          organization_id, number, sale_id, client_id, amount, tax_amount, total_amount, delivery_date, order_date
        )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING *`,
        [
          organizationId,
          purchaseOrderNumber,
          data.saleId || null,
          data.clientId,
          data.amount,
          totalTaxAmount,
          data.totalAmount,
          data.deliveryDate || null,
          new Date().toISOString(),
        ]
      );

      const poId = poResult.rows[0].id;

      // Insert purchase order items
      for (const item of data.items || []) {
        await client.query(
          `INSERT INTO purchase_order_items (
            purchase_order_id, product_id, product_name, quantity, unit_price, discount, total_price
          )
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            poId,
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

      // Return the complete purchase order
      return await this.getById(poId, organizationId);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async generateFromSale(saleId: number, deliveryDate: string, organizationId: number) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Get the sale with client information
      const sale = await client.query(
        `SELECT s.*, c.name as client_name, c.company as client_company, 
                c.address as client_address, c.tax_id as client_tax_id
         FROM sales s
         JOIN clients c ON s.client_id = c.id
         WHERE s.id = $1 AND s.organization_id = $2`,
        [saleId, organizationId]
      );

      if (sale.rows.length === 0) {
        throw new Error('Sale not found or does not belong to organization');
      }

      const saleData = sale.rows[0];

      // Get sale items
      const items = await client.query('SELECT * FROM sale_items WHERE sale_id = $1', [saleId]);

      // Calculate total tax amount
      let totalTaxAmount = 0;

      for (const item of items.rows) {
        const productCheck = await client.query(
          `SELECT t.rate as tva_rate
           FROM products p
           LEFT JOIN tva t ON p.tva_id = t.id
           WHERE p.id = $1`,
          [item.product_id]
        );

        const tvaRate = parseFloat(productCheck.rows[0]?.tva_rate || '0');
        const itemTaxAmount = (item.total_price * tvaRate) / 100;
        totalTaxAmount += itemTaxAmount;
      }

      // Calculate HT amount (exclude FODEC from purchase orders)
      const fodecAmount = parseFloat(saleData.fodec_amount || '0');
      const htAmount = parseFloat(saleData.total_amount || '0') - parseFloat(saleData.tax_amount || '0') - fodecAmount;

      // Generate purchase order number
      const purchaseOrderNumber = await DocumentNumberingService.generateDocumentNumber(
        'BC',
        organizationId
      );

      // Create the purchase order
      const poResult = await client.query(
        `INSERT INTO purchase_orders (
          organization_id, number, sale_id, client_id, amount, tax_amount, total_amount, delivery_date, order_date
        )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING *`,
        [
          organizationId,
          purchaseOrderNumber,
          saleId,
          saleData.client_id,
          htAmount,
          totalTaxAmount,
          htAmount + totalTaxAmount,
          deliveryDate || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          new Date().toISOString(),
        ]
      );

      const poId = poResult.rows[0].id;

      // Insert purchase order items based on sale items
      for (const item of items.rows) {
        await client.query(
          `INSERT INTO purchase_order_items (
            purchase_order_id, product_id, product_name, quantity, unit_price, discount, total_price
          )
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            poId,
            item.product_id,
            item.product_name,
            item.quantity,
            item.unit_price,
            item.discount || 0,
            item.total_price,
          ]
        );
      }

      await client.query('COMMIT');

      // Return the complete purchase order
      return await this.getById(poId, organizationId);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}

