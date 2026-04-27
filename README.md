# Invoice Operations Dashboard

Full-stack admin dashboard for customer billing operations, built with a Laravel API and a React frontend. The project focuses on practical business workflows: managing customers, tracking invoices, recording payments, and monitoring collections through a compact operations view.

## What the project includes

- Token-based authentication with Laravel Sanctum
- Customer management with search and update flows
- Invoice creation, editing, filtering, and deletion
- Partial and full payment recording with balance tracking
- Dashboard summary with revenue trend, status mix, and recent invoice activity
- Persistent SQLite setup for a fast local demo workflow

## Stack

### Backend

- PHP 8.2
- Laravel 10
- SQLite
- Laravel Sanctum

### Frontend

- React 18
- Vite
- Axios
- Chart.js
- Lucide React

## Project structure

```text
4-admin-dashboard/
  backend/   Laravel API
  frontend/  React admin dashboard
```

## Local setup

### Backend

```bash
cd backend
composer install
cp .env.example .env
php artisan migrate --seed
php artisan serve --host=127.0.0.1 --port=8000
```

Backend URL:

```text
http://127.0.0.1:8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend URL:

```text
http://127.0.0.1:5173
```

Use `npm run dev` as-is. If you pass `127.0.0.1` or `5173` directly after the command, Vite can interpret them as positional arguments instead of host and port options.

## Demo credentials

```text
Email:    admin@invoicepro.test
Password: password123
```

## Main API routes

```text
POST   /api/auth/login
POST   /api/auth/logout
GET    /api/auth/me
GET    /api/dashboard/summary
GET    /api/customers
POST   /api/customers
PUT    /api/customers/{id}
DELETE /api/customers/{id}
GET    /api/invoices
POST   /api/invoices
PUT    /api/invoices/{id}
DELETE /api/invoices/{id}
POST   /api/invoices/{id}/payments
```

## Verification

Backend:

```bash
php artisan test
```

Frontend:

```bash
npm run build
```
