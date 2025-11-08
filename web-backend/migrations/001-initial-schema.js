/* eslint-disable camelcase */

exports.up = (pgm) => {
  // Create organizations table
  pgm.createTable('organizations', {
    id: { type: 'serial', primaryKey: true },
    name: { type: 'varchar(255)', notNull: true },
    slug: { type: 'varchar(255)', notNull: true, unique: true },
    settings: { type: 'jsonb', default: '{}' },
    created_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') },
    updated_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') }
  });

  // Create users table
  pgm.createTable('users', {
    id: { type: 'serial', primaryKey: true },
    organization_id: { type: 'integer', notNull: true, references: 'organizations(id)', onDelete: 'CASCADE' },
    email: { type: 'varchar(255)', notNull: true },
    password_hash: { type: 'varchar(255)', notNull: true },
    first_name: { type: 'varchar(255)' },
    last_name: { type: 'varchar(255)' },
    role: { type: 'varchar(50)', notNull: true, default: 'employee' }, // owner, admin, manager, employee, viewer
    is_active: { type: 'boolean', notNull: true, default: true },
    created_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') },
    updated_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') }
  });

  pgm.createIndex('users', 'organization_id');
  pgm.createIndex('users', 'email');
  pgm.createIndex('users', ['organization_id', 'email'], { unique: true });

  // Create categories table
  pgm.createTable('categories', {
    id: { type: 'serial', primaryKey: true },
    organization_id: { type: 'integer', notNull: true, references: 'organizations(id)', onDelete: 'CASCADE' },
    name: { type: 'varchar(255)', notNull: true },
    description: { type: 'text' },
    is_active: { type: 'boolean', notNull: true, default: true },
    created_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') },
    updated_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') }
  });

  pgm.createIndex('categories', 'organization_id');
  pgm.createIndex('categories', ['organization_id', 'name'], { unique: true });

  // Create units table
  pgm.createTable('units', {
    id: { type: 'serial', primaryKey: true },
    organization_id: { type: 'integer', notNull: true, references: 'organizations(id)', onDelete: 'CASCADE' },
    name: { type: 'varchar(255)', notNull: true },
    symbol: { type: 'varchar(50)' },
    description: { type: 'text' },
    is_active: { type: 'boolean', notNull: true, default: true },
    created_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') },
    updated_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') }
  });

  pgm.createIndex('units', 'organization_id');
  pgm.createIndex('units', ['organization_id', 'name'], { unique: true });

  // Create tva table
  pgm.createTable('tva', {
    id: { type: 'serial', primaryKey: true },
    organization_id: { type: 'integer', notNull: true, references: 'organizations(id)', onDelete: 'CASCADE' },
    rate: { type: 'decimal(5,2)', notNull: true },
    is_active: { type: 'boolean', notNull: true, default: true },
    created_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') },
    updated_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') }
  });

  pgm.createIndex('tva', 'organization_id');

  // Create companies table (enterprise settings per organization)
  pgm.createTable('companies', {
    id: { type: 'serial', primaryKey: true },
    organization_id: { type: 'integer', notNull: true, references: 'organizations(id)', onDelete: 'CASCADE', unique: true },
    name: { type: 'varchar(255)' },
    address: { type: 'text' },
    city: { type: 'varchar(255)' },
    country: { type: 'varchar(255)' },
    phone: { type: 'varchar(255)' },
    email: { type: 'varchar(255)' },
    website: { type: 'varchar(255)' },
    tax_id: { type: 'varchar(255)' },
    tax_status: { type: 'varchar(255)' },
    tva_number: { type: 'integer' },
    logo: { type: 'text' },
    timbre_fiscal: { type: 'decimal(10,3)', default: 1.000 },
    fodec_rate: { type: 'decimal(5,2)', default: 1.0 },
    ras_rate: { type: 'decimal(5,2)', default: 0 }
  });

  pgm.createIndex('companies', 'organization_id');

  // Create clients table
  pgm.createTable('clients', {
    id: { type: 'serial', primaryKey: true },
    organization_id: { type: 'integer', notNull: true, references: 'organizations(id)', onDelete: 'CASCADE' },
    name: { type: 'varchar(255)', notNull: true },
    email: { type: 'varchar(255)' },
    phone: { type: 'varchar(255)' },
    address: { type: 'text' },
    company: { type: 'varchar(255)' },
    tax_id: { type: 'varchar(255)' },
    created_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') },
    updated_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') }
  });

  pgm.createIndex('clients', 'organization_id');
  pgm.createIndex('clients', ['organization_id', 'name']);

  // Create suppliers table
  pgm.createTable('suppliers', {
    id: { type: 'serial', primaryKey: true },
    organization_id: { type: 'integer', notNull: true, references: 'organizations(id)', onDelete: 'CASCADE' },
    name: { type: 'varchar(255)', notNull: true },
    email: { type: 'varchar(255)' },
    phone: { type: 'varchar(255)' },
    address: { type: 'text' },
    company: { type: 'varchar(255)' },
    tax_id: { type: 'varchar(255)' },
    created_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') },
    updated_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') }
  });

  pgm.createIndex('suppliers', 'organization_id');
  pgm.createIndex('suppliers', ['organization_id', 'name']);

  // Create products table
  pgm.createTable('products', {
    id: { type: 'serial', primaryKey: true },
    organization_id: { type: 'integer', notNull: true, references: 'organizations(id)', onDelete: 'CASCADE' },
    name: { type: 'varchar(255)', notNull: true },
    description: { type: 'text' },
    category: { type: 'varchar(255)', notNull: true },
    stock: { type: 'integer', notNull: true, default: 0 },
    is_active: { type: 'boolean', notNull: true, default: true },
    reference: { type: 'varchar(255)' },
    tva_id: { type: 'integer', references: 'tva(id)' },
    unit_id: { type: 'integer', references: 'units(id)' },
    selling_price_ht: { type: 'decimal(10,3)' },
    selling_price_ttc: { type: 'decimal(10,3)' },
    purchase_price_ht: { type: 'decimal(10,3)' },
    fodec_applicable: { type: 'boolean', notNull: true, default: false },
    created_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') },
    updated_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') }
  });

  pgm.createIndex('products', 'organization_id');
  pgm.createIndex('products', ['organization_id', 'name'], { unique: true });
  pgm.createIndex('products', ['organization_id', 'category']);

  // Create sales table
  pgm.createTable('sales', {
    id: { type: 'serial', primaryKey: true },
    organization_id: { type: 'integer', notNull: true, references: 'organizations(id)', onDelete: 'CASCADE' },
    client_id: { type: 'integer', notNull: true, references: 'clients(id)' },
    total_amount: { type: 'decimal(10,3)', notNull: true },
    tax_amount: { type: 'decimal(10,3)', notNull: true },
    discount_amount: { type: 'decimal(10,3)', default: 0 },
    fodec_amount: { type: 'decimal(10,3)', default: 0 },
    sale_date: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') },
    created_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') }
  });

  pgm.createIndex('sales', 'organization_id');
  pgm.createIndex('sales', ['organization_id', 'client_id']);
  pgm.createIndex('sales', ['organization_id', 'sale_date']);

  // Create sale_items table
  pgm.createTable('sale_items', {
    id: { type: 'serial', primaryKey: true },
    sale_id: { type: 'integer', notNull: true, references: 'sales(id)', onDelete: 'CASCADE' },
    product_id: { type: 'integer', notNull: true, references: 'products(id)' },
    product_name: { type: 'varchar(255)', notNull: true },
    quantity: { type: 'integer', notNull: true },
    unit_price: { type: 'decimal(10,3)', notNull: true },
    discount: { type: 'decimal(10,3)', default: 0 },
    total_price: { type: 'decimal(10,3)', notNull: true },
    fodec_applicable: { type: 'boolean', notNull: true, default: false }
  });

  pgm.createIndex('sale_items', 'sale_id');
  pgm.createIndex('sale_items', 'product_id');

  // Create quotes table
  pgm.createTable('quotes', {
    id: { type: 'serial', primaryKey: true },
    organization_id: { type: 'integer', notNull: true, references: 'organizations(id)', onDelete: 'CASCADE' },
    number: { type: 'varchar(255)', notNull: true },
    client_id: { type: 'integer', notNull: true, references: 'clients(id)' },
    amount: { type: 'decimal(10,3)', notNull: true },
    tax_amount: { type: 'decimal(10,3)', notNull: true },
    total_amount: { type: 'decimal(10,3)', notNull: true },
    status: { type: 'varchar(50)', notNull: true, default: 'En attente' },
    issue_date: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') },
    due_date: { type: 'timestamp' },
    created_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') },
    updated_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') }
  });

  pgm.createIndex('quotes', 'organization_id');
  pgm.createIndex('quotes', ['organization_id', 'number'], { unique: true });
  pgm.createIndex('quotes', ['organization_id', 'client_id']);
  pgm.createIndex('quotes', ['organization_id', 'issue_date']);
  pgm.createIndex('quotes', ['organization_id', 'status']);

  // Create quote_items table
  pgm.createTable('quote_items', {
    id: { type: 'serial', primaryKey: true },
    quote_id: { type: 'integer', notNull: true, references: 'quotes(id)', onDelete: 'CASCADE' },
    product_id: { type: 'integer', notNull: true, references: 'products(id)' },
    product_name: { type: 'varchar(255)', notNull: true },
    quantity: { type: 'integer', notNull: true },
    unit_price: { type: 'decimal(10,3)', notNull: true },
    discount: { type: 'decimal(10,3)', default: 0 },
    total_price: { type: 'decimal(10,3)', notNull: true }
  });

  pgm.createIndex('quote_items', 'quote_id');
  pgm.createIndex('quote_items', 'product_id');

  // Create invoices table
  pgm.createTable('invoices', {
    id: { type: 'serial', primaryKey: true },
    organization_id: { type: 'integer', notNull: true, references: 'organizations(id)', onDelete: 'CASCADE' },
    number: { type: 'varchar(255)', notNull: true },
    sale_id: { type: 'integer', references: 'sales(id)' },
    quote_id: { type: 'integer', references: 'quotes(id)' },
    client_id: { type: 'integer', notNull: true, references: 'clients(id)' },
    amount: { type: 'decimal(10,3)', notNull: true },
    tax_amount: { type: 'decimal(10,3)', notNull: true },
    fodec_amount: { type: 'decimal(10,3)', default: 0 },
    total_amount: { type: 'decimal(10,3)', notNull: true },
    status: { type: 'varchar(50)', notNull: true, default: 'En attente' },
    issue_date: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') },
    due_date: { type: 'timestamp' },
    created_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') }
  });

  pgm.createIndex('invoices', 'organization_id');
  pgm.createIndex('invoices', ['organization_id', 'number'], { unique: true });
  pgm.createIndex('invoices', ['organization_id', 'client_id']);
  pgm.createIndex('invoices', ['organization_id', 'issue_date']);
  pgm.createIndex('invoices', ['organization_id', 'status']);

  // Create invoice_items table
  pgm.createTable('invoice_items', {
    id: { type: 'serial', primaryKey: true },
    invoice_id: { type: 'integer', notNull: true, references: 'invoices(id)', onDelete: 'CASCADE' },
    product_id: { type: 'integer', notNull: true, references: 'products(id)' },
    product_name: { type: 'varchar(255)', notNull: true },
    quantity: { type: 'integer', notNull: true },
    unit_price: { type: 'decimal(10,3)', notNull: true },
    discount: { type: 'decimal(10,3)', default: 0 },
    total_price: { type: 'decimal(10,3)', notNull: true },
    fodec_applicable: { type: 'boolean', notNull: true, default: false }
  });

  pgm.createIndex('invoice_items', 'invoice_id');
  pgm.createIndex('invoice_items', 'product_id');

  // Create credit_notes table
  pgm.createTable('credit_notes', {
    id: { type: 'serial', primaryKey: true },
    organization_id: { type: 'integer', notNull: true, references: 'organizations(id)', onDelete: 'CASCADE' },
    number: { type: 'varchar(255)', notNull: true },
    original_invoice_id: { type: 'integer', notNull: true, references: 'invoices(id)' },
    client_id: { type: 'integer', notNull: true, references: 'clients(id)' },
    amount: { type: 'decimal(10,3)', notNull: true },
    tax_amount: { type: 'decimal(10,3)', notNull: true },
    total_amount: { type: 'decimal(10,3)', notNull: true },
    reason: { type: 'text' },
    status: { type: 'varchar(50)', notNull: true, default: 'En attente' },
    issue_date: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') },
    due_date: { type: 'timestamp' },
    created_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') },
    updated_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') }
  });

  pgm.createIndex('credit_notes', 'organization_id');
  pgm.createIndex('credit_notes', ['organization_id', 'number'], { unique: true });
  pgm.createIndex('credit_notes', ['organization_id', 'client_id']);

  // Create credit_note_items table
  pgm.createTable('credit_note_items', {
    id: { type: 'serial', primaryKey: true },
    credit_note_id: { type: 'integer', notNull: true, references: 'credit_notes(id)', onDelete: 'CASCADE' },
    product_id: { type: 'integer', notNull: true, references: 'products(id)' },
    product_name: { type: 'varchar(255)', notNull: true },
    quantity: { type: 'integer', notNull: true },
    unit_price: { type: 'decimal(10,3)', notNull: true },
    discount: { type: 'decimal(10,3)', default: 0 },
    total_price: { type: 'decimal(10,3)', notNull: true }
  });

  pgm.createIndex('credit_note_items', 'credit_note_id');
  pgm.createIndex('credit_note_items', 'product_id');

  // Create supplier_orders table
  pgm.createTable('supplier_orders', {
    id: { type: 'serial', primaryKey: true },
    organization_id: { type: 'integer', notNull: true, references: 'organizations(id)', onDelete: 'CASCADE' },
    supplier_id: { type: 'integer', notNull: true, references: 'suppliers(id)' },
    order_number: { type: 'varchar(255)', notNull: true },
    total_amount: { type: 'decimal(10,3)', notNull: true },
    tax_amount: { type: 'decimal(10,3)', notNull: true },
    status: { type: 'varchar(50)', notNull: true, default: 'En attente' },
    order_date: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') },
    delivery_date: { type: 'timestamp' },
    created_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') },
    updated_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') }
  });

  pgm.createIndex('supplier_orders', 'organization_id');
  pgm.createIndex('supplier_orders', ['organization_id', 'order_number'], { unique: true });
  pgm.createIndex('supplier_orders', ['organization_id', 'supplier_id']);
  pgm.createIndex('supplier_orders', ['organization_id', 'order_date']);

  // Create supplier_order_items table
  pgm.createTable('supplier_order_items', {
    id: { type: 'serial', primaryKey: true },
    order_id: { type: 'integer', notNull: true, references: 'supplier_orders(id)', onDelete: 'CASCADE' },
    product_id: { type: 'integer', notNull: true, references: 'products(id)' },
    product_name: { type: 'varchar(255)', notNull: true },
    quantity: { type: 'integer', notNull: true },
    unit_price: { type: 'decimal(10,3)', notNull: true },
    discount: { type: 'decimal(10,3)', default: 0 },
    total_price: { type: 'decimal(10,3)', notNull: true }
  });

  pgm.createIndex('supplier_order_items', 'order_id');
  pgm.createIndex('supplier_order_items', 'product_id');

  // Create supplier_invoices table
  pgm.createTable('supplier_invoices', {
    id: { type: 'serial', primaryKey: true },
    organization_id: { type: 'integer', notNull: true, references: 'organizations(id)', onDelete: 'CASCADE' },
    supplier_id: { type: 'integer', notNull: true, references: 'suppliers(id)' },
    order_id: { type: 'integer', references: 'supplier_orders(id)' },
    invoice_number: { type: 'varchar(255)', notNull: true },
    amount: { type: 'decimal(10,3)', notNull: true },
    tax_amount: { type: 'decimal(10,3)', notNull: true },
    total_amount: { type: 'decimal(10,3)', notNull: true },
    status: { type: 'varchar(50)', notNull: true, default: 'En attente' },
    issue_date: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') },
    due_date: { type: 'timestamp' },
    payment_date: { type: 'timestamp' },
    ras_enabled: { type: 'boolean', default: false },
    ras_rate: { type: 'decimal(5,2)', default: 0 },
    ras_amount: { type: 'decimal(10,3)', default: 0 },
    net_amount_after_ras: { type: 'decimal(10,3)' },
    created_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') },
    updated_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') }
  });

  pgm.createIndex('supplier_invoices', 'organization_id');
  pgm.createIndex('supplier_invoices', ['organization_id', 'invoice_number'], { unique: true });
  pgm.createIndex('supplier_invoices', ['organization_id', 'supplier_id']);
  pgm.createIndex('supplier_invoices', ['organization_id', 'issue_date']);
  pgm.createIndex('supplier_invoices', ['organization_id', 'status']);

  // Create supplier_invoice_items table
  pgm.createTable('supplier_invoice_items', {
    id: { type: 'serial', primaryKey: true },
    invoice_id: { type: 'integer', notNull: true, references: 'supplier_invoices(id)', onDelete: 'CASCADE' },
    product_id: { type: 'integer', notNull: true, references: 'products(id)' },
    product_name: { type: 'varchar(255)', notNull: true },
    quantity: { type: 'integer', notNull: true },
    unit_price: { type: 'decimal(10,3)', notNull: true },
    discount: { type: 'decimal(10,3)', default: 0 },
    total_price: { type: 'decimal(10,3)', notNull: true }
  });

  pgm.createIndex('supplier_invoice_items', 'invoice_id');
  pgm.createIndex('supplier_invoice_items', 'product_id');

  // Create purchase_orders table
  pgm.createTable('purchase_orders', {
    id: { type: 'serial', primaryKey: true },
    organization_id: { type: 'integer', notNull: true, references: 'organizations(id)', onDelete: 'CASCADE' },
    number: { type: 'varchar(255)', notNull: true },
    sale_id: { type: 'integer', notNull: true, references: 'sales(id)' },
    client_id: { type: 'integer', notNull: true, references: 'clients(id)' },
    amount: { type: 'decimal(10,3)', notNull: true },
    tax_amount: { type: 'decimal(10,3)', notNull: true },
    total_amount: { type: 'decimal(10,3)', notNull: true },
    order_date: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') },
    delivery_date: { type: 'timestamp' },
    created_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') }
  });

  pgm.createIndex('purchase_orders', 'organization_id');
  pgm.createIndex('purchase_orders', ['organization_id', 'number'], { unique: true });
  pgm.createIndex('purchase_orders', ['organization_id', 'sale_id']);
  pgm.createIndex('purchase_orders', ['organization_id', 'client_id']);

  // Create purchase_order_items table
  pgm.createTable('purchase_order_items', {
    id: { type: 'serial', primaryKey: true },
    purchase_order_id: { type: 'integer', notNull: true, references: 'purchase_orders(id)', onDelete: 'CASCADE' },
    product_id: { type: 'integer', notNull: true, references: 'products(id)' },
    product_name: { type: 'varchar(255)', notNull: true },
    quantity: { type: 'integer', notNull: true },
    unit_price: { type: 'decimal(10,3)', notNull: true },
    discount: { type: 'decimal(10,3)', default: 0 },
    total_price: { type: 'decimal(10,3)', notNull: true }
  });

  pgm.createIndex('purchase_order_items', 'purchase_order_id');
  pgm.createIndex('purchase_order_items', 'product_id');

  // Create delivery_receipts table
  pgm.createTable('delivery_receipts', {
    id: { type: 'serial', primaryKey: true },
    organization_id: { type: 'integer', notNull: true, references: 'organizations(id)', onDelete: 'CASCADE' },
    sale_id: { type: 'integer', notNull: true, references: 'sales(id)', onDelete: 'CASCADE' },
    delivery_number: { type: 'varchar(255)', notNull: true },
    driver_name: { type: 'varchar(255)' },
    vehicle_registration: { type: 'varchar(255)' },
    delivery_date: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') },
    created_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') }
  });

  pgm.createIndex('delivery_receipts', 'organization_id');
  pgm.createIndex('delivery_receipts', ['organization_id', 'delivery_number'], { unique: true });
  pgm.createIndex('delivery_receipts', ['organization_id', 'sale_id']);
  pgm.createIndex('delivery_receipts', ['organization_id', 'delivery_date']);

  // Create delivery_receipt_items table
  pgm.createTable('delivery_receipt_items', {
    id: { type: 'serial', primaryKey: true },
    delivery_receipt_id: { type: 'integer', notNull: true, references: 'delivery_receipts(id)', onDelete: 'CASCADE' },
    product_id: { type: 'integer', notNull: true, references: 'products(id)' },
    product_name: { type: 'varchar(255)', notNull: true },
    quantity: { type: 'integer', notNull: true },
    unit_price: { type: 'decimal(10,3)', notNull: true }
  });

  pgm.createIndex('delivery_receipt_items', 'delivery_receipt_id');
  pgm.createIndex('delivery_receipt_items', 'product_id');

  // Create reception_notes table
  pgm.createTable('reception_notes', {
    id: { type: 'serial', primaryKey: true },
    organization_id: { type: 'integer', notNull: true, references: 'organizations(id)', onDelete: 'CASCADE' },
    supplier_order_id: { type: 'integer', notNull: true, references: 'supplier_orders(id)', onDelete: 'CASCADE' },
    reception_number: { type: 'varchar(255)', notNull: true },
    driver_name: { type: 'varchar(255)' },
    vehicle_registration: { type: 'varchar(255)' },
    reception_date: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') },
    notes: { type: 'text' },
    created_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') }
  });

  pgm.createIndex('reception_notes', 'organization_id');
  pgm.createIndex('reception_notes', ['organization_id', 'reception_number'], { unique: true });
  pgm.createIndex('reception_notes', ['organization_id', 'supplier_order_id']);
  pgm.createIndex('reception_notes', ['organization_id', 'reception_date']);

  // Create reception_note_items table
  pgm.createTable('reception_note_items', {
    id: { type: 'serial', primaryKey: true },
    reception_note_id: { type: 'integer', notNull: true, references: 'reception_notes(id)', onDelete: 'CASCADE' },
    product_id: { type: 'integer', notNull: true, references: 'products(id)' },
    product_name: { type: 'varchar(255)', notNull: true },
    ordered_quantity: { type: 'integer', notNull: true },
    received_quantity: { type: 'integer', notNull: true },
    unit_price: { type: 'decimal(10,3)', notNull: true }
  });

  pgm.createIndex('reception_note_items', 'reception_note_id');
  pgm.createIndex('reception_note_items', 'product_id');

  // Create client_payments table
  pgm.createTable('client_payments', {
    id: { type: 'serial', primaryKey: true },
    organization_id: { type: 'integer', notNull: true, references: 'organizations(id)', onDelete: 'CASCADE' },
    client_id: { type: 'integer', notNull: true, references: 'clients(id)' },
    invoice_id: { type: 'integer', references: 'invoices(id)' },
    amount: { type: 'decimal(10,3)', notNull: true },
    payment_date: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') },
    payment_method: { type: 'varchar(255)' },
    reference: { type: 'varchar(255)' },
    notes: { type: 'text' },
    created_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') }
  });

  pgm.createIndex('client_payments', 'organization_id');
  pgm.createIndex('client_payments', ['organization_id', 'client_id']);
  pgm.createIndex('client_payments', ['organization_id', 'invoice_id']);
  pgm.createIndex('client_payments', ['organization_id', 'payment_date']);

  // Create supplier_payments table
  pgm.createTable('supplier_payments', {
    id: { type: 'serial', primaryKey: true },
    organization_id: { type: 'integer', notNull: true, references: 'organizations(id)', onDelete: 'CASCADE' },
    supplier_id: { type: 'integer', notNull: true, references: 'suppliers(id)' },
    invoice_id: { type: 'integer', references: 'supplier_invoices(id)' },
    amount: { type: 'decimal(10,3)', notNull: true },
    payment_date: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') },
    payment_method: { type: 'varchar(255)' },
    reference: { type: 'varchar(255)' },
    notes: { type: 'text' },
    ras_amount: { type: 'decimal(10,3)', default: 0 },
    net_amount_after_ras: { type: 'decimal(10,3)' },
    created_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') }
  });

  pgm.createIndex('supplier_payments', 'organization_id');
  pgm.createIndex('supplier_payments', ['organization_id', 'supplier_id']);
  pgm.createIndex('supplier_payments', ['organization_id', 'invoice_id']);
  pgm.createIndex('supplier_payments', ['organization_id', 'payment_date']);

  // Create stock_movements table
  pgm.createTable('stock_movements', {
    id: { type: 'serial', primaryKey: true },
    organization_id: { type: 'integer', notNull: true, references: 'organizations(id)', onDelete: 'CASCADE' },
    product_id: { type: 'integer', notNull: true, references: 'products(id)' },
    product_name: { type: 'varchar(255)', notNull: true },
    quantity: { type: 'integer', notNull: true },
    movement_type: { type: 'varchar(10)', notNull: true }, // 'IN' or 'OUT'
    source_type: { type: 'varchar(255)' }, // 'supplier_order', 'sale', etc.
    source_id: { type: 'integer' },
    reference: { type: 'varchar(255)' },
    reason: { type: 'text' },
    created_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') }
  });

  pgm.createIndex('stock_movements', 'organization_id');
  pgm.createIndex('stock_movements', ['organization_id', 'product_id']);
  pgm.createIndex('stock_movements', ['organization_id', 'created_at']);

  // Create document_sequences table
  pgm.createTable('document_sequences', {
    id: { type: 'serial', primaryKey: true },
    organization_id: { type: 'integer', notNull: true, references: 'organizations(id)', onDelete: 'CASCADE' },
    document_type: { type: 'varchar(50)', notNull: true },
    year: { type: 'integer', notNull: true },
    last_sequence_number: { type: 'integer', notNull: true, default: 0 },
    updated_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') }
  });

  pgm.createIndex('document_sequences', 'organization_id');
  pgm.createIndex('document_sequences', ['organization_id', 'document_type', 'year'], { unique: true });

  // Create payment_reference_sequences table
  pgm.createTable('payment_reference_sequences', {
    id: { type: 'serial', primaryKey: true },
    organization_id: { type: 'integer', notNull: true, references: 'organizations(id)', onDelete: 'CASCADE' },
    payment_method_code: { type: 'varchar(50)', notNull: true },
    last_sequence_number: { type: 'integer', notNull: true, default: 0 },
    updated_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') }
  });

  pgm.createIndex('payment_reference_sequences', 'organization_id');
  pgm.createIndex('payment_reference_sequences', ['organization_id', 'payment_method_code'], { unique: true });
};

exports.down = (pgm) => {
  // Drop tables in reverse order
  pgm.dropTable('payment_reference_sequences');
  pgm.dropTable('document_sequences');
  pgm.dropTable('stock_movements');
  pgm.dropTable('supplier_payments');
  pgm.dropTable('client_payments');
  pgm.dropTable('reception_note_items');
  pgm.dropTable('reception_notes');
  pgm.dropTable('delivery_receipt_items');
  pgm.dropTable('delivery_receipts');
  pgm.dropTable('purchase_order_items');
  pgm.dropTable('purchase_orders');
  pgm.dropTable('supplier_invoice_items');
  pgm.dropTable('supplier_invoices');
  pgm.dropTable('supplier_order_items');
  pgm.dropTable('supplier_orders');
  pgm.dropTable('credit_note_items');
  pgm.dropTable('credit_notes');
  pgm.dropTable('quote_items');
  pgm.dropTable('quotes');
  pgm.dropTable('invoice_items');
  pgm.dropTable('invoices');
  pgm.dropTable('sale_items');
  pgm.dropTable('sales');
  pgm.dropTable('products');
  pgm.dropTable('suppliers');
  pgm.dropTable('clients');
  pgm.dropTable('companies');
  pgm.dropTable('tva');
  pgm.dropTable('units');
  pgm.dropTable('categories');
  pgm.dropTable('users');
  pgm.dropTable('organizations');
};

