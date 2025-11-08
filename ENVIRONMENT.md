# Environment Variables

This document describes all environment variables used in the Finoria web application.

## Backend (web-backend)

Create a `.env` file in the `web-backend` directory based on `web-backend/.env.example`.

### Server Configuration

- **PORT** (default: `5000`)
  - The port on which the backend server will run
  - Example: `5000`

- **NODE_ENV** (default: `development`)
  - The environment mode
  - Options: `development`, `production`, `test`
  - Example: `development`

### Database Configuration

- **DB_HOST** (default: `localhost`)
  - PostgreSQL database host
  - Example: `localhost`

- **DB_PORT** (default: `5432`)
  - PostgreSQL database port
  - Example: `5432`

- **DB_NAME** (default: `finoria`)
  - PostgreSQL database name
  - Example: `finoria`

- **DB_USER** (default: `postgres`)
  - PostgreSQL database user
  - Example: `postgres`

- **DB_PASSWORD** (default: `postgres`)
  - PostgreSQL database password
  - Example: `postgres`

### JWT Configuration

- **JWT_SECRET** (required in production)
  - Secret key used to sign JWT tokens
  - ⚠️ **IMPORTANT**: Change this to a strong random secret in production!
  - Generate a secure secret: `openssl rand -base64 32`
  - Example: `your-super-secret-jwt-key-change-this-in-production`

- **JWT_EXPIRES_IN** (default: `7d`)
  - JWT token expiration time
  - Format: `1d`, `7d`, `24h`, `3600s`, etc.
  - Example: `7d`

### CORS Configuration

- **CORS_ORIGIN** (default: `http://localhost:3000`)
  - Frontend URL that should be allowed to access the API
  - In production, set this to your frontend domain
  - Example: `http://localhost:3000` or `https://yourdomain.com`

## Frontend (web-frontend)

Create a `.env.local` file in the `web-frontend` directory based on `web-frontend/.env.local.example`.

### API Configuration

- **NEXT_PUBLIC_API_URL** (default: `http://localhost:5000/api`)
  - Backend API base URL
  - In production, this should point to your deployed backend API
  - Must be prefixed with `NEXT_PUBLIC_` to be accessible in the browser
  - Example: `http://localhost:5000/api` or `https://api.yourdomain.com/api`

## Setup Instructions

### Backend Setup

1. Copy the example file:
   ```bash
   cd web-backend
   cp .env.example .env
   ```

2. Edit `.env` with your actual values:
   - Update database credentials
   - Generate a secure `JWT_SECRET` for production
   - Set `CORS_ORIGIN` to match your frontend URL

3. Create the database:
   ```bash
   createdb finoria
   ```

4. Run migrations:
   ```bash
   npm run migrate:up
   ```

### Frontend Setup

1. Copy the example file:
   ```bash
   cd web-frontend
   cp .env.local.example .env.local
   ```

2. Edit `.env.local` with your actual values:
   - Update `NEXT_PUBLIC_API_URL` to point to your backend API

## Production Considerations

1. **Security**:
   - Never commit `.env` or `.env.local` files to version control
   - Use strong, randomly generated secrets for `JWT_SECRET`
   - Use secure database passwords
   - Set `NODE_ENV=production` in production

2. **Database**:
   - Use a managed database service in production
   - Enable SSL connections if supported
   - Use connection pooling (already configured)

3. **CORS**:
   - Set `CORS_ORIGIN` to your actual frontend domain
   - Do not use wildcards (`*`) in production

4. **API URL**:
   - Use HTTPS in production
   - Ensure the backend API is accessible from the frontend domain

## Example Production Configuration

### Backend (.env)
```env
PORT=5000
NODE_ENV=production
DB_HOST=your-db-host.com
DB_PORT=5432
DB_NAME=finoria_prod
DB_USER=finoria_user
DB_PASSWORD=strong-secure-password-here
JWT_SECRET=generated-strong-secret-here
JWT_EXPIRES_IN=7d
CORS_ORIGIN=https://yourdomain.com
```

### Frontend (.env.local)
```env
NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api
```

