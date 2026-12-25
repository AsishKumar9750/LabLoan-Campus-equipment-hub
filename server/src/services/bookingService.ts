import mongoose from 'mongoose';
import { Booking, DamageReport, Department, Equipment, Lab, User } from '../db/models.js';
import { canManageLab, type AuthUser } from '../lib/auth.js';
import { AppError } from '../lib/errors.js';

const MAX_DURATION_MS = 14 * 24 * 60 * 60 * 1000;
const MAX_ADVANCE_MS = 60 * 24 * 60 * 60 * 1000;
const PAST_GRACE_MS = 5 * 60 * 1000;
const MAX_ACTIVE_PER_STUDENT = 5;

// Per-equipment async mutex to serialize overlap checks atomically on standalone MongoDB too.
const equipmentLocks = new Map<string, Promise<void>>();

export async function withEquipmentLock<T>(equipmentId: string, fn: () => Promise<T>): Promise<T> {
  const previous = equipmentLocks.get(equipmentId) ?? Promise.resolve();
  let release!: () => void;
  const next = new Promise<void>((resolve) => {
    release = resolve;
  });
  const chain = previous.then(() => next);
  equipmentLocks.set(equipmentId, chain);

  await previous;
  try {
    return await fn();
  } finally {
    release();
    if (equipmentLocks.get(equipmentId) === chain) {
      equipmentLocks.delete(equipmentId);
    }
  }
}

export interface BookingDTO {
  id: string;
  equipment_id: string;
  equipment_name?: string;
  asset_tag?: string;
  category?: string;
  equipment_status?: string;
  lab_id?: string;
  lab_name?: string;
  lab_room?: string;
  department_id?: string;
  department_code?: string;
  department_name?: string;
  user_id: string;
  user_name?: string;
  user_email?: string;
  student_id?: string | null;
  purpose: string;
  start_time: string;
  end_time: string;
  status: string;
  is_overdue: boolean;
  overdue_hours: number;
  at_risk: boolean;
  approved_at: string | null;
  approved_by: string | null;
  approved_by_name: string | null;
  approval_notes: string | null;
  rejected_at: string | null;
  rejected_by: string | null;
  rejected_by_name: string | null;
  rejection_reason: string | null;
  checked_out_at: string | null;
  checked_out_by: string | null;
  returned_at: string | null;
  returned_by: string | null;
  return_condition: string | null;
  return_notes: string | null;
  reissued_count: number;
  last_reissued_at: string | null;
  reissue_notes: string | null;
  created_at: string;
}

export function computeOverdue(status: string, endTime: Date, now: Date = new Date()) {
  const isOverdue = status === 'checked_out' && endTime.getTime() < now.getTime();
  const overdueHours = isOverdue
    ? Math.max(0.1, Number(((now.getTime() - endTime.getTime()) / (60 * 60 * 1000)).toFixed(1)))
    : 0;
  return { is_overdue: isOverdue, overdue_hours: overdueHours };
}

function assertValidObjectId(id: string, label: string): void {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(400, `Invalid ${label}`);
  }
}

export async function hydrateBookings(docs: Array<Record<string, unknown>>, now = new Date()): Promise<BookingDTO[]> {
  if (docs.length === 0) return [];

  const eqIds = [...new Set(docs.map((d) => String(d.equipmentId)))];
  const userIds = [
    ...new Set(
      docs.flatMap((d) => {
        const ids = [String(d.userId)];
        if (d.approvedBy) ids.push(String(d.approvedBy));
        if (d.rejectedBy) ids.push(String(d.rejectedBy));
        return ids;
      }),
    ),
  ];

  const [equipments, users] = await Promise.all([
    Equipment.find({ _id: { $in: eqIds } }).lean(),
    User.find({ _id: { $in: userIds } }).lean(),
  ]);

  const eqMap = new Map(equipments.map((e) => [String(e._id), e]));
  const userMap = new Map(users.map((u) => [String(u._id), u]));

  const labIds = [...new Set(equipments.map((e) => String(e.labId)))];
  const deptIds = [...new Set(equipments.map((e) => String(e.departmentId)))];

  const [labs, depts] = await Promise.all([
    Lab.find({ _id: { $in: labIds } }).lean(),
    Department.find({ _id: { $in: deptIds } }).lean(),
  ]);

  const labMap = new Map(labs.map((l) => [String(l._id), l]));
  const deptMap = new Map(depts.map((d) => [String(d._id), d]));

  return docs.map((b) => {
    const eq = eqMap.get(String(b.equipmentId));
    const user = userMap.get(String(b.userId));
    const lab = eq ? labMap.get(String(eq.labId)) : undefined;
    const dept = eq ? deptMap.get(String(eq.departmentId)) : undefined;
    const startTime = new Date(b.startTime as Date);
    const endTime = new Date(b.endTime as Date);
    const status = String(b.status);
    const { is_overdue, overdue_hours } = computeOverdue(status, endTime, now);
    const at_risk = (status === 'confirmed' || status === 'pending') && eq !== undefined && eq.status !== 'available';

    return {
      id: String(b._id),
      equipment_id: String(b.equipmentId),
      equipment_name: eq?.name,
      asset_tag: eq?.assetTag,
      category: eq?.category,
      equipment_status: eq?.status,
      lab_id: eq ? String(eq.labId) : undefined,
      lab_name: lab?.name,
      lab_room: lab?.roomNumber,
      department_id: eq ? String(eq.departmentId) : undefined,
      department_code: dept?.code,
      department_name: dept?.name,
      user_id: String(b.userId),
      user_name: user?.name,
      user_email: user?.email,
      student_id: user?.studentId ?? null,
      purpose: String(b.purpose),
      start_time: startTime.toISOString(),
      end_time: endTime.toISOString(),
      status,
      is_overdue,
      overdue_hours,
      at_risk,
      approved_at: b.approvedAt ? new Date(b.approvedAt as Date).toISOString() : null,
      approved_by: b.approvedBy ? String(b.approvedBy) : null,
      approved_by_name: b.approvedBy ? userMap.get(String(b.approvedBy))?.name ?? null : null,
      approval_notes: (b.approvalNotes as string | null) ?? null,
      rejected_at: b.rejectedAt ? new Date(b.rejectedAt as Date).toISOString() : null,
      rejected_by: b.rejectedBy ? String(b.rejectedBy) : null,
      rejected_by_name: b.rejectedBy ? userMap.get(String(b.rejectedBy))?.name ?? null : null,
      rejection_reason: (b.rejectionReason as string | null) ?? null,
      checked_out_at: b.checkedOutAt ? new Date(b.checkedOutAt as Date).toISOString() : null,
      checked_out_by: b.checkedOutBy ? String(b.checkedOutBy) : null,
      returned_at: b.returnedAt ? new Date(b.returnedAt as Date).toISOString() : null,
      returned_by: b.returnedBy ? String(b.returnedBy) : null,
      return_condition: (b.returnCondition as string | null) ?? null,
      return_notes: (b.returnNotes as string | null) ?? null,
      reissued_count: Number(b.reissueCount ?? 0),
      last_reissued_at: b.lastReissuedAt ? new Date(b.lastReissuedAt as Date).toISOString() : null,
      reissue_notes: (b.reissueNotes as string | null) ?? null,
      created_at: new Date((b.createdAt as Date) || now).toISOString(),
    };
  });
}

export async function createBooking(
  actor: AuthUser,
  input: { equipment_id: string; purpose: string; start_time: string; end_time: string },
): Promise<BookingDTO> {
  assertValidObjectId(input.equipment_id, 'equipment_id');

  const start = new Date(input.start_time);
  const end = new Date(input.end_time);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new AppError(400, 'Invalid start_time or end_time');
  }
  if (start.getTime() >= end.getTime()) {
    throw new AppError(400, 'end_time must be after start_time');
  }

  const now = new Date();
  if (start.getTime() < now.getTime() - PAST_GRACE_MS) {
    throw new AppError(400, 'Cannot create a booking in the past');
  }
  if (end.getTime() - start.getTime() > MAX_DURATION_MS) {
    throw new AppError(400, 'Booking duration cannot exceed 14 days');
  }
  if (start.getTime() - now.getTime() > MAX_ADVANCE_MS) {
    throw new AppError(400, 'Cannot book more than 60 days in advance');
  }
  if (!input.purpose?.trim()) {
    throw new AppError(400, 'Purpose is required');
  }

  return withEquipmentLock(input.equipment_id, async () => {
    const eq = await Equipment.findById(input.equipment_id).lean();
    if (!eq) throw new AppError(404, 'Equipment not found');
    if (eq.status !== 'available') {
      throw new AppError(409, `Instrument is currently ${eq.status} and cannot be booked`);
    }

    if (actor.role === 'student') {
      const activeCount = await Booking.countDocuments({
        userId: actor.id,
        status: { $in: ['pending', 'confirmed', 'checked_out'] },
      });
      if (activeCount >= MAX_ACTIVE_PER_STUDENT) {
        throw new AppError(400, `Students may hold at most ${MAX_ACTIVE_PER_STUDENT} active bookings`);
      }
    }

    const activeBookings = await Booking.find({
      equipmentId: eq._id,
      status: { $in: ['pending', 'confirmed', 'checked_out'] },
    }).lean();

    const checkNow = new Date();
    const conflict = activeBookings.find((b) => {
      const existingStart = new Date(b.startTime).getTime();
      const existingEnd = new Date(b.endTime).getTime();
      const effectiveEnd =
        b.status === 'checked_out' ? Math.max(existingEnd, checkNow.getTime()) : existingEnd;
      // Strict half-open interval [start, end)
      return existingStart < end.getTime() && effectiveEnd > start.getTime();
    });

    if (conflict) {
      throw new AppError(
        409,
        conflict.status === 'checked_out' && new Date(conflict.endTime).getTime() < checkNow.getTime()
          ? 'Time slot conflicts with an overdue checked-out booking'
          : 'Time slot overlaps an existing booking',
      );
    }

    const created = await Booking.create({
      equipmentId: eq._id,
      userId: actor.id,
      purpose: input.purpose.trim(),
      startTime: start,
      endTime: end,
      status: 'pending',
    });

    const [dto] = await hydrateBookings([created.toObject()], checkNow);
    return dto;
  });
}

export async function listBookings(
  actor: AuthUser,
  filters: {
    status?: string;
    overdue?: boolean;
    departmentId?: string;
    equipmentId?: string;
    userId?: string;
  } = {},
): Promise<BookingDTO[]> {
  const query: Record<string, unknown> = {};

  if (actor.role === 'student') {
    query.userId = actor.id;
  } else if (filters.userId) {
    assertValidObjectId(filters.userId, 'userId');
    query.userId = filters.userId;
  }

  if (filters.equipmentId) {
    assertValidObjectId(filters.equipmentId, 'equipmentId');
    query.equipmentId = filters.equipmentId;
  }

  if (filters.status) {
    query.status = filters.status;
  }

  const raw = await Booking.find(query).sort({ startTime: -1 }).lean();
  const hydrated = await hydrateBookings(raw);

  return hydrated.filter((b) => {
    // Department scoping for technicians
    if (actor.role === 'technician' && actor.department_id !== null && b.department_id !== actor.department_id) {
      return false;
    }
    if (filters.departmentId && b.department_id !== filters.departmentId) {
      return false;
    }
    if (filters.overdue && !b.is_overdue) {
      return false;
    }
    return true;
  });
}

export async function approveBooking(
  actor: AuthUser,
  bookingId: string,
  input?: { notes?: string },
): Promise<BookingDTO> {
  if (actor.role !== 'admin') {
    throw new AppError(403, 'Only admins can approve bookings');
  }
  assertValidObjectId(bookingId, 'bookingId');

  const existing = await Booking.findById(bookingId).lean();
  if (!existing) throw new AppError(404, 'Booking not found');

  return withEquipmentLock(String(existing.equipmentId), async () => {
    const booking = await Booking.findById(bookingId);
    if (!booking) throw new AppError(404, 'Booking not found');

    if (booking.status !== 'pending') {
      throw new AppError(409, `Only pending bookings can be approved (current: ${booking.status})`);
    }

    const eq = await Equipment.findById(booking.equipmentId).lean();
    if (!eq) throw new AppError(404, 'Equipment not found');
    if (eq.status !== 'available') {
      throw new AppError(409, `Cannot approve booking: instrument is currently ${eq.status}`);
    }

    const otherActive = await Booking.find({
      _id: { $ne: booking._id },
      equipmentId: eq._id,
      status: { $in: ['confirmed', 'checked_out'] },
    }).lean();

    const checkNow = new Date();
    const startMs = new Date(booking.startTime).getTime();
    const endMs = new Date(booking.endTime).getTime();
    const conflict = otherActive.find((b) => {
      const existingStart = new Date(b.startTime).getTime();
      const existingEnd = new Date(b.endTime).getTime();
      const effectiveEnd =
        b.status === 'checked_out' ? Math.max(existingEnd, checkNow.getTime()) : existingEnd;
      return existingStart < endMs && effectiveEnd > startMs;
    });

    if (conflict) {
      throw new AppError(409, 'Cannot approve: time slot overlaps an existing confirmed or checked-out booking');
    }

    booking.status = 'confirmed';
    booking.approvedAt = checkNow;
    booking.approvedBy = new mongoose.Types.ObjectId(actor.id);
    booking.approvalNotes = input?.notes?.trim() || null;
    await booking.save();

    const [dto] = await hydrateBookings([booking.toObject()], checkNow);
    return dto;
  });
}

export async function denyBooking(
  actor: AuthUser,
  bookingId: string,
  input?: { reason?: string },
): Promise<BookingDTO> {
  if (actor.role !== 'admin') {
    throw new AppError(403, 'Only admins can deny bookings');
  }
  assertValidObjectId(bookingId, 'bookingId');

  const existing = await Booking.findById(bookingId).lean();
  if (!existing) throw new AppError(404, 'Booking not found');

  return withEquipmentLock(String(existing.equipmentId), async () => {
    const booking = await Booking.findById(bookingId);
    if (!booking) throw new AppError(404, 'Booking not found');

    if (booking.status !== 'pending') {
      throw new AppError(409, `Only pending bookings can be denied (current: ${booking.status})`);
    }

    booking.status = 'rejected';
    booking.rejectedAt = new Date();
    booking.rejectedBy = new mongoose.Types.ObjectId(actor.id);
    booking.rejectionReason = input?.reason?.trim() || 'Denied by lab administrator.';
    await booking.save();

    const [dto] = await hydrateBookings([booking.toObject()]);
    return dto;
  });
}

export async function checkoutBooking(actor: AuthUser, bookingId: string): Promise<BookingDTO> {
  assertValidObjectId(bookingId, 'bookingId');

  const existing = await Booking.findById(bookingId).lean();
  if (!existing) throw new AppError(404, 'Booking not found');

  return withEquipmentLock(String(existing.equipmentId), async () => {
    const booking = await Booking.findById(bookingId);
    if (!booking) throw new AppError(404, 'Booking not found');

    const eq = await Equipment.findById(booking.equipmentId).lean();
    if (!eq) throw new AppError(404, 'Equipment not found');

    if (!canManageLab(actor, String(eq.departmentId))) {
      throw new AppError(403, 'Not authorized to check out equipment in this department');
    }

    if (booking.status === 'pending') {
      throw new AppError(409, 'Booking must be approved by an admin before equipment can be issued');
    }

    if (booking.status !== 'confirmed') {
      throw new AppError(409, `Cannot check out a booking with status "${booking.status}"`);
    }

    if (!booking.approvedBy) {
      throw new AppError(409, 'Booking has not been approved by an admin and cannot be issued');
    }

    if (eq.status !== 'available') {
      throw new AppError(409, `Cannot check out: instrument is currently ${eq.status}`);
    }

    const otherActiveOut = await Booking.findOne({
      _id: { $ne: booking._id },
      equipmentId: eq._id,
      status: 'checked_out',
    }).lean();

    if (otherActiveOut) {
      throw new AppError(409, 'Cannot check out: instrument is currently checked out to another booking');
    }

    booking.status = 'checked_out';
    booking.checkedOutAt = new Date();
    booking.checkedOutBy = new mongoose.Types.ObjectId(actor.id);
    await booking.save();

    const [dto] = await hydrateBookings([booking.toObject()]);
    return dto;
  });
}

export async function returnBooking(
  actor: AuthUser,
  bookingId: string,
  input: {
    return_condition: 'good' | 'minor_wear' | 'damaged' | 'lost';
    severity?: 'minor' | 'moderate' | 'severe' | 'lost';
    return_notes?: string;
  },
) {
  assertValidObjectId(bookingId, 'bookingId');
  const existing = await Booking.findById(bookingId).lean();
  if (!existing) throw new AppError(404, 'Booking not found');

  return withEquipmentLock(String(existing.equipmentId), async () => {
    const booking = await Booking.findById(bookingId);
    if (!booking) throw new AppError(404, 'Booking not found');

    const eq = await Equipment.findById(booking.equipmentId);
    if (!eq) throw new AppError(404, 'Equipment not found');

    if (!canManageLab(actor, String(eq.departmentId))) {
      throw new AppError(403, 'Not authorized to process returns in this department');
    }

    if (booking.status !== 'checked_out') {
      throw new AppError(409, `Cannot return a booking with status "${booking.status}"`);
    }

    booking.status = 'returned';
    booking.returnedAt = new Date();
    booking.returnedBy = new mongoose.Types.ObjectId(actor.id);
    booking.returnCondition = input.return_condition;
    booking.returnNotes = input.return_notes?.trim() || null;
    await booking.save();

    let createdReport = null;

    if (input.return_condition === 'damaged' || input.return_condition === 'lost') {
      const severity =
        input.return_condition === 'lost' ? 'lost' : input.severity || 'moderate';

      createdReport = await DamageReport.create({
        equipmentId: eq._id,
        bookingId: booking._id,
        reportedBy: actor.id,
        severity,
        description:
          input.return_notes?.trim() ||
          `Reported ${input.return_condition} during booking return.`,
        status: 'open',
      });

      eq.condition = input.return_condition === 'lost' ? 'lost' : 'damaged';
      eq.status = input.return_condition === 'lost' ? 'retired' : 'maintenance';
      await eq.save();
    } else if (input.return_condition === 'minor_wear' && eq.condition !== 'damaged') {
      eq.condition = 'minor_wear';
      await eq.save();
    } else if (input.return_condition === 'good' && eq.condition !== 'excellent') {
      eq.condition = 'good';
      await eq.save();
    }

    const [dto] = await hydrateBookings([booking.toObject()]);
    return {
      booking: dto,
      damage_report: createdReport
        ? {
            id: String(createdReport._id),
            equipment_id: String(createdReport.equipmentId),
            booking_id: String(createdReport.bookingId),
            reported_by: String(createdReport.reportedBy),
            severity: createdReport.severity,
            description: createdReport.description,
            status: createdReport.status,
            created_at: createdReport.createdAt.toISOString(),
          }
        : null,
    };
  });
}

export async function cancelBooking(actor: AuthUser, bookingId: string): Promise<BookingDTO> {
  assertValidObjectId(bookingId, 'bookingId');

  const existing = await Booking.findById(bookingId).lean();
  if (!existing) throw new AppError(404, 'Booking not found');

  return withEquipmentLock(String(existing.equipmentId), async () => {
    const booking = await Booking.findById(bookingId);
    if (!booking) throw new AppError(404, 'Booking not found');

    const eq = await Equipment.findById(booking.equipmentId).lean();
    if (!eq) throw new AppError(404, 'Equipment not found');

    const isOwner = String(booking.userId) === actor.id;
    if (!isOwner && !canManageLab(actor, String(eq.departmentId))) {
      throw new AppError(403, 'Not authorized to cancel this booking');
    }

    if (booking.status !== 'pending' && booking.status !== 'confirmed') {
      throw new AppError(409, `Only pending or confirmed bookings can be cancelled (current: ${booking.status})`);
    }

    booking.status = 'cancelled';
    await booking.save();

    const [dto] = await hydrateBookings([booking.toObject()]);
    return dto;
  });
}

export async function reissueBooking(
  actor: AuthUser,
  bookingId: string,
  input: { new_end_time: string; notes?: string },
): Promise<BookingDTO> {
  assertValidObjectId(bookingId, 'bookingId');

  const newEnd = new Date(input.new_end_time);
  if (Number.isNaN(newEnd.getTime())) {
    throw new AppError(400, 'Invalid new_end_time');
  }

  const now = new Date();
  if (newEnd.getTime() <= now.getTime()) {
    throw new AppError(400, 'New due time must be in the future');
  }
  if (newEnd.getTime() - now.getTime() > MAX_DURATION_MS) {
    throw new AppError(400, 'Reissue extension cannot exceed 14 days from now');
  }

  const existing = await Booking.findById(bookingId).lean();
  if (!existing) throw new AppError(404, 'Booking not found');

  return withEquipmentLock(String(existing.equipmentId), async () => {
    const booking = await Booking.findById(bookingId);
    if (!booking) throw new AppError(404, 'Booking not found');

    const eq = await Equipment.findById(booking.equipmentId).lean();
    if (!eq) throw new AppError(404, 'Equipment not found');

    if (!canManageLab(actor, String(eq.departmentId))) {
      throw new AppError(403, 'Not authorized to reissue equipment in this department');
    }

    if (booking.status !== 'checked_out') {
      throw new AppError(409, `Only checked-out bookings can be reissued (current: ${booking.status})`);
    }

    if (eq.status !== 'available') {
      throw new AppError(409, `Cannot reissue: instrument is currently ${eq.status}`);
    }

    if (newEnd.getTime() <= new Date(booking.endTime).getTime()) {
      throw new AppError(400, 'New due time must be later than the current due time');
    }

    const otherActive = await Booking.find({
      _id: { $ne: booking._id },
      equipmentId: eq._id,
      status: { $in: ['confirmed', 'checked_out'] },
    }).lean();

    const checkNow = new Date();
    const conflict = otherActive.find((b) => {
      const s = new Date(b.startTime).getTime();
      const e = new Date(b.endTime).getTime();
      const effectiveEnd = b.status === 'checked_out' ? Math.max(e, checkNow.getTime()) : e;
      return s < newEnd.getTime() && effectiveEnd > checkNow.getTime();
    });

    if (conflict) {
      throw new AppError(
        409,
        `Cannot reissue: conflicts with another booking starting ${new Date(conflict.startTime).toLocaleString()}`,
      );
    }

    booking.endTime = newEnd;
    booking.reissueCount = Number(booking.reissueCount ?? 0) + 1;
    booking.lastReissuedAt = checkNow;
    booking.lastReissuedBy = new mongoose.Types.ObjectId(actor.id);
    if (input.notes?.trim()) {
      booking.reissueNotes = input.notes.trim();
    }
    await booking.save();

    const [dto] = await hydrateBookings([booking.toObject()], checkNow);
    return dto;
  });
}
