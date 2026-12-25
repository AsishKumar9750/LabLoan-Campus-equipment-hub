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
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-2 border-b border-[#d4d4cb] pb-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#161b19]">Equipment Catalog</h1>
          <p className="mt-0.5 text-sm text-[#525956]">
            Search and book lab instruments across all college departments.
          </p>
        </div>
        <span className="font-mono text-xs tabular-nums text-[#525956]">
          {filtered.length} / {equipment.length} items
        </span>
      </div>

      {toast && (
        <div className="flex items-center justify-between rounded-md border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-900">
          <span>{toast}</span>
          <button onClick={() => setToast(null)} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Flat hairline filter bar */}
      <div className="grid grid-cols-1 gap-2.5 rounded-md border border-[#d4d4cb] bg-white p-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[#525956]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Raspberry Pi, LiDAR, camera, tag..."
            className="w-full rounded border border-[#c4c4ba] bg-[#f7f7f3] py-1.5 pl-8 pr-3 text-sm text-[#161b19] placeholder:text-[#6e7470] focus:border-[#c2410c] focus:bg-white focus:outline-none"
          />
        </div>

        <select
          value={departmentId}
          onChange={(e) => {
            setDepartmentId(e.target.value);
            setLabId('');
          }}
          aria-label="Filter by department"
          className="rounded border border-[#c4c4ba] bg-white px-2.5 py-1.5 text-sm text-[#161b19] focus:border-[#c2410c] focus:outline-none"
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
          className="rounded border border-[#c4c4ba] bg-white px-2.5 py-1.5 text-sm text-[#161b19] focus:border-[#c2410c] focus:outline-none"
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
            className="rounded border border-[#c4c4ba] bg-white px-2 py-1.5 text-sm text-[#161b19] focus:border-[#c2410c] focus:outline-none"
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
            className="rounded border border-[#c4c4ba] bg-white px-2 py-1.5 text-sm text-[#161b19] focus:border-[#c2410c] focus:outline-none"
          >
            <option value="">Status</option>
            <option value="available">Available</option>
            <option value="maintenance">Maintenance</option>
            <option value="retired">Retired</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-44 animate-pulse rounded-md border border-[#d4d4cb] bg-white" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-md border border-dashed border-[#b9b9ae] bg-white p-12 text-center">
          <p className="text-sm font-medium text-[#161b19]">No instruments match your filters.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setDepartmentId('');
              setLabId('');
              setCategory('');
              setStatus('');
            }}
            className="mt-3 rounded border border-[#c4c4ba] bg-[#f2f2ee] px-3 py-1.5 text-xs font-medium text-[#161b19] hover:bg-[#e9e9e2]"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-md border border-[#d4d4cb] bg-white p-4 transition-colors hover:border-[#9e9e93]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded border border-[#c4c4ba] bg-[#e9e9e2] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#161b19]">
                    {item.asset_tag}
                  </span>
                  <div className="flex flex-wrap justify-end gap-1">
                    {item.is_currently_overdue && <StatusBadge status="overdue" />}
                    <StatusBadge status={item.status} />
                  </div>
                </div>

                <button
                  onClick={() => onSelectEquipment(item.id)}
                  className="mt-2.5 block text-left text-[15px] font-bold text-[#161b19] hover:text-[#c2410c]"
                >
                  {item.name}
                </button>
                <p className="mt-0.5 text-xs text-[#525956]">
                  {item.category} • {item.model}
                </p>
                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#3e4441]">
                  {item.description}
                </p>

                <div className="mt-3 space-y-1 text-xs text-[#525956]">
                  <p className="flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5 shrink-0 text-[#6e7470]" />
                    <span className="font-mono text-[11px] font-semibold text-[#161b19]">
                      {item.department_code}
                    </span>
                    <span>— {item.department_name}</span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#6e7470]" />
                    <span>
                      {item.lab_name}{' '}
                      <span className="font-mono text-[11px]">({item.lab_room})</span>
                    </span>
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#e5e5dd] pt-3">
                <StatusBadge status={item.condition} />
                <div className="flex gap-1.5">
                  <button
                    onClick={() => onSelectEquipment(item.id)}
                    className="rounded border border-[#c4c4ba] bg-white px-2.5 py-1 text-xs font-medium text-[#161b19] hover:bg-[#f2f2ee]"
                  >
                    Details
                  </button>
                  <button
                    disabled={item.status !== 'available'}
                    onClick={() => setBookingTarget(item)}
                    className="rounded bg-[#c2410c] px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-[#9a3412] disabled:cursor-not-allowed disabled:bg-[#e9e9e2] disabled:text-[#525956]"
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
