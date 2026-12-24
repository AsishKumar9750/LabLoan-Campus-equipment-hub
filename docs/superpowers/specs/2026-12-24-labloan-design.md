# LabLoan — Design Specification

**Date:** 2026-12-24  
**Status:** Draft (pending approval)  
**Size:** Project (full-stack web application)

---

## 1. Intent & Why

College labs across departments (Computer Science, Electronics/ECE, Robotics, Mechanical, Physics, etc.) share valuable instruments such as Raspberry Pis, sensor kits, oscilloscopes, and cameras. Without a centralized booking and tracking tool, double-bookings occur, returns go unrecorded, damaged gear silently re-enters circulation, and overdue items are discovered too late.

**LabLoan** provides a single, department-aware platform where:
- **Students** browse instruments across all departments, verify availability, and make **instant non-overlapping bookings**.
- **Lab Technicians** handle physical check-outs, process returns, log condition & damage reports (quarantining damaged equipment from new bookings), and act on overdue items.
- **Admins** manage departments, labs, equipment inventory, user roles, maintenance overrides, and campus-wide overdue and utilization metrics.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
1. **Multi-department & multi-lab inventory:** Track every instrument by department, lab room, category (e.g., Microcontroller, Sensor, Camera, Test Gear), asset tag, serial number, condition, and status (`available`, `maintenance`, `retired`).
2. **Instant booking with strict overlap prevention:** Students immediately lock a time window (`confirmed`). Server-side transactional validation rejects any booking that overlaps an existing active booking (`confirmed` or `checked_out`) for the same instrument, or when the instrument is in `maintenance` / `retired`.
3. **Returns & damage tracking:** Technicians check out confirmed bookings (`checked_out`) and process returns (`returned`) with condition notes (`good`, `minor_wear`, `damaged`, `lost`). Logging `damaged` or `lost` automatically creates a damage report and transitions the instrument to `maintenance` (blocking future bookings until an Admin/Technician clears it).
4. **Automatic overdue flagging:** Any `checked_out` booking whose `end_time` has passed is dynamically flagged as **overdue** (computed accurately from current timestamp on every read, plus highlighted with visual badges, overdue counters, and a dedicated overdue queue).
5. **Role-based workflows:** Distinct views and API authorization for `student`, `technician`, and `admin`, with easy demo account switching/login so all three roles can be tested immediately.
6. **Clean, responsive dashboard UI:** Modern dark/light-balanced academic dashboard built with React + Vite + Tailwind CSS, Lucide icons, clear status badges, and intuitive booking calendar/timeline checks.

### Non-Goals
- External university SSO / SAML / OAuth integration (local JWT/session auth with seeded demo users is sufficient).
- Email/SMS/push notification delivery servers (overdue and damage alerts are surfaced in-app via badges, queues, and filters).
- Payment/fine billing processing or barcode/QR hardware scanning integrations.
- Real-time WebSocket push (standard REST fetch + refetch on mutations is crisp and predictable).

### Anti-Goals
- Relying on frontend-only checks for overlap prevention (a race condition or direct API call must never create overlapping bookings).
- Allowing `maintenance` or `retired` instruments to be booked.
- Letting students mutate another student's booking, check out their own gear, or mark damaged gear back to `available`.
- Requiring Docker, Postgres, or external cloud services to run locally.

---

### Constraints
- **Required Stack (MERN):** MongoDB (via Mongoose) for data storage, Express.js for backend APIs, React.js (+ Vite + Tailwind) for frontend, Node.js (`v26.13.0`) as backend runtime.
- **Environment:** Windows, Node.js `v26.13.0`, npm `11.20.0`, git `2.53.0`.
- **Database connectivity:** Uses `process.env.MONGODB_URI` (defaults to `mongodb://127.0.0.1:27017/labloan`, supports MongoDB Atlas or local `mongod`). Tests use `mongodb-memory-server` so all automated tests run against real MongoDB behavior with zero external setup.
- **Required dev tool:** Code0 VS Code extension — tracked with 5 structured activities in `docs/code0-usage-log.md` for the developer to run and record in VS Code.
- **Single-command ergonomics:** Root `package.json` orchestrates installing, building, testing, and running both `server/` and `client/`.

---

## 4. Approaches Considered

| Approach | Summary | Tradeoffs | Decision |
|---|---|---|---|
| **Option A (Updated): MERN — React + Vite + Tailwind & Express + TypeScript + MongoDB (Mongoose)** | Decoupled SPA frontend + REST API backend with MongoDB/Mongoose schemas, indexes, and atomic booking conflict checks | Meets the required MERN stack; uses `MONGODB_URI` (local or Atlas) and `mongodb-memory-server` for zero-setup automated tests | **Selected** |
| **Option B: Next.js Full-Stack (App Router + Prisma + SQLite)** | Single project with SSR/API routes | Heavier compile/dev footprint on Windows and extra Prisma/App Router boilerplate for an internal dashboard | Rejected |
| **Option C: Client-only React SPA (`localStorage`)** | Browser-only state with no backend | Fails multi-role shared truth and cannot enforce transactional overlap prevention server-side | Rejected |

**Why Option A:** It cleanly enforces overlap blocking and RBAC server-side with real database transactions, runs locally with zero external services, and gives clear module boundaries for unit, API, and UI testing.

---

## 5. Architecture & Technical Design

### Project Structure
```text
software-development/
├── package.json              # Root scripts (dev, build, test, lint/typecheck)
├── docs/superpowers/specs/   # Design docs
├── docs/superpowers/plans/   # Implementation plans
├── server/
│   ├── package.json
│   ├── tsconfig.json
│   ├── src/
│   │   ├── db/
│   │   │   ├── schema.ts     # SQLite schema & indexes
│   │   │   ├── index.ts      # DatabaseSync connection & transaction helper
│   │   │   └── seed.ts       # Realistic multi-dept seed data
│   │   ├── middleware/
│   │   │   └── auth.ts       # Bearer token/header auth & role guard
│   │   ├── services/
│   │   │   ├── bookingService.ts   # Overlap check, instant book, checkout, return, cancel
│   │   │   ├── equipmentService.ts # Inventory CRUD, dept/lab filters, damage/maintenance
│   │   │   └── dashboardService.ts # Campus-wide stats & overdue summary
│   │   ├── routes/
│   │   │   ├── auth.ts
│   │   │   ├── departments.ts
│   │   │   ├── equipment.ts
│   │   │   ├── bookings.ts
│   │   │   ├── damageReports.ts
│   │   │   └── dashboard.ts
│   │   ├── app.ts            # Express app factory (testable without listening)
│   │   └── index.ts          # Server entrypoint (port 4000)
│   └── tests/
│       ├── booking.test.ts
│       ├── equipment.test.ts
│       ├── auth.test.ts
│       └── api.test.ts
└── client/
    ├── package.json
    ├── vite.config.ts        # Proxies /api -> http://localhost:4000
    ├── tsconfig.json
    ├── index.html
    ├── src/
    │   ├── api/client.ts     # Typed fetch wrapper with auth token
    │   ├── types/index.ts    # Shared domain interfaces
    │   ├── context/AuthContext.tsx
    │   ├── components/
    │   │   ├── Layout.tsx
    │   │   ├── StatusBadge.tsx
    │   │   ├── BookingModal.tsx
    │   │   ├── ReturnModal.tsx
    │   │   ├── EquipmentModal.tsx
    │   │   └── DamageReportModal.tsx
    │   ├── pages/
    │   │   ├── LoginPage.tsx
    │   │   ├── DashboardPage.tsx
    │   │   ├── EquipmentCatalogPage.tsx
    │   │   ├── EquipmentDetailPage.tsx
    │   │   ├── MyBookingsPage.tsx
    │   │   ├── TechnicianDeskPage.tsx
    │   │   ├── OverduePage.tsx
    │   │   ├── DamageReportsPage.tsx
    │   │   └── AdminConsolePage.tsx
    │   ├── App.tsx
    │   └── main.tsx
    └── tests/
        └── components.test.tsx
```

### Data Model (MongoDB / Mongoose)

1. **`Department`** (`departments` collection)
   - `_id` (ObjectId), `code` (unique string: `CS`, `ECE`, `ROB`, `PHY`), `name`, `building`, `timestamps`

2. **`Lab`** (`labs` collection)
   - `_id` (ObjectId), `departmentId` (ObjectId ref `Department`), `name`, `roomNumber`, `timestamps`

3. **`User`** (`users` collection)
   - `_id` (ObjectId), `name`, `email` (unique lowercase string), `passwordHash` (`crypto.scryptSync` + salt), `role` (`student` | `technician` | `admin`), `departmentId` (nullable ObjectId ref `Department`), `studentId` (nullable string), `timestamps`

4. **`Equipment`** (`equipment` collection)
   - `_id` (ObjectId), `labId` (ObjectId ref `Lab`), `departmentId` (ObjectId ref `Department` for fast indexed scoping/filtering), `assetTag` (unique string), `name`, `category` (`Microcontroller` | `Sensor` | `Camera` | `Optics` | `Robotics` | `Test Gear` | `Other`), `model`, `serialNumber`, `description`, `status` (`available` | `maintenance` | `retired`), `condition` (`excellent` | `good` | `minor_wear` | `damaged` | `lost`), `imageUrl` (nullable), `timestamps`

5. **`Booking`** (`bookings` collection)
   - `_id` (ObjectId), `equipmentId` (ObjectId ref `Equipment`), `userId` (ObjectId ref `User`), `purpose`, `startTime` (Date), `endTime` (Date), `status` (`confirmed` | `checked_out` | `returned` | `cancelled`), `checkedOutAt`, `checkedOutBy`, `returnedAt`, `returnedBy`, `returnCondition`, `returnNotes`, `timestamps`
   - Compound index on `{ equipmentId: 1, status: 1, startTime: 1, endTime: 1 }` for fast overlap queries.

6. **`DamageReport`** (`damage_reports` collection)
   - `_id` (ObjectId), `equipmentId` (ObjectId ref `Equipment`), `bookingId` (nullable ObjectId ref `Booking`), `reportedBy` (ObjectId ref `User`), `severity` (`minor` | `moderate` | `severe` | `lost`), `description`, `status` (`open` | `in_repair` | `resolved`), `resolutionNotes`, `resolvedBy`, `resolvedAt`, `timestamps`

### Booking Overlap & State Machine Rules

- **Valid statuses:** `confirmed`, `checked_out`, `returned`, `cancelled`.
- **Overlap predicate (strict half-open interval `[start_time, end_time)`):**
  An existing booking conflicts with a requested `[reqStart, reqEnd)` iff:
  - `equipment_id = reqEquipmentId`
  - `status IN ('confirmed', 'checked_out')`
  - `existing.start_time < reqEnd AND effectiveEnd > reqStart`
  - Where `effectiveEnd` is `max(existing.end_time, now)` for `checked_out` bookings (so an overdue unreturned item blocks new bookings overlapping right now), and `existing.end_time` otherwise.
  *(Back-to-back bookings where one ends at 14:00 and the next starts at 14:00 are allowed.)*
- **Atomicity:** Creating a booking runs inside `BEGIN IMMEDIATE` transaction in SQLite so concurrent requests cannot race past the overlap check.
- **Validation & Policy Defaults (builder calls):**
  - `start_time` and `end_time` must be valid ISO timestamps with `start_time < end_time`.
  - Cannot book in the past (5-minute grace window for UX).
  - Max single booking duration: **14 days**; max advance window: **60 days**; max active bookings (`confirmed` + `checked_out`) per student: **5**.
  - Equipment must have `status === 'available'`.
- **Overdue computation:** A booking is flagged `is_overdue: true` and includes `overdue_hours` whenever `status === 'checked_out'` AND `new Date(end_time) < new Date()`. Overdue is derived dynamically so it never goes stale.
- **Check-out:** Runs inside a transaction; rejects if `equipment.status !== 'available'` OR if any *other* booking for the same instrument is currently `checked_out`. Only authorized `technician` (matching department or campus-wide) or `admin` can transition `confirmed` → `checked_out`. Technicians may check out early if the item is free.
- **Quarantine & Existing Confirmed Bookings (builder call):** When an instrument enters `maintenance` or `retired`, existing `confirmed` bookings are **kept** (not silently deleted) and returned with `at_risk: true` so students and technicians see a warning banner; checkout is blocked while unavailable. The API response includes `affected_bookings_count`.
- **Return & Damage:** Only authorized `technician` or `admin` can transition `checked_out` → `returned`. If `return_condition` is `damaged` or `lost`:
  - Technician supplies `severity` (`minor` | `moderate` | `severe`, default `moderate`) for `damaged`; forced to `lost` for `lost`.
  - Inside the same transaction, create a `damage_reports` row (`status = 'open'`), update `equipment.condition`, and set `equipment.status = 'maintenance'` (for `damaged`) or `'retired'` (for `lost`).
- **Standalone Damage Reports (`POST /api/damage-reports`):** `moderate`/`severe` automatically set `equipment.status = 'maintenance'` and `condition = 'damaged'`; `lost` sets `status = 'retired'` and `condition = 'lost'`; `minor` logs the report and sets `condition = 'minor_wear'` while keeping `status = 'available'` unless `quarantine: true` is passed.
- **Resolving damage (`PATCH /api/damage-reports/:id`):** When setting `status = 'resolved'`, supports optional `restore_equipment: boolean` (defaults to `true` if no other `open`/`in_repair` `moderate`/`severe`/`lost` reports remain on the instrument) and `restored_condition` (default `'good'`).
- **Cancel:** Student who owns the booking (or authorized Technician/Admin) can transition `confirmed` → `cancelled`.
- **Technician Department Scoping (builder call):** Enforced consistently across all Tech endpoints via `canManageLab(user, labDepartmentId)`: `admin` can manage everything; `technician` with `department_id` can manage only their department's labs; `technician` with `department_id = null` is campus-wide. Tech read views default to their scope.
- **Privacy on `GET /api/equipment/:id` (builder call):** Students see anonymized busy slots (`start_time`, `end_time`, `status`, `is_mine`, `is_overdue`) with no other students' names/emails/IDs, and an `active_issue_summary` instead of full damage report records. Tech/Admin receive full details.

### Security & Auth (Builder Calls)
- Password hashing with Node's built-in `crypto.scryptSync` + per-user random salt.
- Signed HMAC-SHA256 stateless token (or opaque DB-backed token) verified on every protected API call via `Authorization: Bearer <token>`. Using a random secret from `process.env.JWT_SECRET` with a safe dev fallback (`labloan-dev-secret-change-in-prod`).
- Strict role middleware (`requireAuth`, `requireRole('technician', 'admin')`, `requireRole('admin')`).
- Parameterized SQL statements everywhere (zero string interpolation of user input).

### API Surface

| Method | Path | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/auth/login` | Public | Login with email/password |
| `POST` | `/api/auth/register` | Public | Self-register a `student` account |
| `GET` | `/api/auth/me` | Auth | Current user profile |
| `GET` | `/api/departments` | Auth | List departments with nested labs and counts |
| `POST` | `/api/departments` | Admin | Create department |
| `POST` | `/api/departments/:id/labs` | Admin | Create lab in department |
| `GET` | `/api/equipment` | Auth | List/filter instruments (`departmentId`, `labId`, `category`, `status`, `q`) |
| `GET` | `/api/equipment/:id` | Auth | Instrument detail + upcoming bookings + open damage reports |
| `POST` | `/api/equipment` | Admin / Tech | Add new instrument |
| `PATCH` | `/api/equipment/:id` | Admin / Tech | Update instrument metadata/status/condition |
| `GET` | `/api/bookings` | Auth | List bookings (students see their own; tech/admin see all or filtered by `status`, `overdue`, `departmentId`) |
| `POST` | `/api/bookings` | Auth | Instant booking (transactional overlap guard) |
| `POST` | `/api/bookings/:id/checkout` | Tech / Admin | `confirmed` → `checked_out` |
| `POST` | `/api/bookings/:id/return` | Tech / Admin | `checked_out` → `returned` (+ optional damage report) |
| `POST` | `/api/bookings/:id/cancel` | Owner / Tech / Admin | `confirmed` → `cancelled` |
| `GET` | `/api/damage-reports` | Tech / Admin | List damage reports with filters |
| `POST` | `/api/damage-reports` | Tech / Admin | Log standalone damage report |
| `PATCH` | `/api/damage-reports/:id` | Tech / Admin | Update status (`in_repair`, `resolved`) and restore equipment |
| `GET` | `/api/dashboard/summary` | Auth | Role-appropriate stats, overdue counts, department breakdown |
| `GET` | `/api/users` | Admin | List users and roles |
| `PATCH` | `/api/users/:id/role` | Admin | Update user role / department assignment |

### Seed Data
Seeded automatically on startup if the database is empty (idempotent):
- **4 Departments & 5 Labs:**
  - Computer Science (`CS`) — IoT & Prototyping Lab (`A-101`)
  - Electronics & Comm (`ECE`) — Embedded Systems Lab (`B-204`), Signal Lab (`B-208`)
  - Robotics (`ROB`) — Mechatronics Lab (`C-110`)
  - Physics & Media (`PHY`) — Optics & Imaging Lab (`D-302`)
- **16+ realistic instruments** across Raspberry Pi 5 kits, Arduino Mega, LiDAR & ultrasonic sensors, thermal & DSLR cameras, oscilloscopes, robotic arm kit, etc. (including 1 in `maintenance` with an open damage report).
- **Seeded Users** (all password `password123`, displayed as quick-login buttons on the Login screen for easy demoing):
  - Admin: `admin@labloan.edu`
  - Technician (ECE only): `tech.ece@labloan.edu`
  - Technician (Campus-wide): `tech.all@labloan.edu` (`department_id = null`)
  - Student: `alice@labloan.edu`
  - Student: `bob@labloan.edu`
- **Sample Bookings:** upcoming `confirmed` bookings, active `checked_out` booking, completed `returned` booking, and **2 overdue `checked_out` bookings** so the overdue flags light up immediately.

---

## 6. What's Left to the Builder

- Exact Tailwind visual palette, spacing, and typography polish (aim for crisp slate/indigo academic lab dashboard aesthetic with high-contrast status pills: emerald `available`/`returned`, indigo `confirmed`, amber `checked_out`/`minor_wear`, rose `overdue`/`damaged`/`maintenance`).
- Exact booking duration defaults (e.g., default new booking form to start at the next full hour for a 2-hour slot) and quick conflict timeline visualization on the equipment detail page.
- Whether to use `concurrently` or a small Node launcher script for root `npm run dev`.

---

## 7. Skills Plan (8–10 Newly Acquired Skills)

1. `using-superpowers` — skill selection & discipline (active)
2. `brainstorming` — requirements discovery, approach selection, design doc (active)
3. `writing-plans` — detailed step-by-step implementation plan after spec approval
4. `test-driven-development` — red/green/refactor tests for overlap logic, booking state machine, overdue calculation, and API auth
5. `subagent-driven-development` / `executing-plans` — structured task-by-task implementation
6. `dispatching-parallel-agents` — parallel independent work (e.g., backend tests/routes & UI components or code review + security check)
7. `gsd-code-review` / `requesting-code-review` — systematic code quality & bug review
8. `gsd-ui-review` — visual/UX quality audit of the frontend
9. `verification-before-completion` — running full test suites, typecheck, build, and live smoke checks before claiming completion
10. `finishing-a-development-branch` — clean git summary, integration verification, and wrap-up
