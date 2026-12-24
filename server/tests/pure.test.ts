import { describe, expect, it } from 'vitest';
import { canManageLab, hashPassword, signToken, verifyPassword, verifyToken } from '../src/lib/auth.js';
import { computeOverdue } from '../src/services/bookingService.js';

describe('pure domain helpers', () => {
  it('hashes and verifies passwords with per-user salt', () => {
    const h1 = hashPassword('password123');
    const h2 = hashPassword('password123');
    expect(h1).not.toBe(h2);
    expect(verifyPassword('password123', h1)).toBe(true);
    expect(verifyPassword('wrong', h1)).toBe(false);
  });

  it('signs and verifies bearer tokens and rejects tampering', () => {
    const user = {
      id: '507f1f77bcf86cd799439011',
      name: 'Alice',
      email: 'alice@labloan.edu',
      role: 'student' as const,
      department_id: null,
      student_id: 'STU-2026-041',
    };
    const token = signToken(user);
    expect(verifyToken(token)).toEqual(user);
    expect(verifyToken(`${token}x`)).toBeNull();
    expect(verifyToken('garbage')).toBeNull();
  });

  it('enforces canManageLab across roles and department scopes', () => {
    const admin = { id: '1', name: 'A', email: 'a@e', role: 'admin' as const, department_id: null, student_id: null };
    const campusTech = { id: '2', name: 'T', email: 't@e', role: 'technician' as const, department_id: null, student_id: null };
    const eceTech = { id: '3', name: 'E', email: 'e@e', role: 'technician' as const, department_id: 'ece', student_id: null };
    const student = { id: '4', name: 'S', email: 's@e', role: 'student' as const, department_id: 'ece', student_id: 'S1' };

    expect(canManageLab(admin, 'cs')).toBe(true);
    expect(canManageLab(campusTech, 'cs')).toBe(true);
    expect(canManageLab(eceTech, 'ece')).toBe(true);
    expect(canManageLab(eceTech, 'cs')).toBe(false);
    expect(canManageLab(student, 'ece')).toBe(false);
  });

  it('computes overdue flags and hours dynamically', () => {
    const now = new Date('2026-12-24T12:00:00Z');
    expect(computeOverdue('checked_out', new Date('2026-12-24T08:00:00Z'), now)).toEqual({
      is_overdue: true,
      overdue_hours: 4,
    });
    expect(computeOverdue('checked_out', new Date('2026-12-24T14:00:00Z'), now)).toEqual({
      is_overdue: false,
      overdue_hours: 0,
    });
    expect(computeOverdue('confirmed', new Date('2026-12-24T08:00:00Z'), now)).toEqual({
      is_overdue: false,
      overdue_hours: 0,
    });
  });
});
