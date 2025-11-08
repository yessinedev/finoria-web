import { pool } from '../config/database';
import { DocumentNumberingService } from './document-numbering.service';

export class CreditNotesService {
  static async getAll(organizationId: number) {
    const result = await pool.query(
      `SELECT cn.*, c.name as client_name, c.company as client_company,
              c.address as client_address, c.tax_id as client_tax_id, 
              i.number as original_invoice_number
       FROM credit_notes cn
       JOIN clients c ON cn.client_id = c.id
       JOIN invoices i ON cn.original_invoice_id = i.id
       WHERE cn.organization_id = $1
       ORDER BY cn.issue_date DESC`,
      [organizationId]
    );

    // Get items for each credit note
    const creditNotesWithItems = await Promise.all(
      result.rows.map(async (cn) => {
        const items = await pool.query(
          'SELECT * FROM credit_note_items WHERE credit_note_id = $1',
          [cn.id]
        );
        return {
          ...cn,
          items: items.rows,
        };
      })
    );

    return creditNotesWithItems;
  }

  static async getById(id: number, organizationId: number) {
    const result = await pool.query(
      `SELECT cn.*, c.name as client_name, c.company as client_company,
              c.address as client_address, c.tax_id as client_tax_id,
              i.number as original_invoice_number
       FROM credit_notes cn
       JOIN clients c ON cn.client_id = c.id
       JOIN invoices i ON cn.original_invoice_id = i.id
       WHERE cn.id = $1 AND cn.organization_id = $2`,
      [id, organizationId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const cn = result.rows[0];

    // Get items
    const items = await pool.query(
      'SELECT * FROM credit_note_items WHERE credit_note_id = $1',
      [id]
    );

    return {
      ...cn,
      items: items.rows,
    };
  }

  static async getItems(creditNoteId: number, organizationId: number) {
    // Verify credit note belongs to organization
    const cnCheck = await pool.query(
      'SELECT id FROM credit_notes WHERE id = $1 AND organization_id = $2',
      [creditNoteId, organizationId]
    );

    if (cnCheck.rows.length === 0) {
      return [];
    }

    const result = await pool.query(
      'SELECT * FROM credit_note_items WHERE credit_note_id = $1',
      [creditNoteId]
    );
    return result.rows;
  }

  static async create(data: any, organizationId: number) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Verify client and invoice belong to organization
      const clientCheck = await client.query(
        'SELECT id FROM clients WHERE id = $1 AND organization_id = $2',
        [data.clientId, organizationId]
      );

      if (clientCheck.rows.length === 0) {
        throw new Error('Client not found or does not belong to organization');
      }

      const invoiceCheck = await client.query(
        'SELECT id FROM invoices WHERE id = $1 AND organization_id = $2',
        [data.originalInvoiceId, organizationId]
      );

      if (invoiceCheck.rows.length === 0) {
        throw new Error('Invoice not found or does not belong to organization');
      }

      // Generate credit note number
      const creditNoteNumber = await DocumentNumberingService.generateDocumentNumber(
        'AV',
        organizationId
      );

      // Calculate total tax amount
      let totalTaxAmount = 0;
      for (const item of data.items || []) {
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

      const reasonValue = data.reason && data.reason.trim() ? data.reason.trim() : '';

      // Insert credit note
      const cnResult = await client.query(
        `INSERT INTO credit_notes (
          organization_id, number, original_invoice_id, client_id, amount, tax_amount,
          total_amount, reason, status, issue_date, due_date
        )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         RETURNING *`,
        [
          organizationId,
          creditNoteNumber,
          data.originalInvoiceId,
          data.clientId,
          data.amount,
          totalTaxAmount,
          data.totalAmount,
          reasonValue,
          data.status || 'En attente',
          new Date().toISOString(),
          data.dueDate || null,
        ]
      );

      const creditNoteId = cnResult.rows[0].id;

      // Insert credit note items
      for (const item of data.items || []) {
        await client.query(
          `INSERT INTO credit_note_items (
            credit_note_id, product_id, product_name, quantity, unit_price, discount, total_price
          )
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            creditNoteId,
            item.productId,
            item.productName,
            item.quantity,
            item.unitPrice,
            item.discount || 0,
            item.totalPrice,
          ]
        );
      }

      // If status is "Confirmée", return stock immediately
      if (data.status === 'Confirmée') {
        for (const item of data.items || []) {
          // Get product category
          const productCheck = await client.query(
            `SELECT p.id, p.category_id, c.name as category_name
             FROM products p
             LEFT JOIN categories c ON p.category_id = c.id
             WHERE p.id = $1 AND p.organization_id = $2`,
            [item.productId, organizationId]
          );

          if (productCheck.rows.length > 0) {
            const product = productCheck.rows[0];
            // Only return stock for non-service products
            if (product.category_name !== 'Service') {
              await client.query(
                `UPDATE products 
                 SET stock = stock + $1 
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
                  item.productName,
                  item.quantity,
                  'IN',
                  'credit_note',
                  creditNoteId,
                  `CREDIT-${creditNoteId}`,
                  'Retour de marchandise',
                ]
              );
            }
          }
        }
      }

      await client.query('COMMIT');

      // Return the complete credit note
      return await this.getById(creditNoteId, organizationId);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async generateFromInvoice(invoiceId: number, reason: string, organizationId: number) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Get the invoice with client information
      const invoice = await client.query(
        `SELECT i.*, c.name as client_name, c.company as client_company,
                c.address as client_address, c.tax_id as client_tax_id
         FROM invoices i
         JOIN clients c ON i.client_id = c.id
         WHERE i.id = $1 AND i.organization_id = $2`,
        [invoiceId, organizationId]
      );

      if (invoice.rows.length === 0) {
        throw new Error('Invoice not found or does not belong to organization');
      }

      const invoiceData = invoice.rows[0];

      // Get invoice items
      const invoiceItems = await client.query(
        'SELECT * FROM invoice_items WHERE invoice_id = $1',
        [invoiceId]
      );

      // Generate credit note number
      const creditNoteNumber = await DocumentNumberingService.generateDocumentNumber(
        'AV',
        organizationId
      );

      // Calculate total tax amount
      let totalTaxAmount = 0;
      for (const item of invoiceItems.rows) {
        const productCheck = await client.query(
          `SELECT t.rate as tva_rate
           FROM products p
           LEFT JOIN tva t ON p.tva_id = t.id
           WHERE p.id = $1`,
          [item.product_id]
        );

        if (productCheck.rows.length > 0) {
          const product = productCheck.rows[0];
          const tvaRate = parseFloat(product.tva_rate || '0');
          const itemTaxAmount = (item.total_price * tvaRate) / 100;
          totalTaxAmount += itemTaxAmount;
        }
      }

      const reasonValue = reason && reason.trim() ? reason.trim() : '';

      // Insert credit note with "Confirmée" status to track stock immediately
      const cnResult = await client.query(
        `INSERT INTO credit_notes (
          organization_id, number, original_invoice_id, client_id, amount, tax_amount,
          total_amount, reason, status, issue_date, due_date
        )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         RETURNING *`,
        [
          organizationId,
          creditNoteNumber,
          invoiceId,
          invoiceData.client_id,
          invoiceData.amount,
          totalTaxAmount,
          invoiceData.total_amount,
          reasonValue,
          'Confirmée',
          new Date().toISOString(),
          new Date().toISOString(),
        ]
      );

      const creditNoteId = cnResult.rows[0].id;

      // Insert credit note items and return stock
      for (const item of invoiceItems.rows) {
        await client.query(
          `INSERT INTO credit_note_items (
            credit_note_id, product_id, product_name, quantity, unit_price, discount, total_price
          )
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            creditNoteId,
            item.product_id,
            item.product_name,
            item.quantity,
            item.unit_price,
            item.discount || 0,
            item.total_price,
          ]
        );

        // Get product category and return stock for non-service products
        const productCheck = await client.query(
          `SELECT p.id, p.category_id, c.name as category_name
           FROM products p
           LEFT JOIN categories c ON p.category_id = c.id
           WHERE p.id = $1 AND p.organization_id = $2`,
          [item.product_id, organizationId]
        );

        if (productCheck.rows.length > 0) {
          const product = productCheck.rows[0];
          if (product.category_name !== 'Service') {
            await client.query(
              `UPDATE products 
               SET stock = stock + $1 
               WHERE id = $2 AND organization_id = $3`,
              [item.quantity, item.product_id, organizationId]
            );

            // Create stock movement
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
                'credit_note',
                creditNoteId,
                `CREDIT-${creditNoteId}`,
                'Retour de marchandise',
              ]
            );
          }
        }
      }

      await client.query('COMMIT');

      // Return the complete credit note
      return await this.getById(creditNoteId, organizationId);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async updateStatus(id: number, status: string, organizationId: number) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Get the current credit note
      const cnCheck = await client.query(
        'SELECT * FROM credit_notes WHERE id = $1 AND organization_id = $2',
        [id, organizationId]
      );

      if (cnCheck.rows.length === 0) {
        throw new Error('Credit note not found or does not belong to organization');
      }

      const currentCreditNote = cnCheck.rows[0];

      // Update credit note status
      await client.query(
        'UPDATE credit_notes SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND organization_id = $3',
        [status, id, organizationId]
      );

      // If status is being changed to "Confirmée" and wasn't already "Confirmée", return stock
      if (status === 'Confirmée' && currentCreditNote.status !== 'Confirmée') {
        const items = await client.query(
          'SELECT * FROM credit_note_items WHERE credit_note_id = $1',
          [id]
        );

        for (const item of items.rows) {
          const productCheck = await client.query(
            `SELECT p.id, p.category_id, c.name as category_name
             FROM products p
             LEFT JOIN categories c ON p.category_id = c.id
             WHERE p.id = $1 AND p.organization_id = $2`,
            [item.product_id, organizationId]
          );

          if (productCheck.rows.length > 0) {
            const product = productCheck.rows[0];
            if (product.category_name !== 'Service') {
              await client.query(
                `UPDATE products 
                 SET stock = stock + $1 
                 WHERE id = $2 AND organization_id = $3`,
                [item.quantity, item.product_id, organizationId]
              );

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
                  'credit_note',
                  id,
                  `CREDIT-${id}`,
                  'Retour de marchandise',
                ]
              );
            }
          }
        }
      }
      // If status is being changed from "Confirmée" to another status, remove the stock
      else if (currentCreditNote.status === 'Confirmée' && status !== 'Confirmée') {
        const items = await client.query(
          'SELECT * FROM credit_note_items WHERE credit_note_id = $1',
          [id]
        );

        for (const item of items.rows) {
          const productCheck = await client.query(
            `SELECT p.id, p.category_id, c.name as category_name
             FROM products p
             LEFT JOIN categories c ON p.category_id = c.id
             WHERE p.id = $1 AND p.organization_id = $2`,
            [item.product_id, organizationId]
          );

          if (productCheck.rows.length > 0) {
            const product = productCheck.rows[0];
            if (product.category_name !== 'Service') {
              await client.query(
                `UPDATE products 
                 SET stock = stock - $1 
                 WHERE id = $2 AND organization_id = $3`,
                [item.quantity, item.product_id, organizationId]
              );

              await client.query(
                `INSERT INTO stock_movements (
                  product_id, product_name, quantity, movement_type, source_type, source_id, reference, reason
                )
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
                [
                  item.product_id,
                  item.product_name,
                  item.quantity,
                  'OUT',
                  'credit_note_cancellation',
                  id,
                  `CREDIT-${id}`,
                  status === 'Annulée'
                    ? "Annulation de facture d'avoir"
                    : "Modification de statut de facture d'avoir",
                ]
              );
            }
          }
        }
      }

      await client.query('COMMIT');

      // Return the updated credit note
      return await this.getById(id, organizationId);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}

