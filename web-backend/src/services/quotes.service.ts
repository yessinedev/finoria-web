import { pool } from '../config/database';
import { DocumentNumberingService } from './document-numbering.service';

export class QuotesService {
  static async getAll(organizationId: number) {
    const result = await pool.query(
      `SELECT q.*, c.name as client_name, c.company as client_company,
              c.address as client_address, c.email as client_email,
              c.phone as client_phone, c.tax_id as client_tax_id
       FROM quotes q
       JOIN clients c ON q.client_id = c.id
       WHERE q.organization_id = $1
       ORDER BY q.created_at DESC`,
      [organizationId]
    );

    // Get items for each quote
    const quotesWithItems = await Promise.all(
      result.rows.map(async (quote) => {
        const items = await pool.query(
          'SELECT * FROM quote_items WHERE quote_id = $1 ORDER BY id',
          [quote.id]
        );
        return {
          ...quote,
          items: items.rows,
        };
      })
    );

    return quotesWithItems;
  }

  static async getById(id: number, organizationId: number) {
    const result = await pool.query(
      `SELECT q.*, c.name as client_name, c.company as client_company,
              c.address as client_address, c.email as client_email,
              c.phone as client_phone, c.tax_id as client_tax_id
       FROM quotes q
       JOIN clients c ON q.client_id = c.id
       WHERE q.id = $1 AND q.organization_id = $2`,
      [id, organizationId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const quote = result.rows[0];

    // Get items
    const items = await pool.query(
      'SELECT * FROM quote_items WHERE quote_id = $1 ORDER BY id',
      [id]
    );

    return {
      ...quote,
      items: items.rows,
    };
  }

  static async getItems(quoteId: number, organizationId: number) {
    // Verify quote belongs to organization
    const quoteCheck = await pool.query(
      'SELECT id FROM quotes WHERE id = $1 AND organization_id = $2',
      [quoteId, organizationId]
    );

    if (quoteCheck.rows.length === 0) {
      return [];
    }

    const result = await pool.query(
      'SELECT * FROM quote_items WHERE quote_id = $1 ORDER BY id',
      [quoteId]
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

      // Generate quote number if not provided
      let quoteNumber = data.number;
      if (!quoteNumber) {
        quoteNumber = await DocumentNumberingService.generateDocumentNumber('DV', organizationId);
      }

      // Calculate total tax amount
      let totalTaxAmount = 0;
      if (data.items && Array.isArray(data.items) && data.items.length > 0) {
        for (const item of data.items) {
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
          const itemTaxAmount =
            (item.unitPrice * item.quantity * (1 - (item.discount || 0) / 100) * tvaRate) / 100;
          totalTaxAmount += itemTaxAmount;
        }
      }

      // Insert quote
      const quoteResult = await client.query(
        `INSERT INTO quotes (
          organization_id, number, client_id, amount, tax_amount, total_amount, status, issue_date, due_date
        )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING *`,
        [
          organizationId,
          quoteNumber,
          data.clientId,
          data.amount,
          totalTaxAmount,
          data.totalAmount,
          data.status || 'En attente',
          data.issueDate || new Date().toISOString(),
          data.dueDate || null,
        ]
      );

      const quoteId = quoteResult.rows[0].id;

      // Insert quote items
      if (data.items && Array.isArray(data.items) && data.items.length > 0) {
        for (const item of data.items) {
          await client.query(
            `INSERT INTO quote_items (
              quote_id, product_id, product_name, quantity, unit_price, discount, total_price
            )
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [
              quoteId,
              item.productId,
              item.name || item.productName,
              item.quantity,
              item.unitPrice,
              item.discount || 0,
              item.total || item.totalPrice,
            ]
          );
        }
      }

      await client.query('COMMIT');

      // Return the complete quote
      return await this.getById(quoteId, organizationId);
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

      // Verify quote belongs to organization
      const quoteCheck = await client.query(
        'SELECT id FROM quotes WHERE id = $1 AND organization_id = $2',
        [id, organizationId]
      );

      if (quoteCheck.rows.length === 0) {
        throw new Error('Quote not found or does not belong to organization');
      }

      // Calculate total tax amount
      let totalTaxAmount = 0;
      if (data.items && Array.isArray(data.items) && data.items.length > 0) {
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
            const itemTaxAmount =
              (item.unitPrice * item.quantity * (1 - (item.discount || 0) / 100) * tvaRate) / 100;
            totalTaxAmount += itemTaxAmount;
          }
        }
      }

      // Update quote
      await client.query(
        `UPDATE quotes 
         SET client_id = $1, amount = $2, tax_amount = $3, total_amount = $4, 
             status = $5, issue_date = $6, due_date = $7, updated_at = CURRENT_TIMESTAMP
         WHERE id = $8 AND organization_id = $9`,
        [
          data.clientId,
          data.amount,
          totalTaxAmount,
          data.totalAmount,
          data.status,
          data.issueDate,
          data.dueDate || null,
          id,
          organizationId,
        ]
      );

      // Delete existing quote items
      await client.query('DELETE FROM quote_items WHERE quote_id = $1', [id]);

      // Insert new quote items
      if (data.items && Array.isArray(data.items) && data.items.length > 0) {
        for (const item of data.items) {
          await client.query(
            `INSERT INTO quote_items (
              quote_id, product_id, product_name, quantity, unit_price, discount, total_price
            )
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [
              id,
              item.productId,
              item.name || item.productName,
              item.quantity,
              item.unitPrice,
              item.discount || 0,
              item.total || item.totalPrice,
            ]
          );
        }
      }

      await client.query('COMMIT');

      // Return the updated quote
      return await this.getById(id, organizationId);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async updateStatus(id: number, status: string, organizationId: number) {
    const result = await pool.query(
      `UPDATE quotes 
       SET status = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND organization_id = $3
       RETURNING *`,
      [status, id, organizationId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return result.rows[0];
  }

  static async canDelete(id: number, organizationId: number) {
    const result = await pool.query(
      `SELECT COUNT(*) as count 
       FROM invoices 
       WHERE quote_id = $1 AND organization_id = $2`,
      [id, organizationId]
    );
    return parseInt(result.rows[0].count) === 0;
  }

  static async delete(id: number, organizationId: number) {
    const result = await pool.query(
      'DELETE FROM quotes WHERE id = $1 AND organization_id = $2 RETURNING id',
      [id, organizationId]
    );
    return result.rows.length > 0;
  }
}

