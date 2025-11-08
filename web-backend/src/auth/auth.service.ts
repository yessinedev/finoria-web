import bcrypt from 'bcrypt';
import jwt, { SignOptions } from 'jsonwebtoken';
import { pool } from '../config/database';
import { config } from '../config/env';
import { JWTPayload } from '../types/auth';

export class AuthService {
  static async hashPassword(password: string): Promise<string> {
    const saltRounds = 10;
    return bcrypt.hash(password, saltRounds);
  }

  static async comparePassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  static generateToken(payload: JWTPayload): string {
    const options: SignOptions = {
      expiresIn: config.jwtExpiresIn as SignOptions['expiresIn'],
    };
    return jwt.sign(payload, config.jwtSecret, options);
  }

  static verifyToken(token: string): JWTPayload {
    try {
      return jwt.verify(token, config.jwtSecret) as JWTPayload;
    } catch (error) {
      throw new Error('Invalid or expired token');
    }
  }

  static async createUser(
    organizationId: number,
    email: string,
    password: string,
    firstName?: string,
    lastName?: string,
    role: string = 'employee'
  ) {
    const passwordHash = await this.hashPassword(password);
    const result = await pool.query(
      `INSERT INTO users (organization_id, email, password_hash, first_name, last_name, role)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, organization_id, email, first_name, last_name, role, is_active, created_at`,
      [organizationId, email, passwordHash, firstName, lastName, role]
    );
    return result.rows[0];
  }

  static async findUserByEmail(email: string, organizationId?: number) {
    let query = 'SELECT * FROM users WHERE email = $1';
    const params: any[] = [email];
    
    if (organizationId) {
      query += ' AND organization_id = $2';
      params.push(organizationId);
    }
    
    const result = await pool.query(query, params);
    return result.rows[0] || null;
  }

  static async findUserById(id: number, organizationId?: number) {
    let query = 'SELECT * FROM users WHERE id = $1';
    const params: any[] = [id];
    
    if (organizationId) {
      query += ' AND organization_id = $2';
      params.push(organizationId);
    }
    
    const result = await pool.query(query, params);
    return result.rows[0] || null;
  }

  static async createOrganization(name: string, slug: string) {
    const result = await pool.query(
      `INSERT INTO organizations (name, slug)
       VALUES ($1, $2)
       RETURNING *`,
      [name, slug]
    );
    return result.rows[0];
  }

  static async findOrganizationBySlug(slug: string) {
    const result = await pool.query(
      'SELECT * FROM organizations WHERE slug = $1',
      [slug]
    );
    return result.rows[0] || null;
  }

  static async findOrganizationById(id: number) {
    const result = await pool.query(
      'SELECT * FROM organizations WHERE id = $1',
      [id]
    );
    return result.rows[0] || null;
  }
}

