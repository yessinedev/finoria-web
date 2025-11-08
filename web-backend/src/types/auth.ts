export interface User {
  id: number;
  organization_id: number;
  email: string;
  password_hash: string;
  first_name?: string;
  last_name?: string;
  role: 'owner' | 'admin' | 'manager' | 'employee' | 'viewer';
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface Organization {
  id: number;
  name: string;
  slug: string;
  settings: Record<string, any>;
  created_at: Date;
  updated_at: Date;
}

export interface JWTPayload {
  userId: number;
  organizationId: number;
  email: string;
  role: string;
}

export interface AuthRequest extends Express.Request {
  user?: JWTPayload;
  organizationId?: number;
}

