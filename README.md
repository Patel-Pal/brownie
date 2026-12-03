# Brownie Buddies — Bakery Management & Customer Experience Application

A production-ready, mobile-first web platform for **Brownie Buddies**, combining an editorial artisan bakery storefront with a role-based restaurant operations suite.

## Current Progress: Phases 1–5 Complete

- **Project Setup & Architecture**: Next.js (App Router), TypeScript, Material UI (MUI v7), Tailwind CSS v4, Framer Motion, GSAP, React Hook Form, Zod, Zustand, TanStack Query, PWA manifest & icons.
- **Database & Caching**: Cached global Mongoose connection (`src/lib/mongodb.ts`), resilient Redis client with automatic in-memory fallback (`src/lib/redis.ts`), sliding-window API rate limiting (`src/lib/rate-limit.ts`).
- **Authentication & RBAC**: `bcryptjs` password hashing, `jose` HS256 JWT stored in secure HTTP-only cookies, dual-layer RBAC enforced in `src/proxy.ts` and backend API route guards (`requireApiAuth`, `requireApiPermission`, `requireApiRoles`).
- **Three Operational Roles**: `admin`, `waiter`, `chef` — with Admin Role Matrix, Staff Account Management, Review Moderation, and Configurable Store Settings already functional in `/admin`.
- **Menu Management (Phase 2)**: Category CRUD (names unique, blocked deletes while products exist), product CRUD with variations and `portionCount`, Cloudinary signed image uploads with URL fallback, live availability toggles, and price-change audit trail.
- **Inventory & Recipes (Phase 2)**: Ingredient CRUD with auto-generated SKUs, stock status and expiry alerts, purchase / correction / wastage movements in a transaction (stock never negative, full movement history), and recipes with batch yield, unit-family validation and live per-batch / per-portion costing.
- **Waiter POS, Kitchen Display & Waiter Billing (Phases 3–5)**: Custom Node server (`server.ts`) hosting Next.js and Socket.IO on one port with cookie-authenticated rooms. The whole service is one short loop: the waiter places an order, it appears on the chef's screen, the chef taps Done, and the waiter taps Paid on that order in My orders (found by customer name), and finished orders move to the History tab. Orders are created with server-side price snapshots and idempotency keys, moved through atomic status transitions (ready / cancel, plus reject and the older accept / preparing steps through the API), billed with optional discounts and GST, and paid once with duplicate protection. A waiter can only bill orders they placed. Receipts are printable and downloadable as PDF. There is no reception role.
- **Premium Animated Storefront**: Full responsive landing page (`/`) + `/menu`, `/about`, `/reviews`, and `/contact` featuring GSAP parallax hero, Framer Motion reveals, dynamic MongoDB menu & categories, sales-ranked Best Sellers, interactive Product Detail modal, masonry Gallery with lightbox, Customer Review submission form with admin moderation, and configurable Contact & Timings.

## Quick Start

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   ```bash
   cp .env.example .env.local
   ```
   Set `MONGODB_URI` (MongoDB Atlas or local MongoDB) and a strong `JWT_SECRET`.

3. **Seed roles, staff accounts, menu, reviews, and business settings**:
   ```bash
   npm run seed
   ```

4. **Run the development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

5. **Run checks**:
   ```bash
   npm run typecheck
   npm run lint
   npm test
   npm run build
   ```

## Seeded Demo Accounts

Password for all seeded accounts: `Brownie@123` (override via `SEED_ADMIN_PASSWORD` / `SEED_STAFF_PASSWORD`).

| Role | Email | Default Workspace |
| --- | --- | --- |
| Admin | `admin@browniebuddies.in` | `/admin` |
| Waiter | `waiter@browniebuddies.in` | `/waiter` |
| Chef | `chef@browniebuddies.in` | `/chef` |
## Documentation

- [API Documentation](./docs/API.md)
- [Deployment Guide](./docs/DEPLOYMENT.md)

## Development Roadmap

- **Phase 1 (Complete)**: Project setup, MongoDB/Redis connections, JWT + RBAC authentication, Role & Staff management, Store Settings, Review moderation, and Customer-Facing Landing Page.
- **Phase 2 (Complete)**: Menu & Category CRUD, Product Management with variations, Raw Ingredients with stock adjustments and history, and Recipe/Batch-Yield costing.
- **Phase 3 (Complete)**: Mobile-first Waiter Ordering POS with category/search, variations, per-item notes, a persisted cart, idempotent order creation, "My orders" with live status and cancel, and Socket.IO real-time events.
- **Phase 4 (Complete)**: Phone-style Chef Kitchen Display with New / Done tabs (live counts, oldest order first, minutes-waiting badge) and a single big Done button per order, plus unavailable-ingredient reports and sound alerts with an enable/disable toggle.
- **Phase 5 (Complete)**: Waiter billing from "My orders" (each active order has just Paid and Cancel order buttons, a badge counts ready orders, search by customer name; paid, rejected and cancelled orders are in a History tab with receipts), one-screen checkout with optional discount (reason required), GST, cash/UPI/card payments with duplicate-submission protection, printable receipts and PDF download. The reception role and screen were removed; `npm run seed` retires any old reception account.
- **Phase 6**: Recipe-based Inventory Automation, Atomic Stock Reservations, Deductions & Low-Stock Alerts. (Orders do not touch inventory yet.)
- **Phase 7**: Admin Sales/Inventory/Employee/Customer Analytics, Suppliers, Purchases, Wastage & Expenses.
- **Phase 8**: Customer CRM, Notification Center, OTP/Email verification & Full Audit Logs viewer.
- **Phase 9**: Automated Integration Tests, Security Hardening, Performance Audit & Production Deployment.
"# brownie" 
