# Finoria Web Frontend

Next.js frontend for the Finoria multi-tenant web application.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables:
```bash
cp .env.local.example .env.local
# Edit .env.local with your API URL
```

3. Start development server:
```bash
npm run dev
```

## Project Structure

```
app/              # Next.js app directory
  auth/           # Authentication pages
  (dashboard)/    # Dashboard pages (protected)
components/       # React components
lib/
  api/            # API client services
  auth/           # Authentication utilities
hooks/            # React hooks
types/            # TypeScript types
```

## Authentication

The app uses JWT authentication. Users must sign up or login to access the dashboard.

## API Integration

All API calls are made through service classes in `lib/api/`. The API client automatically adds authentication tokens to requests.

## Environment Variables

- `NEXT_PUBLIC_API_URL` - Backend API URL (default: http://localhost:5000/api)

## Converting Components

Components that used Electron IPC should now use the API services. The `lib/database.ts` file provides a compatibility layer, but it's recommended to update components to use the API services directly.

