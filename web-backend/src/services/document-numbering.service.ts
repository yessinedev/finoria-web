import { pool } from '../config/database';

const DOCUMENT_PREFIXES: { [key: string]: string } = {
  FAC: 'FAC', // Facture (Invoice)
  FF: 'FF', // Facture Fournisseur (Supplier Invoice)
  BC: 'BC', // Bon de Commande (Purchase Order)
  BL: 'BL', // Bon de Livraison (Delivery Receipt)
  BR: 'BR', // Bon de Réception (Reception Note)
  DV: 'DV', // Devis / Offre de prix (Quote)
  AV: 'AV', // Avoir (Credit Note)
  BI: 'BI', // Bon d'Intervention / Service (Service Order)
};

export class DocumentNumberingService {
  /**
   * Generate next sequential document number for a given document type
   * Format: PREFIX-YYYY-XXXX (e.g., FAC-2025-0001)
   */
  static async generateDocumentNumber(
    documentType: string,
    organizationId: number,
    year?: number
  ): Promise<string> {
    // Validate document type
    if (!DOCUMENT_PREFIXES[documentType]) {
      throw new Error(
        `Invalid document type: ${documentType}. Valid types are: ${Object.keys(DOCUMENT_PREFIXES).join(', ')}`
      );
    }

    // Use current year if not provided
    if (!year) {
      year = new Date().getFullYear();
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Try to get or create sequence record for this document type and year
      const getSequence = await client.query(
        `SELECT last_sequence_number 
         FROM document_sequences 
         WHERE document_type = $1 AND year = $2 AND organization_id = $3
         FOR UPDATE`,
        [documentType, year, organizationId]
      );

      let nextSequenceNumber: number;

      if (getSequence.rows.length > 0) {
        // Increment existing sequence
        nextSequenceNumber = parseInt(getSequence.rows[0].last_sequence_number) + 1;
        await client.query(
          `UPDATE document_sequences 
           SET last_sequence_number = $1, updated_at = CURRENT_TIMESTAMP
           WHERE document_type = $2 AND year = $3 AND organization_id = $4`,
          [nextSequenceNumber, documentType, year, organizationId]
        );
      } else {
        // Create new sequence for this document type and year
        nextSequenceNumber = 1;
        await client.query(
          `INSERT INTO document_sequences (organization_id, document_type, year, last_sequence_number, updated_at)
           VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)`,
          [organizationId, documentType, year, nextSequenceNumber]
        );
      }

      await client.query('COMMIT');

      // Format the document number: PREFIX-YYYY-XXXX
      const prefix = DOCUMENT_PREFIXES[documentType];
      const sequenceString = String(nextSequenceNumber).padStart(4, '0');
      return `${prefix}-${year}-${sequenceString}`;
    } catch (error) {
      await client.query('ROLLBACK');
      console.error(`Error generating document number for ${documentType}:`, error);
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Get current sequence number for a document type and year
   */
  static async getCurrentSequenceNumber(
    documentType: string,
    organizationId: number,
    year?: number
  ): Promise<number> {
    if (!year) {
      year = new Date().getFullYear();
    }

    const result = await pool.query(
      `SELECT last_sequence_number 
       FROM document_sequences 
       WHERE document_type = $1 AND year = $2 AND organization_id = $3`,
      [documentType, year, organizationId]
    );

    return result.rows.length > 0 ? parseInt(result.rows[0].last_sequence_number) : 0;
  }

  /**
   * Get next sequence number preview (without incrementing)
   */
  static async previewNextDocumentNumber(
    documentType: string,
    organizationId: number,
    year?: number
  ): Promise<string> {
    const currentSequence = await this.getCurrentSequenceNumber(documentType, organizationId, year);
    const nextSequence = currentSequence + 1;

    if (!year) {
      year = new Date().getFullYear();
    }

    const prefix = DOCUMENT_PREFIXES[documentType];
    const sequenceString = String(nextSequence).padStart(4, '0');
    return `${prefix}-${year}-${sequenceString}`;
  }

  static get DOCUMENT_PREFIXES() {
    return DOCUMENT_PREFIXES;
  }
}

