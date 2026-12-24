import React, { useMemo, useState } from 'react';
import { Building2, MapPin, Search } from 'lucide-react';
import type { Department, Equipment, EquipmentCategory } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { BookingModal } from '../components/BookingModal';

const CATEGORIES: Array<EquipmentCategory | ''> = [
  '',
  'Microcontroller',
  'Sensor',
  'Camera',
  'Optics',
  'Robotics',
  'Test Gear',
  'Other',
];

interface EquipmentCatalogPageProps {
  equipment: Equipment[];
  departments: Department[];
  loading: boolean;
  onSelectEquipment: (id: string) => void;
  onBookingCreated: () => void;
}

export function EquipmentCatalogPage({
  equipment,
  departments,
  loading,
  onSelectEquipment,
  onBookingCreated,
}: EquipmentCatalogPageProps) {
  const [query, setQuery] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [labId, setLabId] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [bookingTarget, setBookingTarget] = useState<Equipment | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const labsForDept = useMemo(() => {
    if (!departmentId) {
      return departments.flatMap((d) => d.labs.map((l) => ({ ...l, deptCode: d.code })));
    }
    const dept = departments.find((d) => d.id === departmentId);
    return dept ? dept.labs.map((l) => ({ ...l, deptCode: dept.code })) : [];
  }, [departments, departmentId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return equipment.filter((item) => {
      if (departmentId && item.department_id !== departmentId) return false;
      if (labId && item.lab_id !== labId) return false;
      if (category && item.category !== category) return false;
      if (status && item.status !== status) return false;
      if (q) {
        const hay =
          `${item.name} ${item.asset_tag} ${item.model} ${item.category} ${item.department_name || ''} ${item.lab_name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [equipment, query, departmentId, labId, category, status]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Equipment Catalog</h1>
        <p className="text-sm text-slate-500">
          Search and book lab instruments across all college departments.
        </p>
      </div>

      {toast && (
        <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 ring-1 ring-emerald-200">
          <span>{toast}</span>
          <button onClick={() => setToast(null)} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Raspberry Pi, LiDAR, camera, tag..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <select
          value={departmentId}
          onChange={(e) => {
            setDepartmentId(e.target.value);
            setLabId('');
          }}
          aria-label="Filter by department"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.code} — {d.name}
            </option>
          ))}
        </select>

        <select
          value={labId}
          onChange={(e) => setLabId(e.target.value)}
          aria-label="Filter by lab"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        >
          <option value="">All Labs</option>
          {labsForDept.map((l) => (
            <option key={l.id} value={l.id}>
              {l.deptCode}: {l.name} ({l.room_number})
            </option>
          ))}
        </select>

        <div className="grid grid-cols-2 gap-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by category"
            className="rounded-lg border border-slate-300 px-2 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          >
            {CATEGORIES.map((c) => (
              <option key={c || 'all'} value={c}>
                {c || 'Category'}
              </option>
            ))}
          </select>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label="Filter by status"
            className="rounded-lg border border-slate-300 px-2 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          >
            <option value="">Status</option>
            <option value="available">Available</option>
            <option value="maintenance">Maintenance</option>
            <option value="retired">Retired</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-48 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-sm font-medium text-slate-600">No instruments match your filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-200 hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-700">
                    {item.asset_tag}
                  </span>
                  <div className="flex gap-1">
                    {item.is_currently_overdue && <StatusBadge status="overdue" />}
                    <StatusBadge status={item.status} />
                  </div>
                </div>

                <button
                  onClick={() => onSelectEquipment(item.id)}
                  className="mt-3 block text-left text-base font-bold text-slate-900 hover:text-indigo-600"
                >
                  {item.name}
                </button>
                <p className="mt-0.5 text-xs text-slate-500">
                  {item.category} • {item.model}
                </p>
                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600">
                  {item.description}
                </p>

                <div className="mt-3 space-y-1 text-xs text-slate-500">
                  <p className="flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5 text-slate-400" />
                    {item.department_code} — {item.department_name}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    {item.lab_name} ({item.lab_room})
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <StatusBadge status={item.condition} />
                <div className="flex gap-2">
                  <button
                    onClick={() => onSelectEquipment(item.id)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Details
                  </button>
                  <button
                    disabled={item.status !== 'available'}
                    onClick={() => setBookingTarget(item)}
                    className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                  >
                    Book
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {bookingTarget && (
        <BookingModal
          equipment={bookingTarget}
          onClose={() => setBookingTarget(null)}
          onBooked={(booking) => {
            setBookingTarget(null);
            setToast(`Booked ${booking.equipment_name || bookingTarget.name} successfully!`);
            onBookingCreated();
          }}
        />
      )}
    </div>
  );
}
