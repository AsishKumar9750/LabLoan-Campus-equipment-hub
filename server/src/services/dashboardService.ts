import { Booking, DamageReport, Department, Equipment, Lab } from '../db/models.js';
import type { AuthUser } from '../lib/auth.js';
import { hydrateBookings } from './bookingService.js';

export async function getDashboardSummary(actor: AuthUser) {
  const [depts, labs, equipments, rawBookings, openReports] = await Promise.all([
    Department.find().sort({ code: 1 }).lean(),
    Lab.find().lean(),
    Equipment.find().lean(),
    Booking.find(
      actor.role === 'student'
        ? { userId: actor.id, status: { $in: ['confirmed', 'checked_out'] } }
        : { status: { $in: ['confirmed', 'checked_out'] } },
    )
      .sort({ startTime: 1 })
      .lean(),
    DamageReport.find({ status: { $in: ['open', 'in_repair'] } }).lean(),
  ]);

  const bookings = await hydrateBookings(rawBookings);
  const scopedBookings =
    actor.role === 'technician' && actor.department_id !== null
      ? bookings.filter((b) => b.department_id === actor.department_id)
      : bookings;

  const eqMap = new Map(equipments.map((e) => [String(e._id), e]));
  const scopedOpenReports =
    actor.role === 'technician' && actor.department_id !== null
      ? openReports.filter((r) => String(eqMap.get(String(r.equipmentId))?.departmentId) === actor.department_id)
      : openReports;

  const overdue_items = scopedBookings.filter((b) => b.is_overdue);
  const checkedOutEqIds = new Set(
    scopedBookings.filter((b) => b.status === 'checked_out').map((b) => b.equipment_id),
  );
  const overdueEqIds = new Set(overdue_items.map((b) => b.equipment_id));

  const department_breakdown = depts.map((d) => {
    const deptEq = equipments.filter((e) => String(e.departmentId) === String(d._id));
    return {
      department_id: String(d._id),
      code: d.code,
      name: d.name,
      total: deptEq.length,
      available: deptEq.filter((e) => e.status === 'available').length,
      maintenance: deptEq.filter((e) => e.status === 'maintenance').length,
      checked_out: deptEq.filter((e) => checkedOutEqIds.has(String(e._id))).length,
      overdue: deptEq.filter((e) => overdueEqIds.has(String(e._id))).length,
    };
  });

  return {
    totals: {
      equipment: equipments.length,
      available: equipments.filter((e) => e.status === 'available').length,
      maintenance: equipments.filter((e) => e.status === 'maintenance').length,
      retired: equipments.filter((e) => e.status === 'retired').length,
      active_bookings: scopedBookings.length,
      confirmed_bookings: scopedBookings.filter((b) => b.status === 'confirmed').length,
      checked_out_bookings: scopedBookings.filter((b) => b.status === 'checked_out').length,
      overdue_bookings: overdue_items.length,
      open_damage_reports: actor.role === 'student' ? 0 : scopedOpenReports.length,
      departments: depts.length,
      labs: labs.length,
    },
    department_breakdown,
    upcoming_bookings: scopedBookings.slice(0, 8),
    overdue_items,
  };
}
