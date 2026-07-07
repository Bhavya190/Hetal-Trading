# Raksha & Patel Portal

Welcome to the **Raksha & Patel Enterprise Portal**. This is a secure, role-based business management system built with Next.js (App Router), TypeScript, Prisma, and PostgreSQL. It features robust JWT stateless authentication with HttpOnly cookie-based refresh token rotation.

---

## Features

- **Stateless JWT Authentication**:
  - Access Token (short-lived, 15m) is stored in client memory to mitigate XSS risks.
  - Refresh Token (7d) is stored as a secure, `HttpOnly`, `SameSite=Lax` cookie.
  - Automatic token rotation upon refresh request.
  - Axios interceptors auto-refresh tokens upon receiving `401 Unauthorized` responses.
- **Role-Based Workspaces**:
  - **Admin Console**: User directory management, activation toggles, and new user creation modal.
  - **Accountant Board**: Sales transaction ledger, monthly revenue counters, average order size, and date-range filters.
  - **Marketing Portal**: Lead directory table, quick-create prospect form, and active campaign reach cards.
- **Security Audit Logs**:
  - Automatic tracking of login, logout, user creation, client status changes, and sales bookings.
- **Type-Safe Database Access**:
  - Prisma client database models with appropriate database indices.

---

## Directory Structure

```text
/app
  /api
    /auth
      login/route.ts      # Verifies credentials, sets refresh cookie, issues access token
      logout/route.ts     # Clears the HttpOnly refresh cookie
      refresh/route.ts    # Rotates refresh token, issues new access token
      register/route.ts   # Public registration endpoint (defaults to MARKETING role)
    /admin
      users/route.ts      # GET/POST/PUT users (Admin-only)
      stats/route.ts      # Fetch Admin dashboard statistics
    /sales/route.ts       # GET/POST sales ledger (Admin/Accountant only)
    /products/route.ts    # GET product list
    /customers/route.ts   # GET/POST customer leads (Admin/Marketing/Accountant)
    /seed/route.ts        # GET dev-only database seeding endpoint
  /admin                  # Admin-only pages
  /accountant             # Accountant-only pages
  /marketing              # Marketing-only pages
  /(auth)                 # Auth container routes (login, register)
  layout.tsx              # Application layout wrapping QueryProvider and AuthProvider
  page.tsx                # Server-side redirect to /login
  globals.css             # Tailwind styling base
/components
  DashboardShell.tsx      # Sidebar, headers, badges, and user initials
  ProtectedRoute.tsx      # Client-side router guard
  RoleGuard.tsx           # Client-side conditional component guard
  AuthProvider.tsx        # Client auth context state & Axios interceptors
  QueryProvider.tsx       # TanStack React Query initialization
/lib
  prisma.ts               # Prisma Client singleton
  auth.ts                 # Encryption, token signing, and session retrieval helpers
  jwt.ts                  # Underlying jwt verify/sign helpers
/prisma
  schema.prisma           # Postgres DB schema (User, Customer, Product, Sale, AuditLog)
  seed.ts                 # Database seeding script (2 Admins, 2 Accountants, 2 Marketers)
/scripts
  setup-db.sh             # Starts Postgres container, runs migrations, and seeds DB
  start-dev.sh            # Starts Postgres container and launches dev server
  test-auth.js            # Node-based API authentication integration tests
```

---

## Setup & Running

### 1. Prerequisites
- **Node.js**: v18+ (tested on v24.14)
- **Docker & Docker Compose**: For local PostgreSQL database.

### 2. Environment Configuration
Copy the sample environment variables:
```bash
cp .env.example .env
```
Define your database connection keys:
- **Local Development (Docker)**: Set `DATABASE_URL` to local Postgres connection and `DIRECT_URL` to the same string.
- **Supabase Cloud**: 
  - `DATABASE_URL`: Set this to the pooled connection string (port 6543) with `?pgbouncer=true` parameter for runtime requests.
  - `DIRECT_URL`: Set this to the direct connection string (port 5432) for running database migrations.

### 3. Spin up Database and Seed
You can run the automatic database setup script (requires bash):
```bash
npm run setup-db
```
Or execute the steps manually:
1. Start the PostgreSQL Docker container:
   ```bash
   docker-compose up -d
   ```
2. Apply Prisma schema migrations:
   ```bash
   npx prisma migrate dev --name init
   ```
3. Seed mock database entries:
   ```bash
   npx prisma db seed
   ```

### 4. Run Development Server
Start the Next.js development server:
```bash
npm run dev
```
*Note: If port 3000 is occupied, Next.js will automatically fall back to another port (e.g. `http://localhost:3002`).*

---

## Testing

To run the automated authentication and API integration tests (ensure the dev server is running first):
```bash
npm run test
```
The test suite validates:
1. Valid credentials login & `HttpOnly` cookie injection.
2. Route protection with Authorization headers.
3. Server-side session verification via HttpOnly cookies.
4. Token rotation (rotates both access and refresh keys).
5. Logout clearing token cookies.

---

## Seed Accounts (Autofill Available on Login Page)

You can log in to the dashboards using the following seeded accounts:

| Role | Email | Password |
| :--- | :--- | :--- |
| **ADMIN** | `admin1@example.com` | `adminpassword` |
| **ACCOUNTANT** | `accountant1@example.com` | `accountantpassword` |
| **MARKETING** | `marketing1@example.com` | `marketingpassword` |
