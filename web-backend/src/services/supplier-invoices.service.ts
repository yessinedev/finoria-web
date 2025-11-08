import { pool } from '../config/database';
import { DocumentNumberingService } from './document-numbering.service';

export class SupplierInvoicesService {
  static async getAll(organizationId: number) {
    const result = await pool.query(
      `SELECT si.*, s.name as supplier_name, s.company as supplier_company,
              s.email as supplier_email, s.phone as supplier_phone,
              s.address as supplier_address, s.tax_id as supplier_tax_id
       FROM supplier_invoices si
       JOIN suppliers s ON si.supplier_id = s.id
       WHERE si.organization_id = $1
       ORDER BY si.issue_date DESC`,
      [organizationId]
    );

    // Get items for each invoice
    const invoicesWithItems = await Promise.all(
      result.rows.map(async (invoice) => {
        const items = await pool.query(
          'SELECT * FROM supplier_invoice_items WHERE invoice_id = $1',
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
      `SELECT si.*, s.name as supplier_name, s.company as supplier_company,
              s.email as supplier_email, s.phone as supplier_phone,
              s.address as supplier_address, s.tax_id as supplier_tax_id
       FROM supplier_invoices si
       JOIN suppliers s ON si.supplier_id = s.id
       WHERE si.id = $1 AND si.organization_id = $2`,
      [id, organizationId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const invoice = result.rows[0];

    // Get items
    const items = await pool.query(
      'SELECT * FROM supplier_invoice_items WHERE invoice_id = $1',
      [id]
    );

    return {
      ...invoice,
      items: items.rows,
    };
  }

  static async getItems(invoiceId: number, organizationId: number) {
    // Verify invoice belongs to organization
    const invoiceCheck = await pool.query(
      'SELECT id FROM supplier_invoices WHERE id = $1 AND organization_id = $2',
      [invoiceId, organizationId]
    );

    if (invoiceCheck.rows.length === 0) {
      return [];
    }

    const result = await pool.query(
      'SELECT * FROM supplier_invoice_items WHERE invoice_id = $1',
      [invoiceId]
    );
    return result.rows;
  }

  static async create(data: any, organizationId: number) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Get company RAS rate
      const settingsResult = await client.query(
        'SELECT ras_rate FROM companies WHERE organization_id = $1 LIMIT 1',
        [organizationId]
      );
      const defaultRasRate = parseFloat(settingsResult.rows[0]?.ras_rate || '0');

      // Verify supplier belongs to organization
      const supplierCheck = await client.query(
        'SELECT id FROM suppliers WHERE id = $1 AND organization_id = $2',
        [data.supplierId, organizationId]
      );

      if (supplierCheck.rows.length === 0) {
        throw new Error('Supplier not found or does not belong to organization');
      }

      // Verify order belongs to organization if provided
      if (data.orderId) {
        const orderCheck = await client.query(
          'SELECT id FROM supplier_orders WHERE id = $1 AND organization_id = $2',
          [data.orderId, organizationId]
        );

        if (orderCheck.rows.length === 0) {
          throw new Error('Supplier order not found or does not belong to organization');
        }
      }

      // Generate invoice number
      const invoiceNumber = await DocumentNumberingService.generateDocumentNumber(
        'FF',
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

      // Calculate total amount
      const recalculatedTotalAmount = data.amount + totalTaxAmount;

      // Calculate RAS (Retenue à la Source) if enabled
      const rasEnabled = data.rasEnabled !== false;
      const rasRate = data.rasRate !== undefined ? data.rasRate : defaultRasRate;
      let rasAmount = 0;
      let netAmountAfterRas = recalculatedTotalAmount;

      if (rasEnabled && rasRate > 0) {
        rasAmount = (recalculatedTotalAmount * rasRate) / 100;
        netAmountAfterRas = recalculatedTotalAmount - rasAmount;
      }

      // Determine if we should update stock (skip if from reception note or order)
      const shouldUpdateStock = !data.skipStockUpdate;

      // Insert supplier invoice
      const invoiceResult = await client.query(
        `INSERT INTO supplier_invoices (
          organization_id, supplier_id, order_id, invoice_number, amount, tax_amount,
          total_amount, ras_enabled, ras_rate, ras_amount, net_amount_after_ras,
          status, issue_date, due_date, payment_date
        )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
         RETURNING *`,
        [
          organizationId,
          data.supplierId,
          data.orderId || null,
          invoiceNumber,
          data.amount,
          totalTaxAmount,
          recalculatedTotalAmount,
          rasEnabled,
          rasRate,
          rasAmount,
          netAmountAfterRas,
          data.status || 'En attente',
          data.issueDate || new Date().toISOString(),
          data.dueDate || null,
          data.paymentDate || null,
        ]
      );

      const invoiceId = invoiceResult.rows[0].id;

      // Insert invoice items and update stock if needed
      for (const item of data.items || []) {
        await client.query(
          `INSERT INTO supplier_invoice_items (
            invoice_id, product_id, product_name, quantity, unit_price, discount, total_price
          )
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            invoiceId,
            item.productId,
            item.productName,
            item.quantity,
            item.unitPrice,
            item.discount || 0,
            item.totalPrice,
          ]
        );

        // Update stock only if shouldUpdateStock is true
        if (shouldUpdateStock) {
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
            // Only update stock for non-service products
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
                  'supplier_invoice',
                  invoiceId,
                  `FINV-${invoiceId}`,
                  `Réception fournisseur - Facture ${invoiceNumber}`,
                ]
              );
            }
          }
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

  static async generateFromOrder(orderId: number, organizationId: number) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Get the supplier order
      const order = await client.query(
        `SELECT so.*, s.name as supplier_name, s.company as supplier_company,
                s.email as supplier_email, s.phone as supplier_phone,
                s.address as supplier_address, s.tax_id as supplier_tax_id
         FROM supplier_orders so
         JOIN suppliers s ON so.supplier_id = s.id
         WHERE so.id = $1 AND so.organization_id = $2`,
        [orderId, organizationId]
      );

      if (order.rows.length === 0) {
        throw new Error('Supplier order not found or does not belong to organization');
      }

      const orderData = order.rows[0];

      // Get order items
      const orderItems = await client.query(
        'SELECT * FROM supplier_order_items WHERE order_id = $1',
        [orderId]
      );

      // Get company RAS rate
      const settingsResult = await client.query(
        'SELECT ras_rate FROM companies WHERE organization_id = $1 LIMIT 1',
        [organizationId]
      );
      const defaultRasRate = parseFloat(settingsResult.rows[0]?.ras_rate || '0');

      // Generate invoice number
      const invoiceNumber = await DocumentNumberingService.generateDocumentNumber(
        'FF',
        organizationId
      );

      // Calculate tax amount (use order tax amount)
      const taxAmount = parseFloat(orderData.tax_amount || '0');
      const htAmount = parseFloat(orderData.total_amount || '0') - taxAmount;
      const totalAmount = parseFloat(orderData.total_amount || '0');

      // Calculate RAS
      const rasEnabled = true; // Default enabled when generating from order
      const rasRate = defaultRasRate;
      const rasAmount = rasRate > 0 ? (totalAmount * rasRate) / 100 : 0;
      const netAmountAfterRas = totalAmount - rasAmount;

      // Insert supplier invoice (skip stock update since it's from order)
      const invoiceResult = await client.query(
        `INSERT INTO supplier_invoices (
          organization_id, supplier_id, order_id, invoice_number, amount, tax_amount,
          total_amount, ras_enabled, ras_rate, ras_amount, net_amount_after_ras,
          status, issue_date, due_date
        )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
         RETURNING *`,
        [
          organizationId,
          orderData.supplier_id,
          orderId,
          invoiceNumber,
          htAmount,
          taxAmount,
          totalAmount,
          rasEnabled,
          rasRate,
          rasAmount,
          netAmountAfterRas,
          'En attente',
          new Date().toISOString(),
          null,
        ]
      );

      const invoiceId = invoiceResult.rows[0].id;

      // Insert invoice items (without stock update - stock already updated on order creation)
      for (const item of orderItems.rows) {
        await client.query(
          `INSERT INTO supplier_invoice_items (
            invoice_id, product_id, product_name, quantity, unit_price, discount, total_price
          )
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            invoiceId,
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

      // Return the complete invoice
      return await this.getById(invoiceId, organizationId);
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

      // Verify invoice belongs to organization
      const invoiceCheck = await client.query(
        'SELECT id FROM supplier_invoices WHERE id = $1 AND organization_id = $2',
        [id, organizationId]
      );

      if (invoiceCheck.rows.length === 0) {
        throw new Error('Supplier invoice not found or does not belong to organization');
      }

      // Calculate tax amount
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

      // Calculate RAS
      const rasEnabled = data.rasEnabled !== false;
      const rasRate = data.rasRate !== undefined ? data.rasRate : 0;
      let rasAmount = 0;
      let netAmountAfterRas = data.totalAmount || 0;

      if (rasEnabled && rasRate > 0) {
        rasAmount = ((data.totalAmount || 0) * rasRate) / 100;
        netAmountAfterRas = (data.totalAmount || 0) - rasAmount;
      }

      // Update supplier invoice
      await client.query(
        `UPDATE supplier_invoices 
         SET supplier_id = $1, order_id = $2, invoice_number = $3, amount = $4, tax_amount = $5,
             total_amount = $6, ras_enabled = $7, ras_rate = $8, ras_amount = $9,
             net_amount_after_ras = $10, status = $11, issue_date = $12, due_date = $13,
             payment_date = $14, updated_at = CURRENT_TIMESTAMP
         WHERE id = $15 AND organization_id = $16`,
        [
          data.supplierId,
          data.orderId || null,
          data.invoiceNumber,
          data.amount,
          totalTaxAmount,
          data.totalAmount,
          rasEnabled,
          rasRate,
          rasAmount,
          netAmountAfterRas,
          data.status,
          data.issueDate,
          data.dueDate || null,
          data.paymentDate || null,
          id,
          organizationId,
        ]
      );

      // Delete existing items and insert new ones
      if (data.items && Array.isArray(data.items)) {
        await client.query('DELETE FROM supplier_invoice_items WHERE invoice_id = $1', [id]);

        for (const item of data.items) {
          await client.query(
            `INSERT INTO supplier_invoice_items (
              invoice_id, product_id, product_name, quantity, unit_price, discount, total_price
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

      // Return the updated invoice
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
      `UPDATE supplier_invoices 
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
       FROM supplier_payments 
       WHERE invoice_id = $1 AND organization_id = $2`,
      [id, organizationId]
    );
    return parseInt(result.rows[0].count) === 0;
  }

  static async delete(id: number, organizationId: number) {
    const result = await pool.query(
      'DELETE FROM supplier_invoices WHERE id = $1 AND organization_id = $2 RETURNING id',
      [id, organizationId]
    );
    return result.rows.length > 0;
  }
}

