import mongoose from 'mongoose';
import { Booking, DamageReport, Department, Equipment, Lab, User } from '../db/models.js';
import { canManageLab, type AuthUser } from '../lib/auth.js';
import { AppError } from '../lib/errors.js';
import { computeOverdue, withEquipmentLock } from './bookingService.js';

function assertId(id: string, label: string): void {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(400, `Invalid ${label}`);
  }
}

export async function listDepartmentsWithLabs() {
  const [depts, labs, eqCounts] = await Promise.all([
    Department.find().sort({ code: 1 }).lean(),
    Lab.find().sort({ name: 1 }).lean(),
    Equipment.aggregate([
      { $group: { _id: '$labId', count: { $sum: 1 } } },
    ]),
  ]);

  const labEqMap = new Map(eqCounts.map((r: { _id: unknown; count: number }) => [String(r._id), r.count]));

  return depts.map((d) => {
    const deptLabs = labs
      .filter((l) => String(l.departmentId) === String(d._id))
      .map((l) => ({
        id: String(l._id),
        department_id: String(l.departmentId),
        name: l.name,
        room_number: l.roomNumber,
        equipment_count: labEqMap.get(String(l._id)) ?? 0,
      }));
    return {
      id: String(d._id),
      code: d.code,
      name: d.name,
      building: d.building,
      labs: deptLabs,
      equipment_count: deptLabs.reduce((acc, l) => acc + l.equipment_count, 0),
    };
  });
}

export async function createDepartment(
  actor: AuthUser,
  input: { code: string; name: string; building: string },
) {
  if (actor.role !== 'admin') throw new AppError(403, 'Admin access required');
  const code = input.code.trim().toUpperCase();
  const exists = await Department.findOne({ code }).lean();
  if (exists) throw new AppError(409, `Department code "${code}" already exists`);

  const dept = await Department.create({
    code,
    name: input.name.trim(),
    building: input.building.trim(),
  });
  return {
    id: String(dept._id),
    code: dept.code,
    name: dept.name,
    building: dept.building,
    labs: [],
    equipment_count: 0,
  };
}

export async function createLab(
  actor: AuthUser,
  departmentId: string,
  input: { name: string; room_number: string },
) {
  if (actor.role !== 'admin') throw new AppError(403, 'Admin access required');
  assertId(departmentId, 'departmentId');
  const dept = await Department.findById(departmentId).lean();
  if (!dept) throw new AppError(404, 'Department not found');

  const lab = await Lab.create({
    departmentId: dept._id,
    name: input.name.trim(),
    roomNumber: input.room_number.trim(),
  });
  return {
    id: String(lab._id),
    department_id: String(lab.departmentId),
    name: lab.name,
    room_number: lab.roomNumber,
    equipment_count: 0,
  };
}

export async function listEquipment(
  filters: {
    departmentId?: string;
    labId?: string;
    category?: string;
    status?: string;
    q?: string;
  } = {},
) {
  const query: Record<string, unknown> = {};
  if (filters.departmentId) {
    assertId(filters.departmentId, 'departmentId');
    query.departmentId = filters.departmentId;
  }
  if (filters.labId) {
    assertId(filters.labId, 'labId');
    query.labId = filters.labId;
  }
  if (filters.category) query.category = filters.category;
  if (filters.status) query.status = filters.status;

  const [items, labs, depts, checkedOut] = await Promise.all([
    Equipment.find(query).sort({ assetTag: 1 }).lean(),
    Lab.find().lean(),
    Department.find().lean(),
    Booking.find({ status: 'checked_out' }).lean(),
  ]);

  const labMap = new Map(labs.map((l) => [String(l._id), l]));
  const deptMap = new Map(depts.map((d) => [String(d._id), d]));
  const now = new Date();
  const outSet = new Set(checkedOut.map((b) => String(b.equipmentId)));
  const overdueSet = new Set(
    checkedOut
      .filter((b) => new Date(b.endTime).getTime() < now.getTime())
      .map((b) => String(b.equipmentId)),
  );

  const q = filters.q?.trim().toLowerCase();

  return items
    .map((e) => {
      const lab = labMap.get(String(e.labId));
      const dept = deptMap.get(String(e.departmentId));
      return {
        id: String(e._id),
        lab_id: String(e.labId),
        lab_name: lab?.name,
        lab_room: lab?.roomNumber,
        department_id: String(e.departmentId),
        department_code: dept?.code,
        department_name: dept?.name,
        asset_tag: e.assetTag,
        name: e.name,
        category: e.category,
        model: e.model,
        serial_number: e.serialNumber,
        description: e.description,
        status: e.status,
        condition: e.condition,
        image_url: e.imageUrl ?? null,
        is_currently_checked_out: outSet.has(String(e._id)),
        is_currently_overdue: overdueSet.has(String(e._id)),
      };
    })
    .filter((item) => {
      if (!q) return true;
      return `${item.name} ${item.asset_tag} ${item.model} ${item.category} ${item.department_name || ''} ${item.lab_name || ''}`
        .toLowerCase()
        .includes(q);
    });
}

export async function getEquipmentDetail(actor: AuthUser, equipmentId: string) {
  assertId(equipmentId, 'equipmentId');
  const eq = await Equipment.findById(equipmentId).lean();
  if (!eq) throw new AppError(404, 'Equipment not found');

  const isStaff = canManageLab(actor, String(eq.departmentId));

  const [lab, dept, bookings, reports] = await Promise.all([
    Lab.findById(eq.labId).lean(),
    Department.findById(eq.departmentId).lean(),
    Booking.find({ equipmentId: eq._id, status: { $in: ['pending', 'confirmed', 'checked_out'] } })
      .sort({ startTime: 1 })
      .lean(),
    DamageReport.find({ equipmentId: eq._id, status: { $in: ['open', 'in_repair'] } })
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  const userIds = [...new Set([...bookings.map((b) => String(b.userId)), ...reports.map((r) => String(r.reportedBy))])];
  const users = await User.find({ _id: { $in: userIds } }).lean();
  const userMap = new Map(users.map((u) => [String(u._id), u]));

  const now = new Date();
  const upcoming_bookings = bookings.map((b) => {
    const isMine = String(b.userId) === actor.id;
    const { is_overdue } = computeOverdue(b.status, new Date(b.endTime), now);
    const base = {
      id: String(b._id),
      start_time: new Date(b.startTime).toISOString(),
      end_time: new Date(b.endTime).toISOString(),
      status: b.status,
      is_mine: isMine,
      is_overdue,
    };

    if (isStaff || isMine) {
      const u = userMap.get(String(b.userId));
      return {
        ...base,
        user_name: u?.name,
        user_email: u?.email,
        student_id: u?.studentId ?? null,
        purpose: b.purpose,
      };
    }
    return base;
  });

  const active_issue_summary =
    eq.status === 'maintenance'
      ? 'This instrument is currently under maintenance and unavailable for new bookings.'
      : eq.status === 'retired'
        ? 'This instrument has been retired from service.'
        : null;

  const baseDetail = {
    id: String(eq._id),
    lab_id: String(eq.labId),
    lab_name: lab?.name,
    lab_room: lab?.roomNumber,
    department_id: String(eq.departmentId),
    department_code: dept?.code,
    department_name: dept?.name,
    asset_tag: eq.assetTag,
    name: eq.name,
    category: eq.category,
    model: eq.model,
    serial_number: eq.serialNumber,
    description: eq.description,
    status: eq.status,
    condition: eq.condition,
    image_url: eq.imageUrl ?? null,
    upcoming_bookings,
    active_issue_summary,
  };

  if (isStaff) {
    return {
      ...baseDetail,
      open_damage_reports: reports.map((r) => ({
        id: String(r._id),
        equipment_id: String(r.equipmentId),
        booking_id: r.bookingId ? String(r.bookingId) : null,
        reported_by: String(r.reportedBy),
        reported_by_name: userMap.get(String(r.reportedBy))?.name,
        severity: r.severity,
        description: r.description,
        status: r.status,
        resolution_notes: r.resolutionNotes ?? null,
        resolved_by: r.resolvedBy ? String(r.resolvedBy) : null,
        created_at: r.createdAt.toISOString(),
        resolved_at: r.resolvedAt ? r.resolvedAt.toISOString() : null,
      })),
    };
  }

  return baseDetail;
}

export async function createEquipment(
  actor: AuthUser,
  input: {
    lab_id: string;
    asset_tag: string;
    name: string;
    category: string;
    model: string;
    serial_number: string;
    description: string;
    status?: string;
    condition?: string;
  },
) {
  assertId(input.lab_id, 'lab_id');
  const lab = await Lab.findById(input.lab_id).lean();
  if (!lab) throw new AppError(404, 'Lab not found');

  if (!canManageLab(actor, String(lab.departmentId))) {
    throw new AppError(403, 'Not authorized to add equipment in this department');
  }

  const assetTag = input.asset_tag.trim().toUpperCase();
  const exists = await Equipment.findOne({ assetTag }).lean();
  if (exists) throw new AppError(409, `Asset tag "${assetTag}" already exists`);

  const eq = await Equipment.create({
    labId: lab._id,
    departmentId: lab.departmentId,
    assetTag,
    name: input.name.trim(),
    category: input.category,
    model: input.model.trim(),
    serialNumber: input.serial_number.trim(),
    description: input.description.trim(),
    status: input.status || 'available',
    condition: input.condition || 'good',
  });

  return {
    id: String(eq._id),
    lab_id: String(eq.labId),
    department_id: String(eq.departmentId),
    asset_tag: eq.assetTag,
    name: eq.name,
    category: eq.category,
    model: eq.model,
    serial_number: eq.serialNumber,
    description: eq.description,
    status: eq.status,
    condition: eq.condition,
    image_url: eq.imageUrl ?? null,
  };
}

export async function updateEquipment(
  actor: AuthUser,
  equipmentId: string,
  input: {
    lab_id?: string;
    name?: string;
    category?: string;
    model?: string;
    serial_number?: string;
    description?: string;
    status?: 'available' | 'maintenance' | 'retired';
    condition?: 'excellent' | 'good' | 'minor_wear' | 'damaged' | 'lost';
  },
) {
  assertId(equipmentId, 'equipmentId');
  return withEquipmentLock(equipmentId, async () => {
    const eq = await Equipment.findById(equipmentId);
    if (!eq) throw new AppError(404, 'Equipment not found');

    if (!canManageLab(actor, String(eq.departmentId))) {
      throw new AppError(403, 'Not authorized to update equipment in this department');
    }

    if (input.lab_id) {
      assertId(input.lab_id, 'lab_id');
      const lab = await Lab.findById(input.lab_id).lean();
      if (!lab) throw new AppError(404, 'Lab not found');
      if (!canManageLab(actor, String(lab.departmentId))) {
        throw new AppError(403, 'Not authorized to move equipment into that department');
      }
      eq.labId = lab._id;
      eq.departmentId = lab.departmentId;
    }

    if (input.name !== undefined) eq.name = input.name.trim();
    if (input.category !== undefined) eq.category = input.category as typeof eq.category;
    if (input.model !== undefined) eq.set('model', input.model.trim());
    if (input.serial_number !== undefined) eq.serialNumber = input.serial_number.trim();
    if (input.description !== undefined) eq.description = input.description.trim();
    if (input.status !== undefined) eq.status = input.status;
    if (input.condition !== undefined) eq.condition = input.condition;

    await eq.save();

    const affected_bookings_count =
      eq.status !== 'available'
        ? await Booking.countDocuments({ equipmentId: eq._id, status: { $in: ['pending', 'confirmed'] } })
        : 0;

    return {
      equipment: {
        id: String(eq._id),
        lab_id: String(eq.labId),
        department_id: String(eq.departmentId),
        asset_tag: eq.assetTag,
        name: eq.name,
        category: eq.category,
        model: eq.model,
        serial_number: eq.serialNumber,
        description: eq.description,
        status: eq.status,
        condition: eq.condition,
        image_url: eq.imageUrl ?? null,
      },
      affected_bookings_count,
    };
  });
}
