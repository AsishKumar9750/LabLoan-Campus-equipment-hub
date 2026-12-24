# LabLoan — MERN Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build **LabLoan** on the **MERN stack** (MongoDB, Express.js, React.js, Node.js) — a multi-department college lab equipment booking, return/damage tracking, and overdue-flagging web application for Students, Lab Technicians, and Admins.

**Architecture:** Decoupled TypeScript monorepo with an Express.js + Mongoose (MongoDB) REST API in `server/` enforcing overlap prevention (serialized per equipment lock / MongoDB query & atomic guard), role/department RBAC, damage quarantine, and dynamic overdue detection, paired with a React + Vite + Tailwind CSS SPA in `client/` proxying `/api` to port 4000. Automated tests run against real MongoDB via `mongodb-memory-server`.

**Tech Stack:** Node.js v26.13.0, TypeScript, MongoDB + Mongoose, `mongodb-memory-server` (tests/optional local dev), Express.js, React 19, Vite, Tailwind CSS, Lucide React, Vitest, Supertest, Testing Library.

**Spec:** [2026-12-24-labloan-design.md](file:///e:/PROJECTS/frigga-labs-OA-Asish/software-development/docs/superpowers/specs/2026-12-24-labloan-design.md)  
**Code0 Log:** [code0-usage-log.md](file:///e:/PROJECTS/frigga-labs-OA-Asish/software-development/docs/code0-usage-log.md)

## Global Constraints

- **Required stack:** MERN (MongoDB, Express.js, React.js, Node.js).
- **MongoDB config:** Connect via `process.env.MONGODB_URI` (default `mongodb://127.0.0.1:27017/labloan`). Never commit real Atlas credentials (provide `server/.env.example`).
- **Security:** Password hashing with `crypto.scryptSync` + per-user random salt; HMAC-SHA256 bearer tokens; strict Mongoose validation & no raw `$where`/unsanitized query objects.
- **Overlap prevention:** Strict half-open interval `[start_time, end_time)` serialized per equipment ID (`effectiveEnd = max(endTime, now)` for `checked_out` bookings). Back-to-back bookings are allowed.
- **Consistent tech scoping:** `canManageLab(user, labDepartmentId)` enforced across all tech endpoints.
- **Overdue computation:** Dynamically derived (`status === 'checked_out' && endTime < now`).
- **API response contract:** Keep clean snake_case JSON DTOs (`id`, `department_id`, `lab_id`, `equipment_id`, `start_time`, `end_time`, `is_overdue`, `overdue_hours`, `at_risk`, etc.) mapped from Mongoose documents.

## Review Focus

- **Overdue pickup race:** Booking or checking out an instrument currently `checked_out` past its `endTime` must block immediate overlap and reject second checkout with `409 Conflict`.
- **Quarantine with upcoming bookings:** Marking an instrument `maintenance`/`retired` preserves existing `confirmed` bookings, returns `affected_bookings_count`, flags them `at_risk: true`, and blocks checkout.
- **Student privacy on `GET /api/equipment/:id`:** Students see anonymized busy slots and `active_issue_summary` instead of borrower PII or raw damage reports.
- **Back-to-back vs. partial overlap boundaries:** `[14:00, 16:00)` immediately after `[12:00, 14:00)` succeeds; `[13:59, 16:00)` fails with `409 Conflict`.
- **Cross-department technician authorization:** Department-scoped technician (`tech.ece@labloan.edu`) gets `403 Forbidden` on CS/ROB/PHY mutations.

---

### Task 1: Workspace Scaffolding, Mongoose Models, Auth & Seed

**Files:**
- Create: `package.json`, `.gitignore`, `server/.env.example`, `docs/code0-usage-log.md`
- Create: `server/package.json`, `server/tsconfig.json`, `server/vitest.config.ts`
- Create: `server/src/db/models.ts` (Mongoose schemas: `Department`, `Lab`, `User`, `Equipment`, `Booking`, `DamageReport`)
- Create: `server/src/db/index.ts` (`connectMongo`, `disconnectMongo`)
- Create: `server/src/db/seed.ts` (`seedDatabase`)
- Create: `server/src/lib/auth.ts`, `server/src/lib/errors.ts`
- Test: `server/tests/auth.test.ts`

- [ ] Initialize git repo, manifests, and install server deps (`express`, `cors`, `mongoose`, `dotenv`, `zod`, `tsx`, `typescript`, `vitest`, `supertest`, `mongodb-memory-server`, `@types/*`).
- [ ] Write failing `auth.test.ts` (password hash/verify, token sign/verify/tamper, `canManageLab`, idempotent `seedDatabase` counts on `mongodb-memory-server`).
- [ ] Implement `models.ts`, `index.ts`, `seed.ts`, `auth.ts`, `errors.ts`.
- [ ] Verify `auth.test.ts` passes and commit.

### Task 2: Booking Service (MongoDB Overlap Guard, Overdue, Checkout, Return & Damage)

**Files:**
- Create: `server/src/services/bookingService.ts`
- Test: `server/tests/booking.test.ts`

- [ ] Write failing `booking.test.ts` covering instant booking, `409` overlap, back-to-back allowed, overdue `checked_out` blocking immediate overlap & second checkout, policy limits (14d max, 60d advance, 5 active max, 5-min past grace), dynamic overdue hours, damaged return auto-report + quarantine keeping `confirmed` bookings `at_risk`, lost return → `retired`, cancel RBAC, cross-dept tech `403`, and concurrent booking race test.
- [ ] Implement `bookingService.ts` using per-equipment async mutex queue + MongoDB atomic check (works reliably on both standalone MongoDB and replica sets/Atlas, without requiring replica-set multi-doc transactions in local dev).
- [ ] Verify `booking.test.ts` passes and commit.

### Task 3: Equipment, Departments, Damage Reports & Dashboard Services

**Files:**
- Create: `server/src/services/equipmentService.ts`
- Create: `server/src/services/damageReportService.ts`
- Create: `server/src/services/dashboardService.ts`
- Test: `server/tests/equipment.test.ts`

- [ ] Write failing `equipment.test.ts` covering filters, student privacy on `getEquipmentDetail`, `updateEquipment` returning `affected_bookings_count`, standalone damage report severity quarantine rules, resolve-to-restore logic, and cross-dept tech `403`.
- [ ] Implement services and verify tests pass; commit.

### Task 4: Express REST API, Middleware & Integration Tests

**Files:**
- Create: `server/src/middleware/auth.ts`
- Create: `server/src/routes/{auth,departments,equipment,bookings,damageReports,dashboard,users}.ts`
- Create: `server/src/app.ts`, `server/src/index.ts`
- Test: `server/tests/api.test.ts`

- [ ] Write failing Supertest integration tests for all API endpoints, RBAC, overlap `409`, overdue filter, privacy DTO, and damage resolution.
- [ ] Implement middleware, routes, `app.ts`, and `index.ts` (supports `MONGODB_URI`, plus optional `USE_IN_MEMORY_MONGO=true` dev fallback if local `mongod` isn't running).
- [ ] Verify `npm --prefix server test` and `npm --prefix server run build` pass; commit.

### Task 5: Frontend Foundation (Vite + React + Tailwind + Auth + Layout)

**Files:**
- Create: `client/package.json`, `client/tsconfig.json`, `client/vite.config.ts`, `client/index.html`, `client/src/index.css`
- Create: `client/src/types/index.ts`, `client/src/api/client.ts`, `client/src/context/AuthContext.tsx`
- Create: `client/src/components/{StatusBadge,Layout}.tsx`, `client/src/pages/LoginPage.tsx`
- Create: `client/src/App.tsx`, `client/src/main.tsx`

- [ ] Scaffold React + Vite + Tailwind CSS + Lucide + Vitest/Testing Library client.
- [ ] Build API client, AuthContext, StatusBadge, responsive role-aware sidebar Layout (with live overdue badge), and LoginPage with quick-login demo buttons.
- [ ] Verify `typecheck` and `build` pass; commit.

### Task 6: Dashboard, Equipment Catalog, Detail Timeline & Booking Modal

**Files:**
- Create: `client/src/components/BookingModal.tsx`
- Create: `client/src/pages/{DashboardPage,EquipmentCatalogPage,EquipmentDetailPage}.tsx`
- Modify: `client/src/App.tsx`

- [ ] Implement dashboard KPIs, overdue banner, dept breakdown, catalog filters/search, detail view with anonymized busy slots vs. tech/admin details, and instant booking modal surfacing `409` conflicts cleanly.
- [ ] Verify `typecheck` and `build` pass; commit.

### Task 7: Student Bookings, Technician Desk, Overdue Queue, Damage Reports & Admin Console

**Files:**
- Create: `client/src/components/{ReturnModal,DamageReportModal,EquipmentModal}.tsx`
- Create: `client/src/pages/{MyBookingsPage,TechnicianDeskPage,OverduePage,DamageReportsPage,AdminConsolePage}.tsx`
- Modify: `client/src/App.tsx`

- [ ] Implement all role workflows: bookings cancel/`at_risk`/overdue badges, technician checkout/return+damage, overdue queue, damage reports + resolve/restore, admin console (departments, labs, equipment CRUD with affected-bookings warning, user roles).
- [ ] Verify `typecheck` and `build` pass; commit.

### Task 8: Client Tests, Parallel Code & UI Reviews, Full Verification & Wrap-up

**Files:**
- Create: `client/tests/components.test.tsx`

- [ ] Write and pass client component tests (`StatusBadge`, `BookingModal`, `EquipmentCatalogPage`).
- [ ] Run parallel review agents (`gsd-code-review` + `gsd-ui-review`) and resolve any material findings.
- [ ] Run full `npm run typecheck`, `npm run build`, `npm test`, and live MERN smoke check.
- [ ] Present final summary including `docs/code0-usage-log.md` instructions for recording the 3–5 Code0 VS Code extension activities.
