# Backend Services Implementation Guide

This guide explains how to implement the remaining services following the established pattern.

## Pattern Overview

Each entity has:
1. **Service class** (`src/services/[entity].service.ts`) - Database operations
2. **Routes** (`src/routes/[entity].routes.ts`) - HTTP endpoints
3. **Registration** in `src/app.ts`

## Service Pattern

```typescript
// src/services/[entity].service.ts
import { pool } from '../config/database';

export class [Entity]Service {
  static async getAll(organizationId: number) {
    const result = await pool.query(
      'SELECT * FROM [table] WHERE organization_id = $1 ORDER BY [field]',
      [organizationId]
    );
    return result.rows;
  }

  static async getById(id: number, organizationId: number) {
    const result = await pool.query(
      'SELECT * FROM [table] WHERE id = $1 AND organization_id = $2',
      [id, organizationId]
    );
    return result.rows[0] || null;
  }

  static async create(data: any, organizationId: number) {
    const result = await pool.query(
      `INSERT INTO [table] (organization_id, ...) 
       VALUES ($1, ...) 
       RETURNING *`,
      [organizationId, ...]
    );
    return result.rows[0];
  }

  // ... update, delete, etc.
}
```

## Routes Pattern

```typescript
// src/routes/[entity].routes.ts
import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth.middleware';
import { [Entity]Service } from '../services/[entity].service';
import { AuthRequest } from '../types/auth';

export const [entity]Routes = Router();
[entity]Routes.use(authenticateToken);

[entity]Routes.get('/', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const items = await [Entity]Service.getAll(authReq.organizationId!);
    res.json(items);
  } catch (error: any) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Error fetching [items]' });
  }
});

// ... other routes
```

## Remaining Services to Implement

### 1. Units Service
- Table: `units`
- Fields: name, symbol, description, is_active
- Reference: `main/ipc-handlers/units.js`

### 2. Suppliers Service
- Table: `suppliers`
- Similar to clients
- Reference: `main/ipc-handlers/suppliers.js`

### 3. Sales Service
- Table: `sales`, `sale_items`
- Complex transaction with stock updates
- Reference: `main/ipc-handlers/sales.js`

### 4. Invoices Service
- Table: `invoices`, `invoice_items`
- Document numbering
- Reference: `main/ipc-handlers/invoices.js`

### 5. Quotes Service
- Table: `quotes`, `quote_items`
- Reference: `main/ipc-handlers/quotes.js`

### 6. Credit Notes Service
- Table: `credit_notes`, `credit_note_items`
- Reference: `main/ipc-handlers/credit-notes.js`

### 7. Purchase Orders Service
- Table: `purchase_orders`, `purchase_order_items`
- Reference: `main/ipc-handlers/purchase-orders.js`

### 8. Delivery Receipts Service
- Table: `delivery_receipts`, `delivery_receipt_items`
- Reference: `main/ipc-handlers/delivery-receipts.js`

### 9. Reception Notes Service
- Table: `reception_notes`, `reception_note_items`
- Reference: `main/ipc-handlers/reception-notes.js`

### 10. Supplier Orders Service
- Table: `supplier_orders`, `supplier_order_items`
- Reference: `main/ipc-handlers/suppliers.js`

### 11. Supplier Invoices Service
- Table: `supplier_invoices`, `supplier_invoice_items`
- Reference: `main/ipc-handlers/suppliers.js`

### 12. Payments Service
- Tables: `client_payments`, `supplier_payments`
- Reference: `main/ipc-handlers/payments.js`

### 13. Stock Movements Service
- Table: `stock_movements`
- Reference: Inventory handlers

### 14. Dashboard Service
- Aggregated queries
- Reference: `main/ipc-handlers/dashboard.js`

### 15. Settings Service
- Table: `companies`
- Reference: `main/ipc-handlers/enterprise-settings.js`

### 16. TVA Service
- Table: `tva`
- Reference: `main/ipc-handlers/tva.js`

## Important Notes

1. **Always filter by organization_id** - Every query must include organization_id
2. **Use transactions** - For complex operations (sales, invoices) use BEGIN/COMMIT
3. **Handle errors** - Return appropriate HTTP status codes
4. **Validate input** - Use Zod schemas for request validation
5. **Document numbering** - Implement document sequence generation
6. **Stock updates** - Update product stock when creating sales/receptions

## Next Steps

1. Implement each service following the pattern
2. Add routes to `src/app.ts`
3. Test each endpoint
4. Update frontend to use new API

