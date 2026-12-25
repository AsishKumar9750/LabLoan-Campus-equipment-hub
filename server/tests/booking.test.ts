import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { connectMongo, disconnectMongo } from '../src/db/index.js';
import { Booking, Department, Equipment, Lab, User } from '../src/db/models.js';
import { hashPassword, type AuthUser } from '../src/lib/auth.js';
import {
  approveBooking,
  cancelBooking,
  checkoutBooking,
  createBooking,
  denyBooking,
  listBookings,
  returnBooking,
} from '../src/services/bookingService.js';

let mongod: MongoMemoryServer;
let admin: AuthUser;
let techEce: AuthUser;
let techAll: AuthUser;
let alice: AuthUser;
let bob: AuthUser;
let csEqId: string;
let eceEqId: string;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await connectMongo(mongod.getUri());
});

afterAll(async () => {
  await disconnectMongo();
  if (mongod) await mongod.stop();
});

beforeEach(async () => {
  await mongoose.connection.dropDatabase();
  const [cs, ece] = await Department.insertMany([
    { code: 'CS', name: 'Computer Science', building: 'Turing' },
    { code: 'ECE', name: 'Electronics', building: 'Faraday' },
  ]);
  const [csLab, eceLab] = await Lab.insertMany([
    { departmentId: cs._id, name: 'IoT Lab', roomNumber: 'A-101' },
    { departmentId: ece._id, name: 'Embedded Lab', roomNumber: 'B-204' },
  ]);
  const pw = hashPassword('password123');
  const [uAdmin, uTechEce, uTechAll, uAlice, uBob] = await User.insertMany([
    { name: 'Admin', email: 'admin@e.edu', passwordHash: pw, role: 'admin', departmentId: null },
    { name: 'Tech ECE', email: 'techece@e.edu', passwordHash: pw, role: 'technician', departmentId: ece._id },
    { name: 'Tech All', email: 'techall@e.edu', passwordHash: pw, role: 'technician', departmentId: null },
    { name: 'Alice', email: 'alice@e.edu', passwordHash: pw, role: 'student', departmentId: cs._id, studentId: 'S1' },
    { name: 'Bob', email: 'bob@e.edu', passwordHash: pw, role: 'student', departmentId: ece._id, studentId: 'S2' },
  ]);

  const [csEq, eceEq] = await Equipment.insertMany([
    { labId: csLab._id, departmentId: cs._id, assetTag: 'CS-RPI-1', name: 'RPi 5', category: 'Microcontroller', model: 'RPi5', serialNumber: 'SN1', description: 'Kit', status: 'available', condition: 'excellent' },
    { labId: eceLab._id, departmentId: ece._id, assetTag: 'ECE-OSC-1', name: 'Scope', category: 'Test Gear', model: 'DS1104', serialNumber: 'SN2', description: 'Scope', status: 'available', condition: 'good' },
  ]);

  admin = { id: String(uAdmin._id), name: 'Admin', email: 'admin@e.edu', role: 'admin', department_id: null, student_id: null };
  techEce = { id: String(uTechEce._id), name: 'Tech ECE', email: 'techece@e.edu', role: 'technician', department_id: String(ece._id), student_id: null };
  techAll = { id: String(uTechAll._id), name: 'Tech All', email: 'techall@e.edu', role: 'technician', department_id: null, student_id: null };
  alice = { id: String(uAlice._id), name: 'Alice', email: 'alice@e.edu', role: 'student', department_id: String(cs._id), student_id: 'S1' };
  bob = { id: String(uBob._id), name: 'Bob', email: 'bob@e.edu', role: 'student', department_id: String(ece._id), student_id: 'S2' };
  csEqId = String(csEq._id);
  eceEqId = String(eceEq._id);
});

const hr = 60 * 60 * 1000;
const iso = (offsetMs: number) => new Date(Date.now() + offsetMs).toISOString();

describe('bookingService', () => {
  it('creates pending bookings for non-overlapping and back-to-back slots', async () => {
    const start1 = iso(2 * hr);
    const end1 = iso(4 * hr);
    const end2 = iso(6 * hr);

    const b1 = await createBooking(alice, { equipment_id: csEqId, purpose: 'Lab 1', start_time: start1, end_time: end1 });
    expect(b1.status).toBe('pending');

    // Back-to-back starting exactly at end1 should succeed
    const b2 = await createBooking(bob, { equipment_id: csEqId, purpose: 'Lab 2', start_time: end1, end_time: end2 });
    expect(b2.status).toBe('pending');
  });

  it('requires admin approval before checkout and supports denial freeing the slot', async () => {
    const start = iso(2 * hr);
    const end = iso(4 * hr);

    const b1 = await createBooking(alice, { equipment_id: csEqId, purpose: 'Thesis test', start_time: start, end_time: end });
    expect(b1.status).toBe('pending');

    // Checkout blocked on pending booking
    await expect(checkoutBooking(techAll, b1.id)).rejects.toMatchObject({ status: 409 });

    // Non-admins blocked from approve/deny
    await expect(approveBooking(techAll, b1.id)).rejects.toMatchObject({ status: 403 });
    await expect(denyBooking(techAll, b1.id, { reason: 'No' })).rejects.toMatchObject({ status: 403 });
    await expect(approveBooking(alice, b1.id)).rejects.toMatchObject({ status: 403 });
    await expect(denyBooking(bob, b1.id, { reason: 'No' })).rejects.toMatchObject({ status: 403 });

    // Admin denies -> frees time slot and records reason
    const denied = await denyBooking(admin, b1.id, { reason: 'Reserved for exam prep' });
    expect(denied.status).toBe('rejected');
    expect(denied.rejection_reason).toBe('Reserved for exam prep');
    expect(denied.rejected_by).toBe(admin.id);
    expect(denied.rejected_by_name).toBe('Admin');

    // Slot is now free for Bob
    const b2 = await createBooking(bob, { equipment_id: csEqId, purpose: 'Retry slot', start_time: start, end_time: end });
    expect(b2.status).toBe('pending');

    // Admin approves -> unlocks checkout
    const approved = await approveBooking(admin, b2.id, { notes: 'Cleared for pickup' });
    expect(approved.status).toBe('confirmed');
    expect(approved.approved_by).toBe(admin.id);
    expect(approved.approved_by_name).toBe('Admin');
    expect(approved.approval_notes).toBe('Cleared for pickup');

    const checkedOut = await checkoutBooking(techAll, b2.id);
    expect(checkedOut.status).toBe('checked_out');
  });

  it('blocks overlapping booking with 409 and handles concurrent requests atomically', async () => {
    const s1 = iso(2 * hr);
    const e1 = iso(5 * hr);
    await createBooking(alice, { equipment_id: csEqId, purpose: 'Hold', start_time: s1, end_time: e1 });

    await expect(
      createBooking(bob, { equipment_id: csEqId, purpose: 'Overlap', start_time: iso(3 * hr), end_time: iso(6 * hr) }),
    ).rejects.toMatchObject({ status: 409 });

    // Race test on ECE item
    const results = await Promise.allSettled([
      createBooking(alice, { equipment_id: eceEqId, purpose: 'Race A', start_time: iso(10 * hr), end_time: iso(12 * hr) }),
      createBooking(bob, { equipment_id: eceEqId, purpose: 'Race B', start_time: iso(10 * hr), end_time: iso(12 * hr) }),
    ]);
    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
  });

  it('enforces booking policy limits (past, duration, advance, max 5 active)', async () => {
    await expect(
      createBooking(alice, { equipment_id: csEqId, purpose: 'Past', start_time: iso(-1 * hr), end_time: iso(1 * hr) }),
    ).rejects.toMatchObject({ status: 400 });

    await expect(
      createBooking(alice, { equipment_id: csEqId, purpose: 'Too long', start_time: iso(1 * hr), end_time: iso(15 * 24 * hr) }),
    ).rejects.toMatchObject({ status: 400 });

    await expect(
      createBooking(alice, { equipment_id: csEqId, purpose: 'Too far', start_time: iso(65 * 24 * hr), end_time: iso(66 * 24 * hr) }),
    ).rejects.toMatchObject({ status: 400 });

    for (let i = 0; i < 5; i++) {
      await createBooking(alice, {
        equipment_id: csEqId,
        purpose: `Slot ${i}`,
        start_time: iso((i * 3 + 1) * hr),
        end_time: iso((i * 3 + 2) * hr),
      });
    }
    await expect(
      createBooking(alice, { equipment_id: eceEqId, purpose: 'Slot 6', start_time: iso(1 * hr), end_time: iso(2 * hr) }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it('flags overdue checked_out bookings and blocks immediate overlap and second checkout', async () => {
    await Booking.create({
      equipmentId: eceEqId,
      userId: bob.id,
      purpose: 'Overdue loan',
      startTime: new Date(Date.now() - 10 * hr),
      endTime: new Date(Date.now() - 4 * hr),
      status: 'checked_out',
      checkedOutAt: new Date(Date.now() - 10 * hr),
      checkedOutBy: techEce.id,
    });

    const list = await listBookings(techEce, { overdue: true });
    expect(list).toHaveLength(1);
    expect(list[0].is_overdue).toBe(true);
    expect(list[0].overdue_hours).toBeGreaterThanOrEqual(3.5);

    // Booking right now overlaps effectiveEnd = max(endTime, now) -> blocked
    await expect(
      createBooking(alice, { equipment_id: eceEqId, purpose: 'Immediate', start_time: iso(-1000), end_time: iso(2 * hr) }),
    ).rejects.toMatchObject({ status: 409 });

    // Future booking exists -> checkout must reject while still checked_out (even after admin approval)
    const future = await createBooking(alice, { equipment_id: eceEqId, purpose: 'Later', start_time: iso(2 * hr), end_time: iso(4 * hr) });
    await approveBooking(admin, future.id);
    await expect(checkoutBooking(techEce, future.id)).rejects.toMatchObject({ status: 409 });
  });

  it('handles damaged return quarantine (keeping confirmed bookings at_risk) and lost return retirement', async () => {
    const b1 = await createBooking(alice, { equipment_id: csEqId, purpose: 'Now', start_time: iso(1 * hr), end_time: iso(3 * hr) });
    const b2 = await createBooking(bob, { equipment_id: csEqId, purpose: 'Next', start_time: iso(5 * hr), end_time: iso(7 * hr) });

    await approveBooking(admin, b1.id);
    await approveBooking(admin, b2.id);
    await checkoutBooking(techAll, b1.id);
    const { booking, damage_report } = await returnBooking(techAll, b1.id, {
      return_condition: 'damaged',
      severity: 'severe',
      return_notes: 'Cracked HDMI port',
    });

    expect(booking.status).toBe('returned');
    expect(damage_report?.severity).toBe('severe');

    const eq = await Equipment.findById(csEqId);
    expect(eq?.status).toBe('maintenance');
    expect(eq?.condition).toBe('damaged');

    // b2 stays confirmed and is flagged at_risk
    const bobBookings = await listBookings(bob);
    const updatedB2 = bobBookings.find((x) => x.id === b2.id);
    expect(updatedB2?.status).toBe('confirmed');
    expect(updatedB2?.at_risk).toBe(true);

    // Lost return -> retired
    const b3 = await createBooking(bob, { equipment_id: eceEqId, purpose: 'Field test', start_time: iso(1 * hr), end_time: iso(3 * hr) });
    await approveBooking(admin, b3.id);
    await checkoutBooking(techEce, b3.id);
    const lostRes = await returnBooking(techEce, b3.id, { return_condition: 'lost', return_notes: 'Left on bus' });
    expect(lostRes.damage_report?.severity).toBe('lost');
    const eqLost = await Equipment.findById(eceEqId);
    expect(eqLost?.status).toBe('retired');
    expect(eqLost?.condition).toBe('lost');
  });

  it('enforces cross-department technician scoping and cancel ownership', async () => {
    const csBooking = await createBooking(alice, { equipment_id: csEqId, purpose: 'CS Lab', start_time: iso(1 * hr), end_time: iso(3 * hr) });

    // ECE tech cannot checkout, cancel, or manage CS item
    await expect(checkoutBooking(techEce, csBooking.id)).rejects.toMatchObject({ status: 403 });
    await expect(cancelBooking(techEce, csBooking.id)).rejects.toMatchObject({ status: 403 });
    // Another student cannot cancel
    await expect(cancelBooking(bob, csBooking.id)).rejects.toMatchObject({ status: 403 });
    // Owner can cancel
    const cancelled = await cancelBooking(alice, csBooking.id);
    expect(cancelled.status).toBe('cancelled');
  });
});
