import { pool } from '../config/database';

export class SettingsService {
  static async get(organizationId: number) {
    // Get or create company settings for the organization
    let result = await pool.query(
      'SELECT * FROM companies WHERE organization_id = $1',
      [organizationId]
    );

    if (result.rows.length === 0) {
      // Create default settings if none exist
      const createResult = await pool.query(
        `INSERT INTO companies (organization_id, name, address, city, country, phone, email, website, tax_id, tax_status, tva_number, logo, timbre_fiscal, fodec_rate, ras_rate)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
         RETURNING *`,
        [
          organizationId,
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          null,
          '',
          1.000,
          1.0,
          0,
        ]
      );
      return createResult.rows[0];
    }

    return result.rows[0];
  }

  static async create(data: any, organizationId: number) {
    // Check if settings already exist
    const existing = await pool.query(
      'SELECT id FROM companies WHERE organization_id = $1',
      [organizationId]
    );

    if (existing.rows.length > 0) {
      throw new Error('Settings already exist for this organization. Use update instead.');
    }

    const result = await pool.query(
      `INSERT INTO companies (organization_id, name, address, city, country, phone, email, website, tax_id, tax_status, tva_number, logo, timbre_fiscal, fodec_rate, ras_rate)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
       RETURNING *`,
      [
        organizationId,
        data.name || '',
        data.address || '',
        data.city || '',
        data.country || '',
        data.phone || '',
        data.email || '',
        data.website || '',
        data.taxId || '',
        data.taxStatus || '',
        data.tvaNumber || null,
        data.logo || '',
        data.timbreFiscal !== undefined ? data.timbreFiscal : 1.000,
        data.fodecRate !== undefined ? data.fodecRate : 1.0,
        data.rasRate !== undefined ? data.rasRate : 0,
      ]
    );
    return result.rows[0];
  }

  static async update(id: number, data: any, organizationId: number) {
    // Verify the settings belong to the organization
    const verify = await pool.query(
      'SELECT id FROM companies WHERE id = $1 AND organization_id = $2',
      [id, organizationId]
    );

    if (verify.rows.length === 0) {
      return null;
    }

    const result = await pool.query(
      `UPDATE companies 
       SET name = $1, address = $2, city = $3, country = $4, phone = $5, email = $6, website = $7, 
           tax_id = $8, tax_status = $9, tva_number = $10, logo = $11, timbre_fiscal = $12, 
           fodec_rate = $13, ras_rate = $14
       WHERE id = $15 AND organization_id = $16
       RETURNING *`,
      [
        data.name || '',
        data.address || '',
        data.city || '',
        data.country || '',
        data.phone || '',
        data.email || '',
        data.website || '',
        data.taxId || '',
        data.taxStatus || '',
        data.tvaNumber || null,
        data.logo || '',
        data.timbreFiscal !== undefined ? data.timbreFiscal : 1.000,
        data.fodecRate !== undefined ? data.fodecRate : 1.0,
        data.rasRate !== undefined ? data.rasRate : 0,
        id,
        organizationId,
      ]
    );
    return result.rows[0] || null;
  }
}

