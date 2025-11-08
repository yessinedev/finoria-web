import { pool } from '../config/database';

const PAYMENT_METHOD_CODES: { [key: string]: string } = {
  comptant: 'ES',    // Espèces (Cash)
  cheque: 'CHQ',     // Chèque (Check)
  virement: 'VIR',   // Virement bancaire (Bank Transfer)
  traite: 'TRT',     // Traite (Draft)
  carte: 'CB',       // Carte bancaire (Credit Card)
  autre: 'AUT',      // Autre (Other)
};

export class PaymentReferenceNumberingService {
  /**
   * Generate next sequential payment reference for a given payment method
   * Format: 00000001:ES (8 digits padded, colon, method code)
   */
  static async generatePaymentReference(
    paymentMethod: string,
    organizationId: number
  ): Promise<string> {
    // Default to 'autre' if method is not recognized
    const methodCode = PAYMENT_METHOD_CODES[paymentMethod] || PAYMENT_METHOD_CODES.autre;

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Try to get or create sequence record for this payment method
      const getSequence = await client.query(
        `SELECT last_sequence_number 
         FROM payment_reference_sequences 
         WHERE payment_method_code = $1 AND organization_id = $2
         FOR UPDATE`,
        [methodCode, organizationId]
      );

      let nextSequenceNumber: number;

      if (getSequence.rows.length > 0) {
        // Increment existing sequence
        nextSequenceNumber = parseInt(getSequence.rows[0].last_sequence_number) + 1;
        await client.query(
          `UPDATE payment_reference_sequences 
           SET last_sequence_number = $1, updated_at = CURRENT_TIMESTAMP
           WHERE payment_method_code = $2 AND organization_id = $3`,
          [nextSequenceNumber, methodCode, organizationId]
        );
      } else {
        // Create new sequence for this payment method
        nextSequenceNumber = 1;
        await client.query(
          `INSERT INTO payment_reference_sequences (organization_id, payment_method_code, last_sequence_number, updated_at)
           VALUES ($1, $2, $3, CURRENT_TIMESTAMP)`,
          [organizationId, methodCode, nextSequenceNumber]
        );
      }

      await client.query('COMMIT');

      // Format the payment reference: 00000001:ES
      const sequenceString = String(nextSequenceNumber).padStart(8, '0');
      return `${sequenceString}:${methodCode}`;
    } catch (error) {
      await client.query('ROLLBACK');
      console.error(`Error generating payment reference for ${paymentMethod}:`, error);
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Get current sequence number for a payment method
   */
  static async getCurrentSequenceNumber(
    paymentMethod: string,
    organizationId: number
  ): Promise<number> {
    const methodCode = PAYMENT_METHOD_CODES[paymentMethod] || PAYMENT_METHOD_CODES.autre;

    const result = await pool.query(
      `SELECT last_sequence_number 
       FROM payment_reference_sequences 
       WHERE payment_method_code = $1 AND organization_id = $2`,
      [methodCode, organizationId]
    );

    return result.rows.length > 0 ? parseInt(result.rows[0].last_sequence_number) : 0;
  }

  static get PAYMENT_METHOD_CODES() {
    return PAYMENT_METHOD_CODES;
  }
}

