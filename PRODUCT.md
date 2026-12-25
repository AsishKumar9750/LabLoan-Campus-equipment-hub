# Product — LabLoan

**LabLoan** is a multi-department college lab equipment booking and tracking system. It coordinates hardware loans across university departments (CS, ECE, Robotics, Physics & Media), replacing ad-hoc spreadsheets and paper sign-out sheets at the lab stockroom counter.

## Users & Roles

- **Students:** Browse the cross-department equipment catalog, inspect availability and reserved slots, submit booking requests (max 14 days duration, 60 days ahead, up to 5 active), and track approval/checkout status.
- **Lab Technicians:** Operate the issue/return counter (either scoped to their department or campus-wide), check out approved loans, process returns with condition grading, reissue/extend overdue loans, and log/resolve damage reports.
- **Admins:** Approve or deny pending booking requests, oversee campus-wide inventory, manage departments/labs/equipment, and resolve overdue or damaged gear exceptions.

## Core Workflows

1. **Auth Portal:** Separate Student/Lab Tech and Admin sign-in portals with one-click demo accounts and student registration.
2. **Dashboard:** Live status overview across equipment availability, pending approvals, active/checked-out loans, overdue items, damage reports, and department breakdown.
3. **Equipment Catalog & Detail:** Search and filter by department, lab, category, and status; view specs, condition, reserved windows, and (for staff) open damage reports; request bookings inline via modal.
4. **My Bookings:** Track pending, approved, checked-out, overdue, denied, and returned requests with lifecycle progress.
5. **Technician Desk:** Split queue of approved pickups ready to issue, requests awaiting admin approval, and currently checked-out items ready for return or reissue.
6. **Overdue Items:** High-visibility queue with overdue duration, conflict-checked reissue/extend modal, and return processing modal.
7. **Damage Reports:** Log, filter (`all`, `open`, `in_repair`, `resolved`), repair, and resolve instrument issues.
8. **Admin Console:** Approval queue with filter chips, inventory CRUD, department/lab directory, and campus oversight.

## Usage Scene

Used daily in **bright, fluorescent-lit engineering labs, stockroom counters, and student laptops/phones**. Speed, scannability, asset-tag legibility, clear state badges (available, pending, approved, checked out, overdue, maintenance), and trustworthy operational hierarchy matter far more than marketing flair.

## Constraints

- Keep all existing functionality, API calls, RBAC rules, demo credentials, and tab/button labels intact.
- Preserve accessibility and responsive behavior across desktop and mobile viewports.
- All `client` Vitest component tests, TypeScript checks, and Vite production builds must pass.
