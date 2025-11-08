# Finoria Web Backend

Express.js backend API for the Finoria multi-tenant web application.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your database credentials
```

3. Set up PostgreSQL database:
```bash
# Create database
createdb finoria

# Run migrations
npm run migrate:up
```

4. Start development server:
```bash
npm run dev
```

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Create account and organization
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

### Clients
- `GET /api/clients` - Get all clients
- `GET /api/clients/:id` - Get client by ID
- `POST /api/clients` - Create client
- `PUT /api/clients/:id` - Update client
- `DELETE /api/clients/:id` - Delete client
- `GET /api/clients/:id/can-delete` - Check if client can be deleted

### Categories
- `GET /api/categories` - Get all categories
- `GET /api/categories/:id` - Get category by ID
- `POST /api/categories` - Create category
- `PUT /api/categories/:id` - Update category
- `DELETE /api/categories/:id` - Delete category
- `GET /api/categories/:id/can-delete` - Check if category can be deleted

### Products
- `GET /api/products` - Get all products
- `GET /api/products/:id` - Get product by ID
- `POST /api/products` - Create product
- `PUT /api/products/:id` - Update product
- `DELETE /api/products/:id` - Delete product
- `GET /api/products/:id/stock` - Get product stock
- `POST /api/products/:id/check-stock` - Check stock availability
- `PUT /api/products/:id/stock` - Update product stock
- `GET /api/products/:id/can-delete` - Check if product can be deleted

## Database Migrations

```bash
# Run migrations
npm run migrate:up

# Rollback migration
npm run migrate:down
```

## Project Structure

```
src/
  auth/          # Authentication logic
  config/        # Configuration files
  middleware/    # Express middleware
  routes/        # API routes
  services/      # Business logic services
  types/         # TypeScript types
```

## Implementing New Services

See `SERVICES_GUIDE.md` for detailed instructions on implementing new services.

## Environment Variables

- `PORT` - Server port (default: 5000)
- `NODE_ENV` - Environment (development/production)
- `DB_HOST` - Database host
- `DB_PORT` - Database port
- `DB_NAME` - Database name
- `DB_USER` - Database user
- `DB_PASSWORD` - Database password
- `JWT_SECRET` - JWT secret key
- `JWT_EXPIRES_IN` - JWT expiration time
- `CORS_ORIGIN` - CORS allowed origin

