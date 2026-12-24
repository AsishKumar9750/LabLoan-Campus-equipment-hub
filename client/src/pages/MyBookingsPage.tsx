import React, { useMemo, useState } from 'react';
import { AlertTriangle, CalendarCheck } from 'lucide-react';
import { apiRequest } from '../api/client';
import type { Booking } from '../types';
import { StatusBadge } from '../components/StatusBadge';

function formatRange(s: string, e: string): string {
  const opts: Intl.DateTimeFormatOptions = {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  };
  return `${new Date(s).toLocaleString(undefined, opts)} → ${new Date(e).toLocaleString(undefined, opts)}`;
}

interface MyBookingsPageProps {
  bookings: Booking[];
  loading: boolean;
  onSelectEquipment: (id: string) => void;
  onChanged: () => void;
}

export function MyBookingsPage({
  bookings,
  loading,
  onSelectEquipment,
  onChanged,
}: MyBookingsPageProps) {
  const [tab, setTab] = useState<'active' | 'overdue' | 'history'>('active');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (tab === 'active') {
      return bookings.filter((b) => b.status === 'confirmed' || b.status === 'checked_out');
    }
    if (tab === 'overdue') {
      return bookings.filter((b) => b.is_overdue);
    }
    return bookings.filter((b) => b.status === 'returned' || b.status === 'cancelled');
  }, [bookings, tab]);

  const handleCancel = async (id: string) => {
    setError(null);
    setBusyId(id);
    try {
      await apiRequest(`/api/bookings/${id}/cancel`, { method: 'POST' });
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel booking');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Bookings</h1>
        <p className="text-sm text-slate-500">
          Track confirmed reservations, active pickups, overdue warnings, and past returns.
        </p>
      </div>

      <div className="inline-flex rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200">
        {(['active', 'overdue', 'history'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-lg px-4 py-1.5 text-sm font-medium capitalize transition ${
              tab === t ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t}
            {t === 'overdue' && bookings.some((b) => b.is_overdue) && (
              <span className="ml-1.5 rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {bookings.filter((b) => b.is_overdue).length}
              </span>
            )}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 ring-1 ring-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-48 animate-pulse rounded-2xl bg-slate-200" />
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <CalendarCheck className="mx-auto mb-2 h-8 w-8 text-slate-300" />
          <p className="text-sm text-slate-500">No bookings in this view.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((b) => (
            <div
              key={b.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => onSelectEquipment(b.equipment_id)}
                    className="text-base font-bold text-slate-900 hover:text-indigo-600"
                  >
                    {b.equipment_name}
                  </button>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-600">
                    {b.asset_tag}
                  </span>
                  {b.is_overdue && (
                    <StatusBadge status="overdue" label={`Overdue (${b.overdue_hours}h)`} />
                  )}
                  {b.at_risk && <StatusBadge status="at_risk" />}
                  <StatusBadge status={b.status} />
                </div>
                <p className="mt-1 text-xs font-medium text-slate-700">
                  {formatRange(b.start_time, b.end_time)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {b.department_code} • {b.lab_name} ({b.lab_room}) — {b.purpose}
                </p>
                {b.at_risk && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-orange-700">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    This instrument is currently unavailable (maintenance/retired). Contact the lab
                    technician before pickup.
                  </p>
                )}
                {b.return_condition && (
                  <p className="mt-1 text-xs text-slate-500">
                    Returned condition: <span className="font-medium">{b.return_condition}</span>
                    {b.return_notes ? ` — ${b.return_notes}` : ''}
                  </p>
                )}
              </div>

              {b.status === 'confirmed' && (
                <button
                  disabled={busyId === b.id}
                  onClick={() => void handleCancel(b.id)}
                  className="shrink-0 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                >
                  {busyId === b.id ? 'Cancelling...' : 'Cancel Booking'}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
