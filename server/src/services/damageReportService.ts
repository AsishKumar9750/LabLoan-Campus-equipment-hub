import mongoose from 'mongoose';
import { DamageReport, Department, Equipment, Lab, User } from '../db/models.js';
import { canManageLab, type AuthUser } from '../lib/auth.js';
import { AppError } from '../lib/errors.js';
import { withEquipmentLock } from './bookingService.js';

function assertId(id: string, label: string): void {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(400, `Invalid ${label}`);
  }
}

export async function listDamageReports(actor: AuthUser, filters: { status?: string } = {}) {
  if (actor.role === 'student') throw new AppError(403, 'Staff access required');

  const query: Record<string, unknown> = {};
  if (filters.status) query.status = filters.status;

  const [reports, equipments, labs, depts, users] = await Promise.all([
    DamageReport.find(query).sort({ createdAt: -1 }).lean(),
    Equipment.find().lean(),
    Lab.find().lean(),
    Department.find().lean(),
    User.find().lean(),
  ]);

  const eqMap = new Map(equipments.map((e) => [String(e._id), e]));
  const labMap = new Map(labs.map((l) => [String(l._id), l]));
  const deptMap = new Map(depts.map((d) => [String(d._id), d]));
  const userMap = new Map(users.map((u) => [String(u._id), u]));

  return reports
    .map((r) => {
      const eq = eqMap.get(String(r.equipmentId));
      const lab = eq ? labMap.get(String(eq.labId)) : undefined;
      const dept = eq ? deptMap.get(String(eq.departmentId)) : undefined;
      return {
        id: String(r._id),
        equipment_id: String(r.equipmentId),
        equipment_name: eq?.name,
        asset_tag: eq?.assetTag,
        department_id: eq ? String(eq.departmentId) : undefined,
        department_code: dept?.code,
        lab_name: lab?.name,
        booking_id: r.bookingId ? String(r.bookingId) : null,
        reported_by: String(r.reportedBy),
        reported_by_name: userMap.get(String(r.reportedBy))?.name,
        severity: r.severity,
        description: r.description,
        status: r.status,
        resolution_notes: r.resolutionNotes ?? null,
        resolved_by: r.resolvedBy ? String(r.resolvedBy) : null,
        resolved_by_name: r.resolvedBy ? userMap.get(String(r.resolvedBy))?.name ?? null : null,
        created_at: r.createdAt.toISOString(),
        resolved_at: r.resolvedAt ? r.resolvedAt.toISOString() : null,
      };
    })
    .filter((r) => {
      if (actor.role === 'technician' && actor.department_id !== null) {
        return r.department_id === actor.department_id;
      }
      return true;
    });
}

export async function createDamageReport(
  actor: AuthUser,
  input: {
    equipment_id: string;
    severity: 'minor' | 'moderate' | 'severe' | 'lost';
    description: string;
    quarantine?: boolean;
    booking_id?: string;
  },
) {
  assertId(input.equipment_id, 'equipment_id');
  return withEquipmentLock(input.equipment_id, async () => {
    const eq = await Equipment.findById(input.equipment_id);
    if (!eq) throw new AppError(404, 'Equipment not found');

    if (!canManageLab(actor, String(eq.departmentId))) {
      throw new AppError(403, 'Not authorized to log damage reports for this department');
    }

    const report = await DamageReport.create({
      equipmentId: eq._id,
      bookingId: input.booking_id && mongoose.Types.ObjectId.isValid(input.booking_id) ? input.booking_id : null,
      reportedBy: actor.id,
      severity: input.severity,
      description: input.description.trim(),
      status: 'open',
    });

    if (input.severity === 'lost') {
      eq.status = 'retired';
      eq.condition = 'lost';
      await eq.save();
    } else if (input.severity === 'moderate' || input.severity === 'severe') {
      eq.status = 'maintenance';
      eq.condition = 'damaged';
      await eq.save();
    } else if (input.severity === 'minor') {
      eq.condition = 'minor_wear';
      if (input.quarantine) {
        eq.status = 'maintenance';
      }
      await eq.save();
    }

    return {
      id: String(report._id),
      equipment_id: String(report.equipmentId),
      booking_id: report.bookingId ? String(report.bookingId) : null,
      reported_by: String(report.reportedBy),
      severity: report.severity,
      description: report.description,
      status: report.status,
      resolution_notes: null,
      resolved_by: null,
      created_at: report.createdAt.toISOString(),
      resolved_at: null,
    };
  });
}

export async function updateDamageReport(
  actor: AuthUser,
  reportId: string,
  input: {
    status: 'open' | 'in_repair' | 'resolved';
    resolution_notes?: string;
    restore_equipment?: boolean;
    restored_condition?: 'excellent' | 'good' | 'minor_wear';
  },
) {
  assertId(reportId, 'reportId');
  const existing = await DamageReport.findById(reportId).lean();
  if (!existing) throw new AppError(404, 'Damage report not found');

  return withEquipmentLock(String(existing.equipmentId), async () => {
    const report = await DamageReport.findById(reportId);
    if (!report) throw new AppError(404, 'Damage report not found');

    const eq = await Equipment.findById(report.equipmentId);
    if (!eq) throw new AppError(404, 'Equipment not found');

    if (!canManageLab(actor, String(eq.departmentId))) {
      throw new AppError(403, 'Not authorized to update damage reports for this department');
    }

    report.status = input.status;
    if (input.resolution_notes !== undefined) {
      report.resolutionNotes = input.resolution_notes.trim();
    }

    if (input.status === 'resolved') {
      report.resolvedBy = new mongoose.Types.ObjectId(actor.id);
      report.resolvedAt = new Date();
    }
    await report.save();

    if (input.status === 'resolved' && eq.status === 'maintenance') {
      const remainingBlocking = await DamageReport.countDocuments({
        _id: { $ne: report._id },
        equipmentId: eq._id,
        status: { $in: ['open', 'in_repair'] },
        severity: { $in: ['moderate', 'severe', 'lost'] },
      });

      const shouldRestore = input.restore_equipment ?? remainingBlocking === 0;
      if (shouldRestore && remainingBlocking === 0) {
        eq.status = 'available';
        eq.condition = input.restored_condition || 'good';
        await eq.save();
      }
    }

    return {
      id: String(report._id),
      equipment_id: String(report.equipmentId),
      status: report.status,
      resolution_notes: report.resolutionNotes ?? null,
      resolved_at: report.resolvedAt ? report.resolvedAt.toISOString() : null,
      equipment_status: eq.status,
    };
  });
}
