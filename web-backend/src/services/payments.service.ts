import { pool } from '../config/database';
import { PaymentReferenceNumberingService } from './payment-reference-numbering.service';

// Helper function to calculate invoice status based on payments
function calculateInvoiceStatus(
  totalAmount: number,
  totalPaid: number,
  dueDate: string | null
): string {
  const remainingAmount = totalAmount - totalPaid;

  if (remainingAmount <= 0) {
    return 'Payée';
  } else if (totalPaid > 0) {
    // Partially paid
    if (dueDate) {
      const due = new Date(dueDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      due.setHours(0, 0, 0, 0);

      if (due < today) {
        return 'En retard';
      }
    }
    return 'Partiellement payée';
  } else {
    // Not paid yet
    if (dueDate) {
      const due = new Date(dueDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      due.setHours(0, 0, 0, 0);

      if (due < today) {
        return 'En retard';
      }
    }
    return 'En attente';
  }
}

// ==================== CLIENT PAYMENTS ====================

export class ClientPaymentsService {
  static async getAll(organizationId: number, options: { page?: number; limit?: number } = {}) {
    const page = options.page || 1;
    const limit = options.limit || 100; // Default to 100 for now
    const offset = (page - 1) * limit;

    // Get total count
    const countResult = await pool.query(
      `SELECT COUNT(*) as total
       FROM client_payments cp
       WHERE cp.organization_id = $1`,
      [organizationId]
    );
    const total = parseInt(countResult.rows[0].total);

    // Get paginated payments
    const result = await pool.query(
      `SELECT 
        cp.*,
        c.name as client_name,
        c.company as client_company,
        i.number as invoice_number
       FROM client_payments cp
       LEFT JOIN clients c ON cp.client_id = c.id
       LEFT JOIN invoices i ON cp.invoice_id = i.id
       WHERE cp.organization_id = $1
       ORDER BY cp.payment_date DESC, cp.created_at DESC
       LIMIT $2 OFFSET $3`,
      [organizationId, limit, offset]
    );

    return {
      data: result.rows,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  static async getByInvoice(invoiceId: number, organizationId: number) {
    // Verify invoice belongs to organization
    const invoiceCheck = await pool.query(
      'SELECT id FROM invoices WHERE id = $1 AND organization_id = $2',
      [invoiceId, organizationId]
    );

    if (invoiceCheck.rows.length === 0) {
      return [];
    }

    const result = await pool.query(
      `SELECT 
        cp.*,
        c.name as client_name,
        c.company as client_company
       FROM client_payments cp
       LEFT JOIN clients c ON cp.client_id = c.id
       WHERE cp.invoice_id = $1 AND cp.organization_id = $2
       ORDER BY cp.payment_date DESC, cp.created_at DESC`,
      [invoiceId, organizationId]
    );

    return result.rows;
  }

  static async getById(id: number, organizationId: number) {
    const result = await pool.query(
      `SELECT 
        cp.*,
        c.name as client_name,
        c.company as client_company,
        i.number as invoice_number
       FROM client_payments cp
       LEFT JOIN clients c ON cp.client_id = c.id
       LEFT JOIN invoices i ON cp.invoice_id = i.id
       WHERE cp.id = $1 AND cp.organization_id = $2`,
      [id, organizationId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return result.rows[0];
  }

  static async create(data: any, organizationId: number) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Validate required fields
      if (!data.invoiceId) {
        throw new Error('Invoice ID is required');
      }

      if (!data.paymentMethod) {
        throw new Error('Payment method is required');
      }

      if (!data.amount || data.amount <= 0) {
        throw new Error('Payment amount must be greater than 0');
      }

      // Verify invoice belongs to organization
      const invoiceCheck = await client.query(
        'SELECT total_amount, status, due_date FROM invoices WHERE id = $1 AND organization_id = $2',
        [data.invoiceId, organizationId]
      );

      if (invoiceCheck.rows.length === 0) {
        throw new Error('Invoice not found or does not belong to organization');
      }

      const invoice = invoiceCheck.rows[0];

      // Calculate existing payments total
      const paymentsResult = await client.query(
        `SELECT COALESCE(SUM(amount), 0) as total_paid
         FROM client_payments
         WHERE invoice_id = $1 AND organization_id = $2`,
        [data.invoiceId, organizationId]
      );

      const currentTotalPaid = parseFloat(paymentsResult.rows[0].total_paid || '0');
      const remainingAmount = parseFloat(invoice.total_amount) - currentTotalPaid;

      // Validate payment amount doesn't exceed remaining balance
      if (data.amount > remainingAmount) {
        throw new Error(
          `Payment amount (${data.amount.toFixed(3)}) exceeds remaining balance (${remainingAmount.toFixed(3)})`
        );
      }

      // Generate payment reference
      let paymentReference = null;
      if (data.paymentMethod) {
        paymentReference = await PaymentReferenceNumberingService.generatePaymentReference(
          data.paymentMethod,
          organizationId
        );
      }

      // Insert payment
      const paymentResult = await client.query(
        `INSERT INTO client_payments (
          organization_id, client_id, invoice_id, amount, payment_date,
          payment_method, reference, notes
        )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [
          organizationId,
          data.clientId,
          data.invoiceId,
          data.amount,
          data.paymentDate || new Date().toISOString(),
          data.paymentMethod,
          paymentReference,
          data.notes || null,
        ]
      );

      // Recalculate total paid and update invoice status
      const totalPaidResult = await client.query(
        `SELECT COALESCE(SUM(amount), 0) as total_paid
         FROM client_payments
         WHERE invoice_id = $1 AND organization_id = $2`,
        [data.invoiceId, organizationId]
      );

      const totalPaid = parseFloat(totalPaidResult.rows[0].total_paid || '0');
      const newStatus = calculateInvoiceStatus(
        parseFloat(invoice.total_amount),
        totalPaid,
        invoice.due_date
      );

      // Update invoice status
      await client.query(
        `UPDATE invoices SET status = $1 WHERE id = $2 AND organization_id = $3`,
        [newStatus, data.invoiceId, organizationId]
      );

      await client.query('COMMIT');

      // Return the created payment with joined data
      return await this.getById(paymentResult.rows[0].id, organizationId);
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

      // Get existing payment
      const existingPayment = await client.query(
        'SELECT invoice_id, reference FROM client_payments WHERE id = $1 AND organization_id = $2',
        [id, organizationId]
      );

      if (existingPayment.rows.length === 0) {
        throw new Error('Payment not found or does not belong to organization');
      }

      const oldPayment = existingPayment.rows[0];
      const oldInvoiceId = oldPayment.invoice_id;

      // Validate required fields
      if (!data.invoiceId) {
        throw new Error('Invoice ID is required');
      }

      if (!data.paymentMethod) {
        throw new Error('Payment method is required');
      }

      if (!data.amount || data.amount <= 0) {
        throw new Error('Payment amount must be greater than 0');
      }

      // Get invoice
      const invoiceCheck = await client.query(
        'SELECT total_amount, status, due_date FROM invoices WHERE id = $1 AND organization_id = $2',
        [data.invoiceId, organizationId]
      );

      if (invoiceCheck.rows.length === 0) {
        throw new Error('Invoice not found or does not belong to organization');
      }

      const invoice = invoiceCheck.rows[0];

      // Calculate existing payments total excluding current payment
      const paymentsResult = await client.query(
        `SELECT COALESCE(SUM(amount), 0) as total_paid
         FROM client_payments
         WHERE invoice_id = $1 AND organization_id = $2 AND id != $3`,
        [data.invoiceId, organizationId, id]
      );

      const currentTotalPaid = parseFloat(paymentsResult.rows[0].total_paid || '0');
      const remainingAmount = parseFloat(invoice.total_amount) - currentTotalPaid;

      // Validate payment amount
      if (data.amount > remainingAmount) {
        throw new Error(
          `Payment amount (${data.amount.toFixed(3)}) exceeds remaining balance (${remainingAmount.toFixed(3)})`
        );
      }

      // Preserve reference or generate new one
      let paymentReference = oldPayment.reference;
      if (!paymentReference && data.paymentMethod) {
        paymentReference = await PaymentReferenceNumberingService.generatePaymentReference(
          data.paymentMethod,
          organizationId
        );
      }

      // Update payment
      await client.query(
        `UPDATE client_payments
         SET client_id = $1, invoice_id = $2, amount = $3, payment_date = $4,
             payment_method = $5, reference = $6, notes = $7
         WHERE id = $8 AND organization_id = $9`,
        [
          data.clientId,
          data.invoiceId,
          data.amount,
          data.paymentDate,
          data.paymentMethod,
          paymentReference,
          data.notes || null,
          id,
          organizationId,
        ]
      );

      // Update invoice statuses (old and new if changed)
      const invoiceIds = new Set([oldInvoiceId, data.invoiceId]);

      for (const invoiceId of invoiceIds) {
        const totalPaidResult = await client.query(
          `SELECT COALESCE(SUM(amount), 0) as total_paid
           FROM client_payments
           WHERE invoice_id = $1 AND organization_id = $2`,
          [invoiceId, organizationId]
        );

        const invoiceInfo = await client.query(
          'SELECT total_amount, due_date FROM invoices WHERE id = $1 AND organization_id = $2',
          [invoiceId, organizationId]
        );

        if (invoiceInfo.rows.length > 0) {
          const inv = invoiceInfo.rows[0];
          const totalPaid = parseFloat(totalPaidResult.rows[0].total_paid || '0');
          const newStatus = calculateInvoiceStatus(
            parseFloat(inv.total_amount),
            totalPaid,
            inv.due_date
          );

          await client.query(
            `UPDATE invoices SET status = $1 WHERE id = $2 AND organization_id = $3`,
            [newStatus, invoiceId, organizationId]
          );
        }
      }

      await client.query('COMMIT');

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

      // Get payment to find associated invoice
      const paymentResult = await client.query(
        'SELECT invoice_id FROM client_payments WHERE id = $1 AND organization_id = $2',
        [id, organizationId]
      );

      if (paymentResult.rows.length === 0) {
        throw new Error('Payment not found or does not belong to organization');
      }

      const payment = paymentResult.rows[0];

      // Delete payment
      await client.query(
        'DELETE FROM client_payments WHERE id = $1 AND organization_id = $2',
        [id, organizationId]
      );

      // Update invoice status if invoiceId exists
      if (payment.invoice_id) {
        const totalPaidResult = await client.query(
          `SELECT COALESCE(SUM(amount), 0) as total_paid
           FROM client_payments
           WHERE invoice_id = $1 AND organization_id = $2`,
          [payment.invoice_id, organizationId]
        );

        const invoiceInfo = await client.query(
          'SELECT total_amount, due_date FROM invoices WHERE id = $1 AND organization_id = $2',
          [payment.invoice_id, organizationId]
        );

        if (invoiceInfo.rows.length > 0) {
          const invoice = invoiceInfo.rows[0];
          const totalPaid = parseFloat(totalPaidResult.rows[0].total_paid || '0');
          const newStatus = calculateInvoiceStatus(
            parseFloat(invoice.total_amount),
            totalPaid,
            invoice.due_date
          );

          await client.query(
            `UPDATE invoices SET status = $1 WHERE id = $2 AND organization_id = $3`,
            [newStatus, payment.invoice_id, organizationId]
          );
        }
      }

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

// ==================== SUPPLIER PAYMENTS ====================

export class SupplierPaymentsService {
  static async getAll(organizationId: number, options: { page?: number; limit?: number } = {}) {
    const page = options.page || 1;
    const limit = options.limit || 100;
    const offset = (page - 1) * limit;

    // Get total count
    const countResult = await pool.query(
      `SELECT COUNT(*) as total
       FROM supplier_payments sp
       WHERE sp.organization_id = $1`,
      [organizationId]
    );
    const total = parseInt(countResult.rows[0].total);

    // Get paginated payments
    const result = await pool.query(
      `SELECT 
        sp.*,
        s.name as supplier_name,
        s.company as supplier_company,
        si.invoice_number
       FROM supplier_payments sp
       LEFT JOIN suppliers s ON sp.supplier_id = s.id
       LEFT JOIN supplier_invoices si ON sp.invoice_id = si.id
       WHERE sp.organization_id = $1
       ORDER BY sp.payment_date DESC, sp.created_at DESC
       LIMIT $2 OFFSET $3`,
      [organizationId, limit, offset]
    );

    return {
      data: result.rows,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  static async getByInvoice(invoiceId: number, organizationId: number) {
    // Verify invoice belongs to organization
    const invoiceCheck = await pool.query(
      'SELECT id FROM supplier_invoices WHERE id = $1 AND organization_id = $2',
      [invoiceId, organizationId]
    );

    if (invoiceCheck.rows.length === 0) {
      return [];
    }

    const result = await pool.query(
      `SELECT 
        sp.*,
        s.name as supplier_name,
        s.company as supplier_company
       FROM supplier_payments sp
       LEFT JOIN suppliers s ON sp.supplier_id = s.id
       WHERE sp.invoice_id = $1 AND sp.organization_id = $2
       ORDER BY sp.payment_date DESC, sp.created_at DESC`,
      [invoiceId, organizationId]
    );

    return result.rows;
  }

  static async getById(id: number, organizationId: number) {
    const result = await pool.query(
      `SELECT 
        sp.*,
        s.name as supplier_name,
        s.company as supplier_company,
        si.invoice_number
       FROM supplier_payments sp
       LEFT JOIN suppliers s ON sp.supplier_id = s.id
       LEFT JOIN supplier_invoices si ON sp.invoice_id = si.id
       WHERE sp.id = $1 AND sp.organization_id = $2`,
      [id, organizationId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return result.rows[0];
  }

  static async create(data: any, organizationId: number) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Validate required fields
      if (!data.invoiceId) {
        throw new Error('Invoice ID is required');
      }

      if (!data.paymentMethod) {
        throw new Error('Payment method is required');
      }

      if (!data.amount || data.amount <= 0) {
        throw new Error('Payment amount must be greater than 0');
      }

      // Get invoice with RAS info
      const invoiceCheck = await client.query(
        `SELECT total_amount, status, due_date, ras_enabled, ras_rate, ras_amount, net_amount_after_ras
         FROM supplier_invoices
         WHERE id = $1 AND organization_id = $2`,
        [data.invoiceId, organizationId]
      );

      if (invoiceCheck.rows.length === 0) {
        throw new Error('Supplier invoice not found or does not belong to organization');
      }

      const invoice = invoiceCheck.rows[0];

      // Determine invoice amount to use (net after RAS if RAS enabled, otherwise total)
      const invoiceAmount =
        invoice.ras_enabled && invoice.net_amount_after_ras !== null
          ? parseFloat(invoice.net_amount_after_ras)
          : parseFloat(invoice.total_amount);

      // Calculate existing payments total
      const paymentsResult = await client.query(
        `SELECT COALESCE(SUM(amount), 0) as total_paid
         FROM supplier_payments
         WHERE invoice_id = $1 AND organization_id = $2`,
        [data.invoiceId, organizationId]
      );

      const currentTotalPaid = parseFloat(paymentsResult.rows[0].total_paid || '0');
      const remainingAmount = invoiceAmount - currentTotalPaid;

      // Validate payment amount
      if (data.amount > remainingAmount) {
        throw new Error(
          `Payment amount (${data.amount.toFixed(3)}) exceeds remaining balance (${remainingAmount.toFixed(3)})`
        );
      }

      // Calculate RAS amounts if invoice has RAS
      let rasAmount = 0;
      let netAmountAfterRas = data.amount;

      if (invoice.ras_enabled && invoice.ras_rate) {
        const netAmount = invoice.net_amount_after_ras || invoice.total_amount;
        if (data.amount >= netAmount) {
          // Full payment
          rasAmount = parseFloat(invoice.ras_amount || '0');
          netAmountAfterRas = parseFloat(invoice.net_amount_after_ras || data.amount);
        } else {
          // Partial payment - calculate proportional RAS
          const paymentRatio = data.amount / parseFloat(netAmount);
          rasAmount = parseFloat(invoice.ras_amount || '0') * paymentRatio;
          netAmountAfterRas = data.amount;
        }
      }

      // Generate payment reference
      let paymentReference = null;
      if (data.paymentMethod) {
        paymentReference = await PaymentReferenceNumberingService.generatePaymentReference(
          data.paymentMethod,
          organizationId
        );
      }

      // Insert payment
      const paymentResult = await client.query(
        `INSERT INTO supplier_payments (
          organization_id, supplier_id, invoice_id, amount, ras_amount, net_amount_after_ras,
          payment_date, payment_method, reference, notes
        )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING *`,
        [
          organizationId,
          data.supplierId,
          data.invoiceId,
          data.amount,
          rasAmount,
          netAmountAfterRas,
          data.paymentDate || new Date().toISOString(),
          data.paymentMethod,
          paymentReference,
          data.notes || null,
        ]
      );

      // Recalculate total paid and update invoice status
      const totalPaidResult = await client.query(
        `SELECT COALESCE(SUM(amount), 0) as total_paid
         FROM supplier_payments
         WHERE invoice_id = $1 AND organization_id = $2`,
        [data.invoiceId, organizationId]
      );

      const totalPaid = parseFloat(totalPaidResult.rows[0].total_paid || '0');
      const newStatus = calculateInvoiceStatus(
        invoiceAmount,
        totalPaid,
        invoice.due_date
      );

      // Update supplier invoice status
      await client.query(
        `UPDATE supplier_invoices SET status = $1 WHERE id = $2 AND organization_id = $3`,
        [newStatus, data.invoiceId, organizationId]
      );

      await client.query('COMMIT');

      return await this.getById(paymentResult.rows[0].id, organizationId);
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

      // Get existing payment
      const existingPayment = await client.query(
        'SELECT invoice_id, reference FROM supplier_payments WHERE id = $1 AND organization_id = $2',
        [id, organizationId]
      );

      if (existingPayment.rows.length === 0) {
        throw new Error('Payment not found or does not belong to organization');
      }

      const oldPayment = existingPayment.rows[0];
      const oldInvoiceId = oldPayment.invoice_id;

      // Validate required fields
      if (!data.invoiceId) {
        throw new Error('Invoice ID is required');
      }

      if (!data.paymentMethod) {
        throw new Error('Payment method is required');
      }

      if (!data.amount || data.amount <= 0) {
        throw new Error('Payment amount must be greater than 0');
      }

      // Get invoice with RAS info
      const invoiceCheck = await client.query(
        `SELECT total_amount, status, due_date, ras_enabled, ras_rate, ras_amount, net_amount_after_ras
         FROM supplier_invoices
         WHERE id = $1 AND organization_id = $2`,
        [data.invoiceId, organizationId]
      );

      if (invoiceCheck.rows.length === 0) {
        throw new Error('Supplier invoice not found or does not belong to organization');
      }

      const invoice = invoiceCheck.rows[0];

      // Determine invoice amount
      const invoiceAmount =
        invoice.ras_enabled && invoice.net_amount_after_ras !== null
          ? parseFloat(invoice.net_amount_after_ras)
          : parseFloat(invoice.total_amount);

      // Calculate existing payments total excluding current payment
      const paymentsResult = await client.query(
        `SELECT COALESCE(SUM(amount), 0) as total_paid
         FROM supplier_payments
         WHERE invoice_id = $1 AND organization_id = $2 AND id != $3`,
        [data.invoiceId, organizationId, id]
      );

      const currentTotalPaid = parseFloat(paymentsResult.rows[0].total_paid || '0');
      const remainingAmount = invoiceAmount - currentTotalPaid;

      // Validate payment amount
      if (data.amount > remainingAmount) {
        throw new Error(
          `Payment amount (${data.amount.toFixed(3)}) exceeds remaining balance (${remainingAmount.toFixed(3)})`
        );
      }

      // Calculate RAS amounts
      let rasAmount = 0;
      let netAmountAfterRas = data.amount;

      if (invoice.ras_enabled && invoice.ras_rate) {
        const netAmount = invoice.net_amount_after_ras || invoice.total_amount;
        if (data.amount >= netAmount) {
          rasAmount = parseFloat(invoice.ras_amount || '0');
          netAmountAfterRas = parseFloat(invoice.net_amount_after_ras || data.amount);
        } else {
          const paymentRatio = data.amount / parseFloat(netAmount);
          rasAmount = parseFloat(invoice.ras_amount || '0') * paymentRatio;
          netAmountAfterRas = data.amount;
        }
      }

      // Preserve reference or generate new one
      let paymentReference = oldPayment.reference;
      if (!paymentReference && data.paymentMethod) {
        paymentReference = await PaymentReferenceNumberingService.generatePaymentReference(
          data.paymentMethod,
          organizationId
        );
      }

      // Update payment
      await client.query(
        `UPDATE supplier_payments
         SET supplier_id = $1, invoice_id = $2, amount = $3, ras_amount = $4,
             net_amount_after_ras = $5, payment_date = $6, payment_method = $7,
             reference = $8, notes = $9
         WHERE id = $10 AND organization_id = $11`,
        [
          data.supplierId,
          data.invoiceId,
          data.amount,
          rasAmount,
          netAmountAfterRas,
          data.paymentDate,
          data.paymentMethod,
          paymentReference,
          data.notes || null,
          id,
          organizationId,
        ]
      );

      // Update invoice statuses (old and new if changed)
      const invoiceIds = new Set([oldInvoiceId, data.invoiceId]);

      for (const invoiceId of invoiceIds) {
        const totalPaidResult = await client.query(
          `SELECT COALESCE(SUM(amount), 0) as total_paid
           FROM supplier_payments
           WHERE invoice_id = $1 AND organization_id = $2`,
          [invoiceId, organizationId]
        );

        const invoiceInfo = await client.query(
          `SELECT total_amount, due_date, ras_enabled, net_amount_after_ras
           FROM supplier_invoices
           WHERE id = $1 AND organization_id = $2`,
          [invoiceId, organizationId]
        );

        if (invoiceInfo.rows.length > 0) {
          const inv = invoiceInfo.rows[0];
          const invAmount =
            inv.ras_enabled && inv.net_amount_after_ras !== null
              ? parseFloat(inv.net_amount_after_ras)
              : parseFloat(inv.total_amount);
          const totalPaid = parseFloat(totalPaidResult.rows[0].total_paid || '0');
          const newStatus = calculateInvoiceStatus(invAmount, totalPaid, inv.due_date);

          await client.query(
            `UPDATE supplier_invoices SET status = $1 WHERE id = $2 AND organization_id = $3`,
            [newStatus, invoiceId, organizationId]
          );
        }
      }

      await client.query('COMMIT');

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

      // Get payment to find associated invoice
      const paymentResult = await client.query(
        'SELECT invoice_id FROM supplier_payments WHERE id = $1 AND organization_id = $2',
        [id, organizationId]
      );

      if (paymentResult.rows.length === 0) {
        throw new Error('Payment not found or does not belong to organization');
      }

      const payment = paymentResult.rows[0];

      // Delete payment
      await client.query(
        'DELETE FROM supplier_payments WHERE id = $1 AND organization_id = $2',
        [id, organizationId]
      );

      // Update invoice status if invoiceId exists
      if (payment.invoice_id) {
        const totalPaidResult = await client.query(
          `SELECT COALESCE(SUM(amount), 0) as total_paid
           FROM supplier_payments
           WHERE invoice_id = $1 AND organization_id = $2`,
          [payment.invoice_id, organizationId]
        );

        const invoiceInfo = await client.query(
          `SELECT total_amount, due_date, ras_enabled, net_amount_after_ras
           FROM supplier_invoices
           WHERE id = $1 AND organization_id = $2`,
          [payment.invoice_id, organizationId]
        );

        if (invoiceInfo.rows.length > 0) {
          const invoice = invoiceInfo.rows[0];
          const invAmount =
            invoice.ras_enabled && invoice.net_amount_after_ras !== null
              ? parseFloat(invoice.net_amount_after_ras)
              : parseFloat(invoice.total_amount);
          const totalPaid = parseFloat(totalPaidResult.rows[0].total_paid || '0');
          const newStatus = calculateInvoiceStatus(
            invAmount,
            totalPaid,
            invoice.due_date
          );

          await client.query(
            `UPDATE supplier_invoices SET status = $1 WHERE id = $2 AND organization_id = $3`,
            [newStatus, payment.invoice_id, organizationId]
          );
        }
      }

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

