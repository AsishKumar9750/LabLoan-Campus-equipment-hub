import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { connectMongo, disconnectMongo } from '../src/db/index.js';
import { Department, Equipment, Lab, Booking, DamageReport, User } from '../src/db/models.js';
import { seedDatabase } from '../src/db/seed.js';
import { canManageLab, hashPassword, signToken, verifyPassword, verifyToken } from '../src/lib/auth.js';

let mongod: MongoMemoryServer;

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
});

describe('auth helpers', () => {
  it('hashes and verifies passwords with per-user salt', () => {
    const h1 = hashPassword('password123');
    const h2 = hashPassword('password123');
    expect(h1).not.toBe(h2);
    expect(verifyPassword('password123', h1)).toBe(true);
    expect(verifyPassword('wrongpass', h1)).toBe(false);
  });

  it('signs and verifies bearer tokens and rejects tampering', () => {
    const user = {
      id: '507f1f77bcf86cd799439011',
      name: 'Alice Student',
      email: 'alice@labloan.edu',
      role: 'student' as const,
      department_id: null,
      student_id: 'STU-2026-041',
    };
    const token = signToken(user);
    const decoded = verifyToken(token);
    expect(decoded).toEqual(user);
    expect(verifyToken(token + 'tampered')).toBeNull();
    expect(verifyToken('invalid')).toBeNull();
  });

  it('enforces canManageLab across roles and departments', () => {
    const admin = { id: '1', name: 'A', email: 'a@e', role: 'admin' as const, department_id: null, student_id: null };
    const campusTech = { id: '2', name: 'T', email: 't@e', role: 'technician' as const, department_id: null, student_id: null };
    const eceTech = { id: '3', name: 'E', email: 'e@e', role: 'technician' as const, department_id: 'dept-ece', student_id: null };
    const student = { id: '4', name: 'S', email: 's@e', role: 'student' as const, department_id: 'dept-ece', student_id: 'STU-1' };

    expect(canManageLab(admin, 'dept-cs')).toBe(true);
    expect(canManageLab(campusTech, 'dept-cs')).toBe(true);
    expect(canManageLab(eceTech, 'dept-ece')).toBe(true);
    expect(canManageLab(eceTech, 'dept-cs')).toBe(false);
    expect(canManageLab(student, 'dept-ece')).toBe(false);
  });
});

describe('seedDatabase', () => {
  it('seeds multi-department inventory, users, damage reports, and overdue bookings idempotently', async () => {
    await seedDatabase();
    await seedDatabase(); // idempotent

    expect(await Department.countDocuments()).toBe(4);
    expect(await Lab.countDocuments()).toBe(5);
    expect(await User.countDocuments()).toBe(5);
    expect(await Equipment.countDocuments()).toBeGreaterThanOrEqual(16);
    expect(await DamageReport.countDocuments({ status: 'open' })).toBeGreaterThanOrEqual(1);

    const overdueCount = await Booking.countDocuments({
      status: 'checked_out',
      endTime: { $lt: new Date() },
    });
    expect(overdueCount).toBeGreaterThanOrEqual(2);
  });
});
