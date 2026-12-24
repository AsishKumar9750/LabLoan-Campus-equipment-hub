# Code0 VS Code Extension — Usage Log (LabLoan)

> **Note:** Code0 is a VS Code extension (not part of the MERN runtime stack). Because this project was scaffolded with AI assistance outside the VS Code UI, please run these 3–5 activities inside VS Code with the **Code0** extension enabled and fill in the **Result / Screenshot / Notes** for each one you complete. Do not leave unperformed steps marked as done.

| # | Activity | Target File(s) | Suggested Code0 Action / Prompt | Status | Notes / Outcome / Screenshot |
|---|---|---|---|---|---|
| 1 | **Schema & index review** | `server/src/db/models.ts` | Ask Code0 to review the Mongoose schemas (`Booking`, `Equipment`, `DamageReport`) for missing indexes or validation edge cases on overlapping time windows. | ☐ Pending | _Add outcome here_ |
| 2 | **Booking overlap & race-condition audit** | `server/src/services/bookingService.ts` | Select `createBooking` and ask Code0 to explain the half-open interval overlap check and verify back-to-back vs. overdue bookings. | ☐ Pending | _Add outcome here_ |
| 3 | **RBAC & privacy check on equipment detail** | `server/src/services/equipmentService.ts`, `server/src/routes/equipment.ts` | Ask Code0 to audit `getEquipmentDetail` and confirm students cannot access other students' PII or raw damage reports. | ☐ Pending | _Add outcome here_ |
| 4 | **Refactor / improve booking conflict UX** | `client/src/components/BookingModal.tsx` | Use Code0 to suggest inline UX improvements for displaying `409 Conflict` overlap messages and default slot times. | ☐ Pending | _Add outcome here_ |
| 5 | **Generate or expand edge-case tests** | `server/tests/booking.test.ts` or `client/tests/components.test.tsx` | Ask Code0 to propose additional edge-case tests (e.g., daylight-saving/UTC boundary, expired token, or empty search filter) and run `npm test`. | ☐ Pending | _Add outcome here_ |

## Quick Summary (Fill in after completing 3–5 activities)
- **VS Code Extension:** Code0
- **Activities completed:** _e.g. 4 / 5_
- **Key improvements accepted:** _Summarize briefly_
