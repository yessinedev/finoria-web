import { pool } from '../config/database';
import { DocumentNumberingService } from './document-numbering.service';

export class ReceptionNotesService {
  static async getAll(organizationId: number) {
    const result = await pool.query(
      `SELECT rn.*, so.order_number as supplier_order_number, so.supplier_id,
              s.name as supplier_name, s.company as supplier_company,
              s.email as supplier_email, s.phone as supplier_phone,
              s.address as supplier_address
       FROM reception_notes rn
       JOIN supplier_orders so ON rn.supplier_order_id = so.id
       JOIN suppliers s ON so.supplier_id = s.id
       WHERE rn.organization_id = $1
       ORDER BY rn.reception_date DESC`,
      [organizationId]
    );

    // Get items for each reception note
    const notesWithItems = await Promise.all(
      result.rows.map(async (note) => {
        const items = await pool.query(
          'SELECT * FROM reception_note_items WHERE reception_note_id = $1',
          [note.id]
        );
        return {
          ...note,
          items: items.rows,
        };
      })
    );

    return notesWithItems;
  }

  static async getById(id: number, organizationId: number) {
    const result = await pool.query(
      `SELECT rn.*, so.order_number as supplier_order_number, so.supplier_id,
              s.name as supplier_name, s.company as supplier_company,
              s.email as supplier_email, s.phone as supplier_phone,
              s.address as supplier_address
       FROM reception_notes rn
       JOIN supplier_orders so ON rn.supplier_order_id = so.id
       JOIN suppliers s ON so.supplier_id = s.id
       WHERE rn.id = $1 AND rn.organization_id = $2`,
      [id, organizationId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const note = result.rows[0];

    // Get items
    const items = await pool.query(
      'SELECT * FROM reception_note_items WHERE reception_note_id = $1',
      [id]
    );

    return {
      ...note,
      items: items.rows,
    };
  }

  static async getByOrder(supplierOrderId: number, organizationId: number) {
    // Verify order belongs to organization
    const orderCheck = await pool.query(
      'SELECT id FROM supplier_orders WHERE id = $1 AND organization_id = $2',
      [supplierOrderId, organizationId]
    );

    if (orderCheck.rows.length === 0) {
      return null;
    }

    const result = await pool.query(
      `SELECT rn.*, so.order_number as supplier_order_number, so.supplier_id,
              s.name as supplier_name, s.company as supplier_company,
              s.email as supplier_email, s.phone as supplier_phone,
              s.address as supplier_address
       FROM reception_notes rn
       JOIN supplier_orders so ON rn.supplier_order_id = so.id
       JOIN suppliers s ON so.supplier_id = s.id
       WHERE rn.supplier_order_id = $1 AND rn.organization_id = $2
       ORDER BY rn.reception_date DESC`,
      [supplierOrderId, organizationId]
    );

    // Get items for each reception note
    const notesWithItems = await Promise.all(
      result.rows.map(async (note) => {
        const items = await pool.query(
          'SELECT * FROM reception_note_items WHERE reception_note_id = $1',
          [note.id]
        );
        return {
          ...note,
          items: items.rows,
        };
      })
    );

    return notesWithItems;
  }

  static async getItems(receptionNoteId: number, organizationId: number) {
    // Verify reception note belongs to organization
    const noteCheck = await pool.query(
      'SELECT id FROM reception_notes WHERE id = $1 AND organization_id = $2',
      [receptionNoteId, organizationId]
    );

    if (noteCheck.rows.length === 0) {
      return [];
    }

    const result = await pool.query(
      'SELECT * FROM reception_note_items WHERE reception_note_id = $1',
      [receptionNoteId]
    );
    return result.rows;
  }

  static async create(data: any, organizationId: number) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Verify supplier order belongs to organization
      const orderCheck = await client.query(
        'SELECT id, supplier_id FROM supplier_orders WHERE id = $1 AND organization_id = $2',
        [data.supplierOrderId, organizationId]
      );

      if (orderCheck.rows.length === 0) {
        throw new Error('Supplier order not found or does not belong to organization');
      }

      const orderData = orderCheck.rows[0];

      // Generate reception number
      const receptionNumber = await DocumentNumberingService.generateDocumentNumber(
        'BR',
        organizationId
      );

      // Insert reception note
      const noteResult = await client.query(
        `INSERT INTO reception_notes (
          organization_id, supplier_order_id, reception_number, driver_name,
          vehicle_registration, reception_date, notes
        )
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [
          organizationId,
          data.supplierOrderId,
          receptionNumber,
          data.driverName || null,
          data.vehicleRegistration || null,
          data.receptionDate || new Date().toISOString(),
          data.notes || null,
        ]
      );

      const noteId = noteResult.rows[0].id;

      // Insert reception note items and update stock
      for (const item of data.items || []) {
        // Verify product belongs to organization
        const productCheck = await client.query(
          `SELECT id, category
           FROM products
           WHERE id = $1 AND organization_id = $2`,
          [item.productId, organizationId]
        );

        if (productCheck.rows.length === 0) {
          throw new Error(`Product ${item.productId} not found or does not belong to organization`);
        }

        const product = productCheck.rows[0];

        // Insert reception note item
        await client.query(
          `INSERT INTO reception_note_items (
            reception_note_id, product_id, product_name, ordered_quantity,
            received_quantity, unit_price
          )
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            noteId,
            item.productId,
            item.productName,
            item.orderedQuantity,
            item.receivedQuantity,
            item.unitPrice,
          ]
        );

        // Update stock only for non-service products
        if (product.category !== 'Service') {
          // Update product stock
          await client.query(
            `UPDATE products 
             SET stock = stock + $1 
             WHERE id = $2 AND organization_id = $3`,
            [item.receivedQuantity, item.productId, organizationId]
          );

          // Create stock movement
          await client.query(
            `INSERT INTO stock_movements (
              organization_id, product_id, product_name, quantity, movement_type,
              source_type, source_id, reference, reason
            )
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
            [
              organizationId,
              item.productId,
              item.productName,
              item.receivedQuantity,
              'IN',
              'reception_note',
              noteId,
              `BR-${noteId}`,
              `Réception fournisseur - Bon de réception ${receptionNumber}`,
            ]
          );
        }
      }

      await client.query('COMMIT');

      // Return the complete reception note
      return await this.getById(noteId, organizationId);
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

      // Verify reception note belongs to organization
      const noteCheck = await client.query(
        'SELECT id FROM reception_notes WHERE id = $1 AND organization_id = $2',
        [id, organizationId]
      );

      if (noteCheck.rows.length === 0) {
        throw new Error('Reception note not found or does not belong to organization');
      }

      // Get existing items to reverse stock changes
      const existingItems = await client.query(
        'SELECT * FROM reception_note_items WHERE reception_note_id = $1',
        [id]
      );

      // Reverse stock changes for existing items
      for (const existingItem of existingItems.rows) {
        const productCheck = await client.query(
          `SELECT id, category
           FROM products
           WHERE id = $1 AND organization_id = $2`,
          [existingItem.product_id, organizationId]
        );

        if (productCheck.rows.length > 0) {
          const product = productCheck.rows[0];
          if (product.category !== 'Service') {
            // Reverse stock update
            await client.query(
              `UPDATE products 
               SET stock = stock - $1 
               WHERE id = $2 AND organization_id = $3`,
              [existingItem.received_quantity, existingItem.product_id, organizationId]
            );
          }
        }
      }

      // Update reception note
      await client.query(
        `UPDATE reception_notes 
         SET supplier_order_id = $1, driver_name = $2, vehicle_registration = $3,
             reception_date = $4, notes = $5
         WHERE id = $6 AND organization_id = $7`,
        [
          data.supplierOrderId,
          data.driverName || null,
          data.vehicleRegistration || null,
          data.receptionDate,
          data.notes || null,
          id,
          organizationId,
        ]
      );

      // Delete existing items
      await client.query('DELETE FROM reception_note_items WHERE reception_note_id = $1', [id]);

      // Insert new items and update stock
      for (const item of data.items || []) {
        // Verify product belongs to organization
        const productCheck = await client.query(
          `SELECT id, category
           FROM products
           WHERE id = $1 AND organization_id = $2`,
          [item.productId, organizationId]
        );

        if (productCheck.rows.length === 0) {
          throw new Error(`Product ${item.productId} not found or does not belong to organization`);
        }

        const product = productCheck.rows[0];

        // Insert reception note item
        await client.query(
          `INSERT INTO reception_note_items (
            reception_note_id, product_id, product_name, ordered_quantity,
            received_quantity, unit_price
          )
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            id,
            item.productId,
            item.productName,
            item.orderedQuantity,
            item.receivedQuantity,
            item.unitPrice,
          ]
        );

        // Update stock only for non-service products
        if (product.category !== 'Service') {
          // Update product stock
          await client.query(
            `UPDATE products 
             SET stock = stock + $1 
             WHERE id = $2 AND organization_id = $3`,
            [item.receivedQuantity, item.productId, organizationId]
          );

          // Create stock movement
          const noteResult = await client.query(
            'SELECT reception_number FROM reception_notes WHERE id = $1',
            [id]
          );
          const receptionNumber = noteResult.rows[0]?.reception_number || `BR-${id}`;

          await client.query(
            `INSERT INTO stock_movements (
              organization_id, product_id, product_name, quantity, movement_type,
              source_type, source_id, reference, reason
            )
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
            [
              organizationId,
              item.productId,
              item.productName,
              item.receivedQuantity,
              'IN',
              'reception_note',
              id,
              `BR-${id}`,
              `Réception fournisseur - Bon de réception ${receptionNumber}`,
            ]
          );
        }
      }

      await client.query('COMMIT');

      // Return the updated reception note
      return await this.getById(id, organizationId);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async canDelete(id: number, organizationId: number) {
    // Check if reception note has associated supplier invoices
    const result = await pool.query(
      `SELECT COUNT(*) as count 
       FROM supplier_invoices si
       JOIN supplier_orders so ON si.order_id = so.id
       JOIN reception_notes rn ON rn.supplier_order_id = so.id
       WHERE rn.id = $1 AND rn.organization_id = $2`,
      [id, organizationId]
    );
    return parseInt(result.rows[0].count) === 0;
  }

  static async delete(id: number, organizationId: number) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Verify reception note belongs to organization
      const noteCheck = await client.query(
        'SELECT id FROM reception_notes WHERE id = $1 AND organization_id = $2',
        [id, organizationId]
      );

      if (noteCheck.rows.length === 0) {
        throw new Error('Reception note not found or does not belong to organization');
      }

      // Get items to reverse stock changes
      const items = await client.query(
        'SELECT * FROM reception_note_items WHERE reception_note_id = $1',
        [id]
      );

      // Reverse stock changes
      for (const item of items.rows) {
        const productCheck = await client.query(
          `SELECT id, category
           FROM products
           WHERE id = $1 AND organization_id = $2`,
          [item.product_id, organizationId]
        );

        if (productCheck.rows.length > 0) {
          const product = productCheck.rows[0];
          if (product.category !== 'Service') {
            // Reverse stock update
            await client.query(
              `UPDATE products 
               SET stock = stock - $1 
               WHERE id = $2 AND organization_id = $3`,
              [item.received_quantity, item.product_id, organizationId]
            );
          }
        }
      }

      // Delete reception note items (cascade should handle this, but being explicit)
      await client.query('DELETE FROM reception_note_items WHERE reception_note_id = $1', [id]);

      // Delete reception note
      await client.query('DELETE FROM reception_notes WHERE id = $1 AND organization_id = $2', [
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

