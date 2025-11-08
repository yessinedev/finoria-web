/* eslint-disable camelcase */

exports.up = (pgm) => {
  // Create permissions table
  pgm.createTable('permissions', {
    id: { type: 'serial', primaryKey: true },
    name: { type: 'varchar(255)', notNull: true },
    resource: { type: 'varchar(100)', notNull: true }, // e.g., 'clients', 'products', 'invoices'
    action: { type: 'varchar(100)', notNull: true }, // e.g., 'create', 'read', 'update', 'delete'
    description: { type: 'text' },
    created_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') }
  });

  pgm.createIndex('permissions', ['resource', 'action'], { unique: true });

  // Create roles table
  pgm.createTable('roles', {
    id: { type: 'serial', primaryKey: true },
    organization_id: { type: 'integer', references: 'organizations(id)', onDelete: 'CASCADE' },
    name: { type: 'varchar(100)', notNull: true },
    description: { type: 'text' },
    is_system: { type: 'boolean', notNull: true, default: false }, // System roles can't be deleted
    created_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') },
    updated_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') }
  });

  pgm.createIndex('roles', 'organization_id');
  pgm.createIndex('roles', ['organization_id', 'name'], { unique: true });

  // Create role_permissions junction table
  pgm.createTable('role_permissions', {
    role_id: { type: 'integer', notNull: true, references: 'roles(id)', onDelete: 'CASCADE' },
    permission_id: { type: 'integer', notNull: true, references: 'permissions(id)', onDelete: 'CASCADE' }
  });

  pgm.sql('ALTER TABLE role_permissions ADD PRIMARY KEY (role_id, permission_id)');
  pgm.createIndex('role_permissions', 'role_id');
  pgm.createIndex('role_permissions', 'permission_id');

  // Create user_roles junction table (users can have multiple roles)
  pgm.createTable('user_roles', {
    user_id: { type: 'integer', notNull: true, references: 'users(id)', onDelete: 'CASCADE' },
    role_id: { type: 'integer', notNull: true, references: 'roles(id)', onDelete: 'CASCADE' }
  });

  pgm.sql('ALTER TABLE user_roles ADD PRIMARY KEY (user_id, role_id)');
  pgm.createIndex('user_roles', 'user_id');
  pgm.createIndex('user_roles', 'role_id');

  // Insert default permissions
  const defaultPermissions = [
    // Clients
    { name: 'clients.create', resource: 'clients', action: 'create', description: 'Create clients' },
    { name: 'clients.read', resource: 'clients', action: 'read', description: 'View clients' },
    { name: 'clients.update', resource: 'clients', action: 'update', description: 'Update clients' },
    { name: 'clients.delete', resource: 'clients', action: 'delete', description: 'Delete clients' },
    
    // Products
    { name: 'products.create', resource: 'products', action: 'create', description: 'Create products' },
    { name: 'products.read', resource: 'products', action: 'read', description: 'View products' },
    { name: 'products.update', resource: 'products', action: 'update', description: 'Update products' },
    { name: 'products.delete', resource: 'products', action: 'delete', description: 'Delete products' },
    
    // Categories
    { name: 'categories.create', resource: 'categories', action: 'create', description: 'Create categories' },
    { name: 'categories.read', resource: 'categories', action: 'read', description: 'View categories' },
    { name: 'categories.update', resource: 'categories', action: 'update', description: 'Update categories' },
    { name: 'categories.delete', resource: 'categories', action: 'delete', description: 'Delete categories' },
    
    // Sales
    { name: 'sales.create', resource: 'sales', action: 'create', description: 'Create sales' },
    { name: 'sales.read', resource: 'sales', action: 'read', description: 'View sales' },
    { name: 'sales.update', resource: 'sales', action: 'update', description: 'Update sales' },
    { name: 'sales.delete', resource: 'sales', action: 'delete', description: 'Delete sales' },
    
    // Invoices
    { name: 'invoices.create', resource: 'invoices', action: 'create', description: 'Create invoices' },
    { name: 'invoices.read', resource: 'invoices', action: 'read', description: 'View invoices' },
    { name: 'invoices.update', resource: 'invoices', action: 'update', description: 'Update invoices' },
    { name: 'invoices.delete', resource: 'invoices', action: 'delete', description: 'Delete invoices' },
    { name: 'invoices.approve', resource: 'invoices', action: 'approve', description: 'Approve invoices' },
    
    // Quotes
    { name: 'quotes.create', resource: 'quotes', action: 'create', description: 'Create quotes' },
    { name: 'quotes.read', resource: 'quotes', action: 'read', description: 'View quotes' },
    { name: 'quotes.update', resource: 'quotes', action: 'update', description: 'Update quotes' },
    { name: 'quotes.delete', resource: 'quotes', action: 'delete', description: 'Delete quotes' },
    
    // Suppliers
    { name: 'suppliers.create', resource: 'suppliers', action: 'create', description: 'Create suppliers' },
    { name: 'suppliers.read', resource: 'suppliers', action: 'read', description: 'View suppliers' },
    { name: 'suppliers.update', resource: 'suppliers', action: 'update', description: 'Update suppliers' },
    { name: 'suppliers.delete', resource: 'suppliers', action: 'delete', description: 'Delete suppliers' },
    
    // Payments
    { name: 'payments.create', resource: 'payments', action: 'create', description: 'Create payments' },
    { name: 'payments.read', resource: 'payments', action: 'read', description: 'View payments' },
    { name: 'payments.update', resource: 'payments', action: 'update', description: 'Update payments' },
    { name: 'payments.delete', resource: 'payments', action: 'delete', description: 'Delete payments' },
    
    // Inventory
    { name: 'inventory.read', resource: 'inventory', action: 'read', description: 'View inventory' },
    { name: 'inventory.update', resource: 'inventory', action: 'update', description: 'Update inventory' },
    { name: 'inventory.movements', resource: 'inventory', action: 'movements', description: 'View stock movements' },
    
    // Settings
    { name: 'settings.read', resource: 'settings', action: 'read', description: 'View settings' },
    { name: 'settings.update', resource: 'settings', action: 'update', description: 'Update settings' },
    
    // Users & Roles
    { name: 'users.create', resource: 'users', action: 'create', description: 'Create users' },
    { name: 'users.read', resource: 'users', action: 'read', description: 'View users' },
    { name: 'users.update', resource: 'users', action: 'update', description: 'Update users' },
    { name: 'users.delete', resource: 'users', action: 'delete', description: 'Delete users' },
    { name: 'roles.create', resource: 'roles', action: 'create', description: 'Create roles' },
    { name: 'roles.read', resource: 'roles', action: 'read', description: 'View roles' },
    { name: 'roles.update', resource: 'roles', action: 'update', description: 'Update roles' },
    { name: 'roles.delete', resource: 'roles', action: 'delete', description: 'Delete roles' },
    
    // Reports
    { name: 'reports.read', resource: 'reports', action: 'read', description: 'View reports' },
    { name: 'dashboard.read', resource: 'dashboard', action: 'read', description: 'View dashboard' },
  ];

  // Insert permissions - using a helper function that will be executed
  // We'll use a simpler approach with properly escaped SQL
  const insertPermissionsSQL = defaultPermissions.map(perm => {
    const name = perm.name.replace(/'/g, "''");
    const resource = perm.resource.replace(/'/g, "''");
    const action = perm.action.replace(/'/g, "''");
    const description = (perm.description || '').replace(/'/g, "''");
    return `INSERT INTO permissions (name, resource, action, description) VALUES ('${name}', '${resource}', '${action}', '${description}') ON CONFLICT (resource, action) DO NOTHING;`;
  }).join('\n');

  if (insertPermissionsSQL) {
    pgm.sql(insertPermissionsSQL);
  }
};

exports.down = (pgm) => {
  pgm.dropTable('user_roles');
  pgm.dropTable('role_permissions');
  pgm.dropTable('roles');
  pgm.dropTable('permissions');
};

