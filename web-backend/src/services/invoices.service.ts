import { pool } from '../config/database';
import { DocumentNumberingService } from './document-numbering.service';

export class InvoicesService {
  static async getAll(organizationId: number) {
    const result = await pool.query(
      `SELECT i.*, c.name as client_name, c.company as client_company,
              c.email as client_email, c.phone as client_phone,
              c.address as client_address, c.tax_id as client_tax_id
       FROM invoices i
       JOIN clients c ON i.client_id = c.id
       WHERE i.organization_id = $1
       ORDER BY i.issue_date DESC`,
      [organizationId]
    );

    // Get items for each invoice
    const invoicesWithItems = await Promise.all(
      result.rows.map(async (invoice) => {
        const items = await pool.query(
          'SELECT * FROM invoice_items WHERE invoice_id = $1',
          [invoice.id]
        );
        return {
          ...invoice,
          items: items.rows,
        };
      })
    );

    return invoicesWithItems;
  }

  static async getById(id: number, organizationId: number) {
    const result = await pool.query(
      `SELECT i.*, c.name as client_name, c.company as client_company,
              c.email as client_email, c.phone as client_phone,
              c.address as client_address, c.tax_id as client_tax_id
       FROM invoices i
       JOIN clients c ON i.client_id = c.id
       WHERE i.id = $1 AND i.organization_id = $2`,
      [id, organizationId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const invoice = result.rows[0];

    // Get items
    const items = await pool.query('SELECT * FROM invoice_items WHERE invoice_id = $1', [id]);

    return {
      ...invoice,
      items: items.rows,
    };
  }

  static async getItems(invoiceId: number, organizationId: number) {
    // Verify invoice belongs to organization
    const invoiceCheck = await pool.query(
      'SELECT id FROM invoices WHERE id = $1 AND organization_id = $2',
      [invoiceId, organizationId]
    );

    if (invoiceCheck.rows.length === 0) {
      return [];
    }

    const result = await pool.query('SELECT * FROM invoice_items WHERE invoice_id = $1', [
      invoiceId,
    ]);
    return result.rows;
  }

  static async create(data: any, organizationId: number) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Get company FODEC rate
      const settingsResult = await client.query(
        'SELECT fodec_rate FROM companies WHERE organization_id = $1 LIMIT 1',
        [organizationId]
      );
      const fodecRate = parseFloat(settingsResult.rows[0]?.fodec_rate || '1.0');

      // Verify client belongs to organization
      const clientCheck = await client.query(
        'SELECT id FROM clients WHERE id = $1 AND organization_id = $2',
        [data.clientId, organizationId]
      );

      if (clientCheck.rows.length === 0) {
        throw new Error('Client not found or does not belong to organization');
      }

      // Generate invoice number if not provided
      let invoiceNumber = data.number;
      if (!invoiceNumber) {
        invoiceNumber = await DocumentNumberingService.generateDocumentNumber(
          'FAC',
          organizationId
        );
      }

      let totalTaxAmount = 0;
      let totalFodecAmount = 0;

      // If creating from sale, get items from sale
      if (data.saleId) {
        const saleCheck = await client.query(
          'SELECT * FROM sales WHERE id = $1 AND organization_id = $2',
          [data.saleId, organizationId]
        );

        if (saleCheck.rows.length === 0) {
          throw new Error('Sale not found or does not belong to organization');
        }

        const saleItems = await client.query(
          `SELECT si.*, p.fodec_applicable, t.rate as tva_rate
           FROM sale_items si
           LEFT JOIN products p ON si.product_id = p.id
           LEFT JOIN tva t ON p.tva_id = t.id
           WHERE si.sale_id = $1`,
          [data.saleId]
        );

        for (const item of saleItems.rows) {
          const tvaRate = parseFloat(item.tva_rate || '0');
          const itemTaxAmount = (item.total_price * tvaRate) / 100;
          totalTaxAmount += itemTaxAmount;

          if (item.fodec_applicable) {
            const itemFodecAmount = (item.total_price * fodecRate) / 100;
            totalFodecAmount += itemFodecAmount;
          }
        }
      } else if (data.items && Array.isArray(data.items)) {
        // Calculate tax and FODEC for directly passed items
        for (const item of data.items) {
          const productCheck = await client.query(
            `SELECT p.fodec_applicable, t.rate as tva_rate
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

            if (product.fodec_applicable) {
              const itemFodecAmount = (item.totalPrice * fodecRate) / 100;
              totalFodecAmount += itemFodecAmount;
            }
          }
        }
      }

      // Use provided fodecAmount if available, otherwise use calculated one
      const finalFodecAmount = data.fodecAmount !== undefined ? data.fodecAmount : totalFodecAmount;

      // Calculate total amount
      let finalTotalAmount = data.totalAmount;
      if (data.fodecAmount === undefined) {
        finalTotalAmount = data.amount + totalTaxAmount + finalFodecAmount;
      }

      // Insert invoice
      const invoiceResult = await client.query(
        `INSERT INTO invoices (
          organization_id, number, sale_id, quote_id, client_id, amount, tax_amount, 
          fodec_amount, total_amount, status, issue_date, due_date
        )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         RETURNING *`,
        [
          organizationId,
          invoiceNumber,
          data.saleId || null,
          data.quoteId || null,
          data.clientId,
          data.amount,
          totalTaxAmount,
          finalFodecAmount,
          finalTotalAmount,
          data.status || 'En attente',
          new Date().toISOString(),
          data.dueDate || null,
        ]
      );

      const invoiceId = invoiceResult.rows[0].id;

      // Insert invoice items
      if (data.saleId) {
        const saleItems = await client.query('SELECT * FROM sale_items WHERE sale_id = $1', [
          data.saleId,
        ]);

        for (const item of saleItems.rows) {
          await client.query(
            `INSERT INTO invoice_items (
              invoice_id, product_id, product_name, quantity, unit_price, discount, total_price, fodec_applicable
            )
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [
              invoiceId,
              item.product_id,
              item.product_name,
              item.quantity,
              item.unit_price,
              item.discount || 0,
              item.total_price,
              item.fodec_applicable || false,
            ]
          );
        }
      } else if (data.items && Array.isArray(data.items)) {
        for (const item of data.items) {
          await client.query(
            `INSERT INTO invoice_items (
              invoice_id, product_id, product_name, quantity, unit_price, discount, total_price, fodec_applicable
            )
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [
              invoiceId,
              item.productId,
              item.productName,
              item.quantity,
              item.unitPrice,
              item.discount || 0,
              item.totalPrice,
              item.fodecApplicable || false,
            ]
          );
        }
      }

      await client.query('COMMIT');

      // Return the complete invoice
      return await this.getById(invoiceId, organizationId);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async generateFromSale(saleId: number, organizationId: number) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Get the sale with client information
      const sale = await client.query(
        `SELECT s.*, c.name as client_name, c.company as client_company,
                c.email as client_email, c.phone as client_phone,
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

      // Generate invoice number
      const invoiceNumber = await DocumentNumberingService.generateDocumentNumber(
        'FAC',
        organizationId
      );

      // Calculate amounts
      const fodecAmount = parseFloat(saleData.fodec_amount || '0');
      const taxAmount = parseFloat(saleData.tax_amount || '0');
      const htAmount =
        parseFloat(saleData.total_amount || '0') - taxAmount - fodecAmount;

      // Insert invoice
      const invoiceResult = await client.query(
        `INSERT INTO invoices (
          organization_id, number, sale_id, client_id, amount, tax_amount,
          fodec_amount, total_amount, status, issue_date, due_date
        )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         RETURNING *`,
        [
          organizationId,
          invoiceNumber,
          saleId,
          saleData.client_id,
          htAmount,
          taxAmount,
          fodecAmount,
          saleData.total_amount,
          'En attente',
          new Date().toISOString(),
          new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days from now
        ]
      );

      const invoiceId = invoiceResult.rows[0].id;

      // Get sale items and insert as invoice items
      const saleItems = await client.query('SELECT * FROM sale_items WHERE sale_id = $1', [
        saleId,
      ]);

      for (const item of saleItems.rows) {
        await client.query(
          `INSERT INTO invoice_items (
            invoice_id, product_id, product_name, quantity, unit_price, discount, total_price, fodec_applicable
          )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            invoiceId,
            item.product_id,
            item.product_name,
            item.quantity,
            item.unit_price,
            item.discount || 0,
            item.total_price,
            item.fodec_applicable || false,
          ]
        );
      }

      await client.query('COMMIT');

      // Return the complete invoice
      return await this.getById(invoiceId, organizationId);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async generateFromQuote(quoteId: number, organizationId: number) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Get the quote with client information
      const quote = await client.query(
        `SELECT q.*, c.name as client_name, c.company as client_company,
                c.email as client_email, c.phone as client_phone,
                c.address as client_address, c.tax_id as client_tax_id
         FROM quotes q
         JOIN clients c ON q.client_id = c.id
         WHERE q.id = $1 AND q.organization_id = $2`,
        [quoteId, organizationId]
      );

      if (quote.rows.length === 0) {
        throw new Error('Quote not found or does not belong to organization');
      }

      const quoteData = quote.rows[0];

      // Get company FODEC rate
      const settingsResult = await client.query(
        'SELECT fodec_rate FROM companies WHERE organization_id = $1 LIMIT 1',
        [organizationId]
      );
      const fodecRate = parseFloat(settingsResult.rows[0]?.fodec_rate || '1.0');

      // Generate invoice number
      const invoiceNumber = await DocumentNumberingService.generateDocumentNumber(
        'FAC',
        organizationId
      );

      // Get quote items and calculate FODEC
      const quoteItems = await client.query('SELECT * FROM quote_items WHERE quote_id = $1', [
        quoteId,
      ]);

      let totalFodecAmount = 0;
      for (const item of quoteItems.rows) {
        const productCheck = await client.query(
          'SELECT fodec_applicable FROM products WHERE id = $1 AND organization_id = $2',
          [item.product_id, organizationId]
        );

        if (productCheck.rows.length > 0 && productCheck.rows[0].fodec_applicable) {
          const itemFodecAmount = (item.total_price * fodecRate) / 100;
          totalFodecAmount += itemFodecAmount;
        }
      }

      const taxAmount = parseFloat(quoteData.tax_amount || '0');
      const htAmount = parseFloat(quoteData.amount || '0');
      const totalAmount = htAmount + taxAmount + totalFodecAmount;

      // Insert invoice
      const invoiceResult = await client.query(
        `INSERT INTO invoices (
          organization_id, number, quote_id, client_id, amount, tax_amount,
          fodec_amount, total_amount, status, issue_date, due_date
        )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         RETURNING *`,
        [
          organizationId,
          invoiceNumber,
          quoteId,
          quoteData.client_id,
          htAmount,
          taxAmount,
          totalFodecAmount,
          totalAmount,
          'En attente',
          new Date().toISOString(),
          quoteData.due_date || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        ]
      );

      const invoiceId = invoiceResult.rows[0].id;

      // Insert invoice items from quote items
      for (const item of quoteItems.rows) {
        const productCheck = await client.query(
          'SELECT fodec_applicable FROM products WHERE id = $1',
          [item.product_id]
        );

        await client.query(
          `INSERT INTO invoice_items (
            invoice_id, product_id, product_name, quantity, unit_price, discount, total_price, fodec_applicable
          )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            invoiceId,
            item.product_id,
            item.product_name,
            item.quantity,
            item.unit_price,
            item.discount || 0,
            item.total_price,
            productCheck.rows[0]?.fodec_applicable || false,
          ]
        );
      }

      await client.query('COMMIT');

      // Return the complete invoice
      return await this.getById(invoiceId, organizationId);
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

      // Get the current invoice
      const invoiceCheck = await client.query(
        'SELECT * FROM invoices WHERE id = $1 AND organization_id = $2',
        [id, organizationId]
      );

      if (invoiceCheck.rows.length === 0) {
        throw new Error('Invoice not found or does not belong to organization');
      }

      const currentInvoice = invoiceCheck.rows[0];

      // Update invoice status
      await client.query(
        'UPDATE invoices SET status = $1 WHERE id = $2 AND organization_id = $3',
        [status, id, organizationId]
      );

      // If status is "Annulée" and there's an associated sale, restore stock
      if (status === 'Annulée' && currentInvoice.sale_id) {
        const saleItems = await client.query('SELECT * FROM sale_items WHERE sale_id = $1', [
          currentInvoice.sale_id,
        ]);

        for (const item of saleItems.rows) {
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
                  'invoice_cancellation',
                  currentInvoice.sale_id,
                  `SALE-${currentInvoice.sale_id}`,
                  'Vente annulée',
                ]
              );
            }
          }
        }
      }

      await client.query('COMMIT');

      // Return the updated invoice
      return await this.getById(id, organizationId);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}

