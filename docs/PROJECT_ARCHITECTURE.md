# Project Architecture & Intelligence

## 1. Project Overview
- **Project Name:** Hetal Trading Co. Portal
- **Project Purpose:** Enterprise resource planning (ERP), sales/purchase ledger, quotation generator, and role-based management system.
- **Main Functionality:**
  - Role-based workspaces: Admin Console, Accountant Board, Marketing Portal.
  - Sales & Purchase tracking across departments (RE - Patel Home Decore / PHD - Hetal Trading Co).
  - Client & Vendor management with Credit/Debit ledgers and payment synchronization.
  - Quotation generation with customizable item lines, taxes, and bank details.
  - Sales Returns & Purchase Returns (Credit Notes) with automatic stock and ledger adjustments.
  - Excel export utilities for accounting and audit reporting.
- **Target Users:** Internal business administrators, accountants, and marketing/sales representatives.
- **Current Implementation Status:** Active production/staging web application.

---

## 2. Technology Stack
- **Frontend Framework:** Next.js (App Router, v16.2.10) with React 19.2.4
- **Language:** TypeScript 5
- **Styling:** Tailwind CSS v4, PostCSS
- **State Management & Data Fetching:** TanStack React Query v5, Axios (with automatic JWT refresh interceptor)
- **Backend / API:** Next.js App Router API Routes (`/app/api/...`)
- **Database ORM:** Prisma ORM v5.22.0
- **Database Engine:** PostgreSQL (Local Docker container `hetal_trading_postgres` on port 5436 for development; Supabase / cloud connection strings supported for production)
- **Authentication:** Stateless JWT (`jsonwebtoken`), HttpOnly refresh cookie rotation (`cookie`), `bcryptjs` password hashing
- **File & Export Processing:** `exceljs`, `xlsx`
- **Build & Development Tools:** `tsx`, ESLint 9, Prettier

---

## 3. Complete Project Structure

```text
c:\Bhavya\Infine Room\Hetal Trading Co\
├── app/
│   ├── (auth)/                  # Public auth routes (login, register)
│   ├── accountant/              # Accountant workspace pages (sales, ledger, returns)
│   ├── admin/                   # Admin console pages (user directory, stats, audit)
│   ├── marketing/               # Marketing portal pages (leads, campaigns)
│   ├── api/                     # Next.js route handlers
│   │   ├── admin/               # Admin endpoints (users, stats)
│   │   ├── auth/                # Authentication endpoints (login, logout, refresh, register)
│   │   ├── clients/             # Client management endpoints
│   │   ├── customers/           # Legacy/Customer leads endpoints
│   │   ├── ledgers/             # Client ledgers (Credit/Debit entries)
│   │   ├── products/            # Product inventory endpoints
│   │   ├── purchases/           # Vendor purchase transactions
│   │   ├── quotations/          # Quotation creation & PDF/Print data
│   │   ├── sales/               # Sales transactions & billing
│   │   ├── seed/                # Dev seed endpoints
│   │   ├── settings/            # Bank and application settings
│   │   └── vendors/             # Vendor directory & payments
│   ├── layout.tsx               # Root layout with QueryProvider and AuthProvider
│   ├── page.tsx                 # Root redirect to /login
│   └── globals.css              # Global styles & Tailwind imports
├── components/
│   ├── AuthProvider.tsx         # Client authentication context & Axios token refresh interceptors
│   ├── DashboardShell.tsx       # Sidebar, navigation, layout headers, user profile badge
│   ├── ProtectedRoute.tsx       # Route guard based on auth status
│   ├── RoleGuard.tsx            # Conditional render guard based on user roles
│   ├── PurchaseReturnModal.tsx  # Modal dialog for creating vendor purchase returns / credit notes
│   ├── SalesReturnModal.tsx     # Modal dialog for creating client sales returns
│   ├── PWAInstallPrompt.tsx     # Progressive Web App installation banner
│   └── QueryProvider.tsx        # TanStack React Query client provider
├── lib/
│   ├── auth.ts                  # Auth token verification & session retrieval helpers
│   ├── dateUtils.ts             # Date parsing & formatting utilities
│   ├── excelExport.ts           # ExcelJS workbook generation for accounting ledgers
│   ├── formatters.ts            # Currency, numbers, and string formatters
│   ├── jwt.ts                   # Token signing and validation utilities
│   ├── paymentSync.ts           # Logic to sync payments with invoices and ledgers
│   └── prisma.ts                # PrismaClient singleton instance
├── prisma/
│   ├── schema.prisma            # Prisma schema models & relations
│   └── seed.ts                  # Database seeding script
├── docs/
│   └── PROJECT_ARCHITECTURE.md  # Central project architecture & intelligence documentation
├── public/                      # Static assets, Hetal Trading Co. logos (logo-icon.png, logo-full.png), QR codes
├── scripts/                     # Utility scripts (test-auth.js, setup-db.sh)
├── package.json                 # Project dependencies & scripts
├── tsconfig.json                # TypeScript compiler configuration
└── next.config.js               # Next.js runtime configuration
```

---

## 4. Application Architecture
- **Architecture Pattern:** Serverless / App Router architecture with client-side SPA navigation inside authenticated layouts.
- **Frontend/Backend Separation:**
  - Frontend: React 19 components using React Query hooks for remote data caching and mutation.
  - Backend: Route handlers (`route.ts`) in `app/api/` accessing PostgreSQL via Prisma.
- **Data Flow:**
  1. Client sends request via configured `axios` instance.
  2. If access token expires (401), Axios interceptor calls `/api/auth/refresh` to rotate refresh token stored in HttpOnly cookie.
  3. API handlers verify JWT via `lib/auth.ts`, extract user session, check permissions, and query database via Prisma.
  4. Response returned to client and React Query caches/invalidates corresponding queries.

---

## 5. Frontend Architecture
- **Routes & Navigation:**
  - `/(auth)/login` & `/(auth)/register`: Public authentication views.
  - `/admin/*`: Administrator views (User administration, system metrics, audit logs).
  - `/accountant/*`: Accounting views (Ledgers, Sales, Purchases, Returns, Billing).
  - `/marketing/*`: Marketing views (Clients, Leads, Quotes).
- **Core Components:**
  - `DashboardShell`: Standard sidebar and top-nav layout for authenticated users.
  - `ProtectedRoute`: Wraps pages, redirecting unauthenticated users to `/login`.
  - `RoleGuard`: Conditionally hides/shows features based on user role (`ADMIN`, `ACCOUNTANT`, `MARKETING`).
- **Styling:** Tailwind CSS utility classes with responsive styling.

---

## 6. Backend Architecture
- **Route Handlers (`app/api`):**
  - Next.js 16 Route Handlers using `NextRequest` and `NextResponse`.
  - JWT verification via `lib/auth.ts` (`verifyAuth(req)`).
  - Role-based authorization enforced per route.
  - Error handling returns standard JSON payloads: `{ error: string }`.

---

## 7. Database Architecture
- **Database Provider:** PostgreSQL via Prisma.
- **Core Models:**
  - `User`: Accounts with roles (`ADMIN`, `ACCOUNTANT`, `MARKETING`).
  - `Product`: Catalog items with serial numbers, purchase/selling price, GST rate, department (`RE`, `PHD`), and inventory.
  - `Client`: Customer profiles with address, GST details, payment terms (`maxDueDays`).
  - `Sales`: Invoiced sales records linking Client, Product, User, and paid status.
  - `Ledger`: Financial transaction history (CREDIT/DEBIT) per client and department.
  - `Vendor`: Supplier profiles for purchase management.
  - `VendorPayment`: Payment logs to vendors.
  - `Purchase`: Procurement transactions updating product inventory.
  - `Quotation` & `QuotationItem`: Multi-line quotation bills.
  - `BankDetails`: Configurable bank account and UPI details for departments (`RE`, `PHD`).
  - `SalesReturn` & `SalesReturnItem`: Credit note records for items returned by clients.
  - `PurchaseReturn` & `PurchaseReturnItem`: Debit note records for items returned to suppliers.
  - `AuditLog`: Security audit events (logins, sales bookings, mutations).

---

## 8. Authentication & Security
- **Access Tokens:** Short-lived JWT (15 minutes) passed in authorization headers or client memory.
- **Refresh Tokens:** Long-lived JWT (7 days) stored in HttpOnly, SameSite=Lax cookie.
- **Cookie Security:** Cookies set with `httpOnly: true`, `sameSite: "lax"`, and `secure: process.env.NODE_ENV === "production"`.
- **Password Protection:** Passwords salted and hashed with `bcryptjs`.
- **Sensitive Variables:** Never commit secret keys or DB connection credentials.

---

## 9. Development Commands
- **Install Dependencies:** `npm install`
- **Development Server:** `npm run dev`
- **Production Build:** `npm run build`
- **Start Production Server:** `npm start`
- **Database Migrations:** `npm run prisma:migrate` (Requires explicit approval if destructive)
- **Database Seeding:** `npm run prisma:seed`
- **Linting:** `npm run lint`

---

## 10. Documentation Maintenance
- **Last Verified Date:** 2026-12-02
- **Status:** Added official Hetal Trading Co. PNG logos (`public/logo-icon.png` without text and `public/logo-full.png` with text) and applied the HT icon logo plus "Paints • Water Tanks • Hardware" branding across navbar header, layout footer, auth pages, PWA manifest/icons, invoices, ledger reports, quotations, and Excel export titles.
