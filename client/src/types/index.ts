export type Role = 'student' | 'technician' | 'admin';

export type EquipmentCategory =
  | 'Microcontroller'
  | 'Sensor'
  | 'Camera'
  | 'Optics'
  | 'Robotics'
  | 'Test Gear'
  | 'Other';

export type EquipmentStatus = 'available' | 'maintenance' | 'retired';
export type EquipmentCondition = 'excellent' | 'good' | 'minor_wear' | 'damaged' | 'lost';
export type BookingStatus = 'pending' | 'confirmed' | 'rejected' | 'checked_out' | 'returned' | 'cancelled';
export type DamageSeverity = 'minor' | 'moderate' | 'severe' | 'lost';
export type DamageStatus = 'open' | 'in_repair' | 'resolved';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  department_id: string | null;
  department_name?: string | null;
  student_id: string | null;
}

export interface Lab {
  id: string;
  department_id: string;
  name: string;
  room_number: string;
  equipment_count?: number;
}

export interface Department {
  id: string;
  code: string;
  name: string;
  building: string;
  labs: Lab[];
  equipment_count?: number;
}

export interface Equipment {
  id: string;
  lab_id: string;
  lab_name?: string;
  lab_room?: string;
  department_id: string;
  department_code?: string;
  department_name?: string;
  asset_tag: string;
  name: string;
  category: EquipmentCategory;
  model: string;
  serial_number: string;
  description: string;
  status: EquipmentStatus;
  condition: EquipmentCondition;
  image_url: string | null;
  is_currently_checked_out?: boolean;
  is_currently_overdue?: boolean;
}

export interface BusySlot {
  id: string;
  start_time: string;
  end_time: string;
  status: BookingStatus;
  is_mine: boolean;
  is_overdue: boolean;
  user_name?: string;
  user_email?: string;
  student_id?: string | null;
  purpose?: string;
}

export interface DamageReport {
  id: string;
  equipment_id: string;
  equipment_name?: string;
  asset_tag?: string;
  department_id?: string;
  department_code?: string;
  lab_name?: string;
  booking_id: string | null;
  reported_by: string;
  reported_by_name?: string;
  severity: DamageSeverity;
  description: string;
  status: DamageStatus;
  resolution_notes: string | null;
  resolved_by: string | null;
  resolved_by_name?: string | null;
  created_at: string;
  resolved_at: string | null;
}

export interface EquipmentDetail extends Equipment {
  upcoming_bookings: BusySlot[];
  active_issue_summary: string | null;
  open_damage_reports?: DamageReport[];
}

export interface Booking {
  id: string;
  equipment_id: string;
  equipment_name?: string;
  asset_tag?: string;
  category?: EquipmentCategory;
  equipment_status?: EquipmentStatus;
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
  status: BookingStatus;
  is_overdue: boolean;
  overdue_hours: number;
  at_risk: boolean;
  checked_out_at: string | null;
  checked_out_by: string | null;
  returned_at: string | null;
  returned_by: string | null;
  return_condition: string | null;
  return_notes: string | null;
  reissued_count?: number;
  last_reissued_at?: string | null;
  reissue_notes?: string | null;
  approved_at?: string | null;
  approved_by?: string | null;
  approved_by_name?: string | null;
  approval_notes?: string | null;
  rejected_at?: string | null;
  rejected_by?: string | null;
  rejected_by_name?: string | null;
  rejection_reason?: string | null;
  created_at: string;
}

export interface DashboardSummary {
  totals: {
    equipment: number;
    available: number;
    maintenance: number;
    retired: number;
    active_bookings: number;
    pending_approvals: number;
    rejected_bookings: number;
    confirmed_bookings: number;
    checked_out_bookings: number;
    overdue_bookings: number;
    open_damage_reports: number;
    departments: number;
    labs: number;
  };
  department_breakdown: Array<{
    department_id: string;
    code: string;
    name: string;
    total: number;
    available: number;
    maintenance: number;
    checked_out: number;
    overdue: number;
  }>;
  upcoming_bookings: Booking[];
  overdue_items: Booking[];
  pending_approval_items: Booking[];
}
