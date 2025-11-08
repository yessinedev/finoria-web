import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { config } from './config/env';
import { authRoutes } from './routes/auth.routes';
import { clientsRoutes } from './routes/clients.routes';
import { categoriesRoutes } from './routes/categories.routes';
import { productsRoutes } from './routes/products.routes';
import { unitsRoutes } from './routes/units.routes';
import { tvaRoutes } from './routes/tva.routes';
import { settingsRoutes } from './routes/settings.routes';
import { suppliersRoutes } from './routes/suppliers.routes';
import { stockMovementsRoutes } from './routes/stock-movements.routes';
import { dashboardRoutes } from './routes/dashboard.routes';
import { salesRoutes } from './routes/sales.routes';
import { purchaseOrdersRoutes } from './routes/purchase-orders.routes';
import { quotesRoutes } from './routes/quotes.routes';
import { invoicesRoutes } from './routes/invoices.routes';
import { creditNotesRoutes } from './routes/credit-notes.routes';
import { supplierOrdersRoutes } from './routes/supplier-orders.routes';
import { supplierInvoicesRoutes } from './routes/supplier-invoices.routes';
import { receptionNotesRoutes } from './routes/reception-notes.routes';
import { deliveryReceiptsRoutes } from './routes/delivery-receipts.routes';
import { paymentsRoutes } from './routes/payments.routes';
import rolesRoutes from './routes/roles.routes';
import usersRoutes from './routes/users.routes';

const app = express();

// Security middleware
app.use(helmet());
app.use(cors({
  origin: config.corsOrigin,
  credentials: true,
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
});
app.use('/api/', limiter);

// Body parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Compression
app.use(compression());

// Logging
if (config.nodeEnv === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/clients', clientsRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/products', productsRoutes);
app.use('/api/units', unitsRoutes);
app.use('/api/tva', tvaRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/suppliers', suppliersRoutes);
app.use('/api/stock-movements', stockMovementsRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/purchase-orders', purchaseOrdersRoutes);
app.use('/api/quotes', quotesRoutes);
app.use('/api/invoices', invoicesRoutes);
app.use('/api/credit-notes', creditNotesRoutes);
app.use('/api/supplier-orders', supplierOrdersRoutes);
app.use('/api/supplier-invoices', supplierInvoicesRoutes);
app.use('/api/reception-notes', receptionNotesRoutes);
app.use('/api/delivery-receipts', deliveryReceiptsRoutes);
app.use('/api/payments', paymentsRoutes);
app.use('/api/roles', rolesRoutes);
app.use('/api/users', usersRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
    ...(config.nodeEnv === 'development' && { stack: err.stack }),
  });
});

export default app;

