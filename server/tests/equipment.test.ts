import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { connectMongo, disconnectMongo } from '../src/db/index.js';
import { Department, Equipment, Lab, User } from '../src/db/models.js';
import { hashPassword, type AuthUser } from '../src/lib/auth.js';
import { createBooking } from '../src/services/bookingService.js';
import {
  createEquipment,
  getEquipmentDetail,
  listEquipment,
  updateEquipment,
} from '../src/services/equipmentService.js';
import { createDamageReport, updateDamageReport } from '../src/services/damageReportService.js';

let mongod: MongoMemoryServer;
let admin: AuthUser;
let techEce: AuthUser;
let alice: AuthUser;
let bob: AuthUser;
let csDeptId: string;
let csLabId: string;
let eceLabId: string;
let csEqId: string;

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
  const [uAdmin, uTechEce, uAlice, uBob] = await User.insertMany([
    { name: 'Admin', email: 'admin@e.edu', passwordHash: pw, role: 'admin', departmentId: null },
    { name: 'Tech ECE', email: 'techece@e.edu', passwordHash: pw, role: 'technician', departmentId: ece._id },
    { name: 'Alice', email: 'alice@e.edu', passwordHash: pw, role: 'student', departmentId: cs._id, studentId: 'S1' },
    { name: 'Bob', email: 'bob@e.edu', passwordHash: pw, role: 'student', departmentId: ece._id, studentId: 'S2' },
  ]);
  const eq = await Equipment.create({
    labId: csLab._id,
    departmentId: cs._id,
    assetTag: 'CS-RPI-1',
    name: 'Raspberry Pi 5',
    category: 'Microcontroller',
    model: 'RPi 5',
    serialNumber: 'SN1',
    description: 'SBC kit',
    status: 'available',
    condition: 'excellent',
  });

  admin = { id: String(uAdmin._id), name: 'Admin', email: 'admin@e.edu', role: 'admin', department_id: null, student_id: null };
  techEce = { id: String(uTechEce._id), name: 'Tech ECE', email: 'techece@e.edu', role: 'technician', department_id: String(ece._id), student_id: null };
  alice = { id: String(uAlice._id), name: 'Alice', email: 'alice@e.edu', role: 'student', department_id: String(cs._id), student_id: 'S1' };
  bob = { id: String(uBob._id), name: 'Bob', email: 'bob@e.edu', role: 'student', department_id: String(ece._id), student_id: 'S2' };
  csDeptId = String(cs._id);
  csLabId = String(csLab._id);
  eceLabId = String(eceLab._id);
  csEqId = String(eq._id);
});

const hr = 60 * 60 * 1000;

describe('equipment & damageReport services', () => {
  it('filters equipment and protects student privacy on getEquipmentDetail', async () => {
    await createBooking(bob, {
      equipment_id: csEqId,
      purpose: 'Secret thesis project',
      start_time: new Date(Date.now() + 2 * hr).toISOString(),
      end_time: new Date(Date.now() + 4 * hr).toISOString(),
    });
    await createDamageReport(admin, {
      equipment_id: csEqId,
      severity: 'minor',
      description: 'Tiny scratch on case',
    });

    const found = await listEquipment({ departmentId: csDeptId, q: 'Raspberry' });
    expect(found).toHaveLength(1);

    const asAlice = await getEquipmentDetail(alice, csEqId);
    expect(asAlice.upcoming_bookings).toHaveLength(1);
    expect(asAlice.upcoming_bookings[0].is_mine).toBe(false);
    expect(asAlice.upcoming_bookings[0].user_name).toBeUndefined();
    expect(asAlice.upcoming_bookings[0].purpose).toBeUndefined();
    expect(asAlice.open_damage_reports).toBeUndefined();

    const asAdmin = await getEquipmentDetail(admin, csEqId);
    expect(asAdmin.upcoming_bookings[0].user_name).toBe('Bob');
    expect(asAdmin.open_damage_reports).toHaveLength(1);
  });

  it('returns affected_bookings_count when quarantining equipment', async () => {
    await createBooking(alice, {
      equipment_id: csEqId,
      purpose: 'Class demo',
      start_time: new Date(Date.now() + 2 * hr).toISOString(),
      end_time: new Date(Date.now() + 4 * hr).toISOString(),
    });

    const res = await updateEquipment(admin, csEqId, { status: 'maintenance' });
    expect(res.equipment.status).toBe('maintenance');
    expect(res.affected_bookings_count).toBe(1);
  });

  it('applies severity quarantine and restore-on-resolve rules', async () => {
    const minor = await createDamageReport(admin, {
      equipment_id: csEqId,
      severity: 'minor',
      description: 'Light scuff',
    });
    expect((await Equipment.findById(csEqId))?.status).toBe('available');

    const r1 = await createDamageReport(admin, {
      equipment_id: csEqId,
      severity: 'moderate',
      description: 'Faulty power rail',
    });
    const r2 = await createDamageReport(admin, {
      equipment_id: csEqId,
      severity: 'severe',
      description: 'Broken GPIO pin',
    });
    expect((await Equipment.findById(csEqId))?.status).toBe('maintenance');

    // Resolving r1 while r2 is still open should NOT restore to available
    await updateDamageReport(admin, r1.id, { status: 'resolved', restore_equipment: true });
    expect((await Equipment.findById(csEqId))?.status).toBe('maintenance');

    // Resolving r2 restores to available (minor report does not block)
    await updateDamageReport(admin, r2.id, { status: 'resolved', restore_equipment: true });
    expect((await Equipment.findById(csEqId))?.status).toBe('available');
    expect(minor.id).toBeTruthy();
  });

  it('rejects cross-department technician mutations with 403', async () => {
    await expect(
      createEquipment(techEce, {
        lab_id: csLabId,
        asset_tag: 'CS-X-1',
        name: 'Forbidden',
        category: 'Other',
        model: 'M1',
        serial_number: 'S1',
        description: 'D',
      }),
    ).rejects.toMatchObject({ status: 403 });

    await expect(updateEquipment(techEce, csEqId, { status: 'maintenance' })).rejects.toMatchObject({ status: 403 });

    // Allowed in own department
    const ok = await createEquipment(techEce, {
      lab_id: eceLabId,
      asset_tag: 'ECE-OK-1',
      name: 'Allowed Sensor',
      category: 'Sensor',
      model: 'M2',
      serial_number: 'S2',
      description: 'D',
    });
    expect(ok.asset_tag).toBe('ECE-OK-1');
  });
});
