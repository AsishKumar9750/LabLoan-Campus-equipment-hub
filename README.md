# LabLoan — Campus Equipment Hub

A full-stack **MERN** (MongoDB, Express, React, Node.js) application for multi-department college lab equipment browsing, booking approvals, checkout/return tracking, overdue reissue/extension, and damage reporting with role-based access control.

> **Detailed Documentation:** See [docs/PROJECT_DOCUMENTATION.pdf](docs/PROJECT_DOCUMENTATION.pdf) for the complete architecture guide, REST API reference, Mongoose schemas, seeded data inventory, and full reports for Activities 1–5 (Prompt, Code0 Response, Actual Contribution, Independent Verification, and Outcome).

---

## Tech Stack

| Layer | Technology | Version / Notes |
|---|---|---|
| **Frontend** | React, TypeScript, Vite | React `^19.0.0`, Vite `^6.1.0`, TS `^5.7.3` |
| **Styling & Icons** | Tailwind CSS, Lucide React | Tailwind CSS `^4.0.6` (`@tailwindcss/vite`), `lucide-react ^0.475.0` |
| **Backend** | Node.js, Express, TypeScript | Express `^4.21.2`, `tsx ^4.19.3`, ESM modules |
| **Database** | MongoDB, Mongoose | Mongoose `^8.10.1` (`mongodb-memory-server ^10.1.4` for tests/local demo) |
| **Validation** | Zod | `zod ^3.24.2` |
| **Auth & Security** | Node `crypto`, CORS, dotenv | `scryptSync` per-user salted hashing, HMAC-SHA256 bearer tokens, `cors ^2.8.5` |
| **Testing** | Vitest, Supertest, Testing Library | Vitest `^3.0.5`, Supertest `^7.0.0`, `@testing-library/react ^16.2.0`, `jsdom ^26.0.0` |

---

## Project Structure

```text
software-development/
├── package.json                      # Root scripts (dev, build, typecheck, test)
├── scripts/
│   └── dev.mjs                       # Spawns server & client dev servers concurrently
├── docs/
│   ├── PROJECT_DOCUMENTATION.md      # Comprehensive project details & Activities 1–5 reports
│   └── code0-usage-log.md            # Code0 VS Code extension activity log template
├── client/                           # React 19 + Vite + Tailwind CSS 4 frontend
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts                # Vite dev proxy (/api -> http://localhost:4000) & Vitest config
│   ├── src/
│   │   ├── main.tsx
│   │   ├── index.css
│   │   ├── App.tsx                   # State-based navigation, global state & 10s auto-refresh
│   │   ├── api/
│   │   │   └── client.ts             # Centralized fetch wrapper, Bearer token & 401 handler
│   │   ├── context/
│   │   │   └── AuthContext.tsx       # Auth state, login/register/logout, /api/auth/me check
│   │   ├── hooks/
│   │   │   └── useAutoRefresh.ts     # Visibility/focus-aware polling hook
│   │   ├── types/
│   │   │   └── index.ts              # Frontend TypeScript interfaces
│   │   ├── components/
│   │   │   ├── Layout.tsx            # Role-gated sidebar & responsive mobile drawer
│   │   │   ├── StatusBadge.tsx       # Reusable status/condition pill badge
│   │   │   ├── BookingModal.tsx      # Create booking request modal (409 conflict UX)
│   │   │   ├── ReissueModal.tsx      # Extend/reissue checked-out/overdue booking modal
│   │   │   ├── ReturnModal.tsx       # Process equipment return & damage report modal
│   │   │   ├── DamageReportModal.tsx # Log standalone equipment damage report modal
│   │   │   └── EquipmentModal.tsx    # Create/edit equipment modal
│   │   └── pages/
│   │       ├── LoginPage.tsx         # Separate Member (Student/Tech) & Admin portals
│   │       ├── DashboardPage.tsx     # Role-scoped KPIs & department breakdown
│   │       ├── EquipmentCatalogPage.tsx
│   │       ├── EquipmentDetailPage.tsx
│   │       ├── MyBookingsPage.tsx    # Booking stepper & cancellation
│   │       ├── TechnicianDeskPage.tsx# Checkout queue, active loans, reissue & return
│   │       ├── OverduePage.tsx       # Overdue tracking, KPIs, reissue & return
│   │       ├── DamageReportsPage.tsx # Damage triage & resolution workflow
│   │       └── AdminConsolePage.tsx  # Approvals, Inventory, Departments/Labs, Users/Roles
│   └── tests/
│       ├── setup.ts                  # jest-dom & localStorage polyfill
│       └── components.test.tsx       # 10 React Testing Library tests
└── server/                           # Express 4 + Mongoose 8 + Zod 3 backend
    ├── .env.example
    ├── package.json
    ├── tsconfig.json
    ├── vitest.config.ts
    ├── src/
    │   ├── index.ts                  # Entry point, MongoDB connection, auto-seed & listen
    │   ├── app.ts                    # Express app factory (createApp), routes & error handler
    │   ├── db/
    │   │   ├── index.ts              # Mongoose connect/disconnect helpers
    │   │   ├── models.ts             # 6 Mongoose models (Department, Lab, User, Equipment, Booking, DamageReport)
    │   │   └── seed.ts               # Idempotent seedDatabase() & reseedDatabase()
    │   ├── scripts/
    │   │   └── reseed.ts             # CLI reseed script (guarded against production unless --force)
    │   ├── lib/
    │   │   ├── auth.ts               # scrypt password hashing, HMAC-SHA256 tokens, canManageLab()
    │   │   └── errors.ts             # AppError class
    │   ├── middleware/
    │   │   └── auth.ts               # asyncHandler, requireAuth, requireRole
    │   ├── routes/
    │   │   ├── auth.ts               # /api/auth (login, register, me)
    │   │   ├── departments.ts        # /api/departments & labs
    │   │   ├── equipment.ts          # /api/equipment CRUD & privacy-redacted detail
    │   │   ├── bookings.ts           # /api/bookings lifecycle & reissue
    │   │   ├── damageReports.ts      # /api/damage-reports
    │   │   ├── dashboard.ts          # /api/dashboard/summary
    │   │   └── users.ts              # /api/users (admin list & role assignment)
    │   └── services/
    │       ├── bookingService.ts     # Mutex lock, overlap math, lifecycle & reissue logic
    │       ├── equipmentService.ts   # Departments, labs, equipment filtering & detail privacy
    │       ├── damageReportService.ts# Severity quarantine & auto-restore logic
    │       └── dashboardService.ts   # Role-scoped summary & department breakdown
    └── tests/
        ├── api.test.ts               # 3 Supertest REST API integration tests
        ├── auth.test.ts              # 4 auth & seedDatabase tests
        ├── booking.test.ts           # 7 booking lifecycle & concurrency tests
        ├── equipment.test.ts         # 4 equipment & damage report service tests
        └── pure.test.ts              # 4 pure helper unit tests (no MongoDB required)
```

---

## Getting Started

### Prerequisites
- Node.js 18+ and npm
- Local MongoDB instance (or set `USE_IN_MEMORY_MONGO=true` in `server/.env` for local demos)

### Installation & Environment

```bash
npm install
npm --prefix server install
npm --prefix client install
cp server/.env.example server/.env
```

`server/.env.example` variables:

```env
PORT=4000
MONGODB_URI=mongodb://127.0.0.1:27017/labloan
# Set to true only for local demos when no local MongoDB / Atlas URI is available
USE_IN_MEMORY_MONGO=false
JWT_SECRET=change-this-secret-in-production
```

### Available Commands

| Command | Description |
|---|---|
| `npm run dev` | Run both Express backend (`:4000`) and Vite frontend concurrently |
| `npm run dev:server` | Run only the backend (`tsx watch src/index.ts`) |
| `npm run dev:client` | Run only the frontend (`vite`) |
| `npm run build` | TypeScript-compile server and build client bundle |
| `npm run typecheck` | Run `tsc --noEmit` across both `server` and `client` |
| `npm test` | Run server and client Vitest suites |
| `npm run test:server` | Run server tests (`server/tests/*.test.ts`) |
| `npm run test:client` | Run client tests (`client/tests/components.test.tsx`) |
| `npm --prefix server run reseed` | Wipe and reseed database (blocks `NODE_ENV=production` unless `--force`) |

### Seeded Demo Accounts

All seeded accounts share the demo password **`password123`** (see [docs/PROJECT_DOCUMENTATION.md](docs/PROJECT_DOCUMENTATION.md#seeded-database-inventory) for full counts):

- **Admin:** `admin@labloan.edu`
- **Technicians:** `tech.ece@labloan.edu` (ECE), `tech.rob@labloan.edu` (ROB), `tech.all@labloan.edu` (all departments)
- **Students:** `alice@labloan.edu`, `bob@labloan.edu`, `charlie@labloan.edu`, `diana@labloan.edu`

---

## Core Workflows

- **Booking Lifecycle:** `pending` (student request) → `confirmed` (admin approval) or `rejected` (admin denial frees slot) → `checked_out` (technician/admin) → `returned` (with condition & optional damage report). Students can `cancel` `pending`/`confirmed` bookings.
- **Overdue Handling & Reissue:** Overdue status is computed dynamically (`status === 'checked_out' && endTime < now`). Technicians and admins can extend/reissue checked-out or overdue bookings via `POST /api/bookings/:id/reissue`.
- **Damage Quarantine:** Severe/moderate/lost reports quarantine equipment (`maintenance`/`retired`), flagging overlapping future bookings as `at_risk`. Resolving blocking reports restores `available` status.
- **Role-Based Access Control:** Separate Member (Student/Technician) and Admin login portals; `requireAuth` re-queries the DB on every request; `canManageLab` scopes technicians to their assigned department.

---

## UI Design System

The frontend uses a **Workshop Parts-Bin Crib** aesthetic built for bright lab stockroom screens and laptops:

- **Palette:** Warm stone canvas (`#f2f2ee`), crisp white panels divided by `1px solid #d4d4cb` hairlines, deep anodized spruce navigation rail (`#18221e`), and safety-vermilion primary action accent (`#c2410c`).
- **Layout & Density:** Sharp `4px`/`6px` corners (flat hairline borders instead of floating shadow cards), a ruled 4-column dashboard status ledger strip, dense department readiness table, and bordered monospace asset tags (`ECE-RPI-001`, room codes, student IDs) for fast counter scanning.
- **Accessibility & Polish:** High-contrast semantic status badges and empty-state text, one-click **Clear filters** recovery in the equipment catalog, clean modal headings without decorative eyebrows, and `Escape` / backdrop-click / `role="dialog"` accessibility across `BookingModal`, `ReissueModal`, and `ReturnModal`.

---

## Areas of Improvement (Code0 Agent Suggestions)

### 1. Prioritized Improvements to Implement

| Improvement | Priority | Recommendation |
|---|---|---|
| Global JSON 404 error handler | High | Implement |
| MongoDB duplicate-key error handling | High | Implement |
| Strict request validation using Zod | High | Implement |
| Reject empty PATCH requests | High | Implement |
| Booking form date/time validation | High | Implement |
| Seed data production protection | High | Implement |
| CORS origin restriction | High | Implement |
| Helmet security headers | High | Implement |
| Login/register rate limiting | High | Implement |
| Consistent API error responses | Medium | Implement |
| Modal accessibility (Escape, focus handling) | Medium | Implement |
| Confirmation dialogs for sensitive actions | Medium | Implement |
| Correct outdated seed test expectation | High | Implement |

**Why these?**

These changes are focused and demonstrate core software engineering principles:
- Input validation and data integrity
- Secure API development
- Error handling
- User experience
- Testing and debugging
- Production awareness

### 2. Future Enhancements (Consider Later)

| Improvement | Recommendation | Reason |
|---|---|---|
| React Router | Consider later | Requires navigation architecture changes. |
| React Query | Defer | Current state management works; migration may introduce regressions. |
| Shared frontend/backend API types | Defer | Useful for larger applications, not essential now. |
| Pagination and server-side sorting | Future enhancement | Important when inventory grows. |
| Audit history | Future enhancement | Valuable for institutional accountability. |
| MongoDB transactions | Evaluate carefully | Valuable for multi-document consistency, but requires transaction-capable MongoDB deployment. |
| Distributed booking locks | Future enhancement | Important for multi-instance deployments. |
| OpenAPI documentation | Optional | Useful, but not essential for demonstrating MERN fundamentals. |
| End-to-end testing with Playwright | Consider | Valuable additional testing evidence. |
| Structured logging and request IDs | Future enhancement | More relevant to production monitoring. |

> **Important Concurrency Note:** MongoDB transactions and concurrency protection are genuine correctness concerns if the system is deployed across multiple server instances. Today, `withEquipmentLock` (`server/src/services/bookingService.ts`) uses an in-process JavaScript `Map` mutex, which protects a **single Node.js process** only. Multi-instance deployments require MongoDB transactions (replica set) and/or distributed locks.

---

## Code0 Review Activities (Activities 1–5)

Each activity below links to its complete record in [docs/PROJECT_DOCUMENTATION.md](docs/PROJECT_DOCUMENTATION.md) containing **Prompt**, **Code0 Response**, **Actual Contribution**, **Independent Verification**, and **Outcome**, along with the captured CodeZero VS Code screenshots stored in `docs/screenshots/`.

### Activity 1 – Architecture Review

**Prompt:**
> I am developing a MERN-stack application called LabLoan – Campus Equipment Hub. Perform a comprehensive architectural review of my existing project. Examine: 1. Overall project structure and folder organization. 2. React components, pages, routing and state management. 3. Express server, API routes, services and middleware. 4. MongoDB integration, Mongoose schemas and database models. 5. Frontend-backend communication. 6. Authentication and role-based authorization. 7. Code organization, maintainability and separation of concerns. 8. Architectural issues, duplicated code and missing components. Clearly classify findings as implemented, partially implemented or missing. Do not modify any files. Provide a structured report with actionable recommendations.

- **Key Findings:** Core MERN architecture, RBAC, and `routes → services → models` flow are implemented; client routing, CORS, query scoping, and multi-instance locking are partially implemented; `helmet`, rate limiting, shared types, React Error Boundary, and token revocation are missing.
- **Full Report:** [Activity 1 in docs/PROJECT_DOCUMENTATION.md](docs/PROJECT_DOCUMENTATION.md#activity-1--architecture-review)

**Screenshots:**

![Activity 1 – CodeZero Prompt](docs/screenshots/activity-1-prompt.png)
![Activity 1 – Architecture Findings & Missing Items](docs/screenshots/activity-1-findings.png)

### Activity 2 – Backend API Review

**Prompt:**
> Review the backend implementation of my LabLoan MERN application. Examine: 1. REST API structure and naming conventions. 2. HTTP methods and status codes. 3. Request validation using Zod. 4. Error handling and exception management. 5. Consistency of API responses. 6. Separation of routes and business logic. 7. Authentication and authorization middleware. 8. Security vulnerabilities and maintainability issues. Identify actual implementation problems, explain their root causes and recommend appropriate solutions. Do not modify files yet. Prioritize findings by severity: Critical, High, Medium and Low.

- **Key Findings:** 25 REST endpoints reviewed. Flagged **1 Critical** (unconditional auto-seed with `password123`), **5 High** (no rate limiting + `scryptSync`, open CORS + no `helmet`, unprojected `passwordHash`, missing `11000`/Mongoose error handling, 7-day non-revocable custom token), **9 Medium** (missing JSON 404, Zod gaps, silent `booking_id` drop, in-memory mutex, route leakage in `auth.ts`/`users.ts`, unbounded reads, no self-demotion guard, `MONGODB_URI` logged in `reseed.ts`, no graceful shutdown), and **3 Low** issues.
- **Full Report:** [Activity 2 in docs/PROJECT_DOCUMENTATION.md](docs/PROJECT_DOCUMENTATION.md#activity-2--backend-api-review)

**Screenshots:**

![Activity 2 – CodeZero Prompt](docs/screenshots/activity-2-prompt.png)
![Activity 2 – Middleware and Security Gaps](docs/screenshots/activity-2-middleware-security.png)
![Activity 2 – Maintainability Improvements](docs/screenshots/activity-2-improvements.png)

### Activity 3 – MongoDB Integration Review

**Prompt:**
> Review the MongoDB integration of my LabLoan application. Inspect: 1. Mongoose models and schema design. 2. Required fields, data types and validation. 3. Unique constraints and database indexes. 4. MongoDB connection and error handling. 5. CRUD operations and data persistence. 6. Relationships and referential integrity. 7. Booking and equipment state consistency. 8. Database concurrency and transaction handling. 9. Seed and reseed operations. 10. Query performance and scalability. Identify actual issues and distinguish between immediate data-integrity risks and future scalability improvements. Do not modify any files. Provide a prioritized report with recommended solutions.

- **Key Findings:** 6 Mongoose models reviewed (seeded: 4 departments, 5 labs, 8 users, 19 equipment, 17 bookings, 3 damage reports). Immediate risks include single-process mutex, non-transactional multi-write operations, unmapped `11000`/Mongoose errors, missing `returnCondition` enum / `endTime > startTime` validator, and `reissueBooking` ignoring `pending` bookings. Scalability items include pagination, aggregation pipelines, compound indexes, and `.select()` projections.
- **Full Report:** [Activity 3 in docs/PROJECT_DOCUMENTATION.md](docs/PROJECT_DOCUMENTATION.md#activity-3--mongodb-integration-review)

**Screenshots:**

![Activity 3 – CodeZero Prompt](docs/screenshots/activity-3-prompt.png)
![Activity 3 – Equipment Schema & Referential Integrity](docs/screenshots/activity-3-equipment-schema.png)
![Activity 3 – Indexes & Priority Database Issues](docs/screenshots/activity-3-priority-issues.png)

### Activity 4 – React Frontend Review

**Prompt:**
> Review the React frontend of my LabLoan Campus Equipment Hub. Examine: 1. Component architecture and reusability. 2. State management and data flow. 3. Frontend-backend API integration. 4. Loading, success and error states. 5. Form validation and user input handling. 6. Navigation and routing. 7. Responsive design. 8. Accessibility and modal interactions. 9. Role-based UI visibility. 10. Completeness of equipment, booking, technician and admin workflows. Identify broken or incomplete workflows, duplicated components and usability issues. Recommend improvements based on their practical impact. Do not modify any files yet.

- **Key Findings:** All 9 pages and 7 components reviewed, including the working overdue reissue workflow. Key gaps: 4 of 6 modals lack `Escape`/backdrop close and ARIA dialog attributes (none trap/restore focus), no confirmation dialogs for cancel booking or role changes, weak client-side date/trim validation in `BookingModal`/`ReissueModal`, state-based navigation only, and UX bugs (infinite dashboard skeleton on load failure, hidden error in damage resolve modal, misleading catalog booking toast).
- **Full Report:** [Activity 4 in docs/PROJECT_DOCUMENTATION.md](docs/PROJECT_DOCUMENTATION.md#activity-4--react-frontend-review)

**Screenshots:**

![Activity 4 – CodeZero Prompt](docs/screenshots/activity-4-prompt.png)
![Activity 4 – Responsive Issues & Completed Workflows](docs/screenshots/activity-4-workflows.png)
![Activity 4 – Priority Frontend Improvements](docs/screenshots/activity-4-improvements.png)

### Activity 5 – Debugging and Testing Review

**Prompt:**
> Act as a senior software engineer reviewing my LabLoan MERN application. Evaluate the application for potential bugs and testing gaps. Focus on: 1. Equipment browsing and availability. 2. Booking request creation and validation. 3. Admin booking approval and rejection. 4. Technician checkout and return workflows. 5. Overdue equipment handling. 6. Damage reporting and resolution. 7. MongoDB persistence and data consistency. 8. Authentication and role-based access. 9. Invalid inputs and API error handling. 10. Concurrent operations and edge cases. Identify confirmed issues separately from potential bugs. Suggest reproducible test cases with expected results. Execute available tests where possible and clearly report which tests passed, failed or could not execute. Never claim an unexecuted test has passed. Do not modify files without approval.

- **Key Findings:** 32 total `it()` test cases across 6 files (22 server, 10 client). Confirmed outdated seed expectation (`server/tests/auth.test.ts:71` expects `5` users; `seed.ts` inserts `8`), missing JSON 404 handler, missing `11000` error mapping, `reissueBooking` ignoring `pending` bookings, and inconsistent `minor` damage quarantine between `returnBooking` and `createDamageReport`.
- **Full Report:** [Activity 5 in docs/PROJECT_DOCUMENTATION.md](docs/PROJECT_DOCUMENTATION.md#activity-5--debugging-and-testing-review)

**Screenshots:**

![Activity 5 – CodeZero Prompt](docs/screenshots/activity-5-prompt.png)
![Activity 5 – Booking Creation Test Cases](docs/screenshots/activity-5-booking-tests.png)
![Activity 5 – Overdue Handling Test Cases](docs/screenshots/activity-5-overdue-tests.png)
![Activity 5 – Invalid Input & Error Handling Tests](docs/screenshots/activity-5-error-tests.png)

---

## Verification & Test Execution Summary

Results from running available verification commands in this environment (never claiming unexecuted tests passed):

| Command | Result | Details |
|---|---|---|
| `npm run typecheck` | **PASSED** (exit 0) | Both `server` and `client` passed `tsc --noEmit` cleanly. |
| `npm --prefix client test` | **PASSED** (exit 0) | `1 passed (1)` file, **`10 passed (10)`** tests in 17.44s (`tests/components.test.tsx`). |
| `npm --prefix server test` | **PARTIAL** (exit 1) | `tests/pure.test.ts`: **`4 passed (4)`**. 4 MongoMemoryServer suites (`api.test.ts`, `auth.test.ts`, `booking.test.ts`, `equipment.test.ts` — **18 tests**) were **skipped / could not execute** because the offline sandbox blocked downloading `mongodb-windows-x86_64-7.0.24.zip` (`getaddrinfo ENOTFOUND fastdl.mongodb.org`). |
