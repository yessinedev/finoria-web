// Migration wrapper to ensure environment variables are loaded
require('dotenv').config();

// Set defaults if not provided or empty
const host = (process.env.DB_HOST && process.env.DB_HOST.trim()) || 'localhost';
const port = (process.env.DB_PORT && process.env.DB_PORT.trim()) || '5432';
const database = (process.env.DB_NAME && process.env.DB_NAME.trim()) || 'finoria';
const user = (process.env.DB_USER && process.env.DB_USER.trim()) || 'postgres';

// Ensure password is always a non-empty string
const dbPassword = process.env.DB_PASSWORD;
let password = 'postgres'; // default
if (dbPassword && typeof dbPassword === 'string' && dbPassword.trim() !== '') {
  password = dbPassword.trim();
}

// Set environment variables for node-pg-migrate
process.env.DB_HOST = host;
process.env.DB_PORT = port;
process.env.DB_NAME = database;
process.env.DB_USER = user;
process.env.DB_PASSWORD = password;

// Also create DATABASE_URL for node-pg-migrate (some versions prefer this)
// Escape password if it contains special characters
const escapedPassword = encodeURIComponent(password);
process.env.DATABASE_URL = `postgres://${user}:${escapedPassword}@${host}:${port}/${database}`;

console.log('Database configuration:');
console.log(`  Host: ${host}`);
console.log(`  Port: ${port}`);
console.log(`  Database: ${database}`);
console.log(`  User: ${user}`);
console.log(`  Password: ${password ? '***' : '(not set)'}`);

// Pass through all arguments to node-pg-migrate
const args = process.argv.slice(2);
process.argv = ['node', 'node-pg-migrate', ...args];

// Run the migration
require('node-pg-migrate/bin/node-pg-migrate');

