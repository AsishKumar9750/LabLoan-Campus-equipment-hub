import React, { useMemo, useState } from 'react';
import { AlertTriangle, CalendarCheck, Check, X } from 'lucide-react';
import { apiRequest } from '../api/client';
import type { Booking } from '../types';
import { StatusBadge } from '../components/StatusBadge';

type BookingTab = 'pending' | 'active' | 'overdue' | 'denied' | 'history';

function formatRange(s: string, e: string): string {
  const opts: Intl.DateTimeFormatOptions = {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  };
  return `${new Date(s).toLocaleString(undefined, opts)} → ${new Date(e).toLocaleString(undefined, opts)}`;
}

function BookingStepper({ status }: { status: Booking['status'] }) {
  if (status === 'rejected') {
    return (
      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700 ring-1 ring-emerald-200">
          <Check className="h-3 w-3" /> Requested
        </span>
        <span className="text-slate-300">→</span>
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-rose-700 ring-1 ring-rose-200">
          <X className="h-3 w-3" /> Denied
        </span>
      </div>
    );
  }

  if (status === 'cancelled') {
    return (
      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-slate-600 ring-1 ring-slate-200">
          Requested
        </span>
        <span className="text-slate-300">→</span>
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-slate-600 ring-1 ring-slate-200">
          Cancelled
        </span>
      </div>
    );
  }

  const steps = [
    { key: 'requested', label: 'Requested' },
    { key: 'approved', label: 'Admin Approved' },
    { key: 'issued', label: 'Issued' },
    { key: 'returned', label: 'Returned' },
  ];

  const activeIdx =
    status === 'pending' ? 0 : status === 'confirmed' ? 1 : status === 'checked_out' ? 2 : 3;

  return (
    <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
      {steps.map((step, idx) => {
        const done = idx <= activeIdx;
        const isCurrent = idx === activeIdx;
        return (
          <React.Fragment key={step.key}>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 ring-1 ring-inset ${
                isCurrent
                  ? status === 'pending'
                    ? 'bg-sky-50 text-sky-800 ring-sky-200'
                    : 'bg-indigo-50 text-indigo-700 ring-indigo-200'
                  : done
                    ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                    : 'bg-slate-50 text-slate-400 ring-slate-200'
              }`}
            >
              {done && idx < activeIdx && <Check className="h-3 w-3" />}
              {step.label}
            </span>
            {idx < steps.length - 1 && <span className="text-slate-300">→</span>}
          </React.Fragment>
        );
      })}
    </div>
  );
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
  const [tab, setTab] = useState<BookingTab>('active');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pendingCount = useMemo(
    () => bookings.filter((b) => b.status === 'pending').length,
    [bookings],
  );
  const overdueCount = useMemo(() => bookings.filter((b) => b.is_overdue).length, [bookings]);
  const deniedCount = useMemo(
    () => bookings.filter((b) => b.status === 'rejected').length,
    [bookings],
  );

  const filtered = useMemo(() => {
    if (tab === 'pending') {
      return bookings.filter((b) => b.status === 'pending');
    }
    if (tab === 'active') {
      return bookings.filter((b) => b.status === 'confirmed' || b.status === 'checked_out');
    }
    if (tab === 'overdue') {
      return bookings.filter((b) => b.is_overdue);
    }
    if (tab === 'denied') {
      return bookings.filter((b) => b.status === 'rejected');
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
          Track pending approval requests, approved reservations, active pickups, overdue warnings,
          and past returns.
        </p>
      </div>

      <div className="inline-flex flex-wrap rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200">
        {(['pending', 'active', 'overdue', 'denied', 'history'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-lg px-4 py-1.5 text-sm font-medium capitalize transition ${
              tab === t ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t}
            {t === 'pending' && pendingCount > 0 && (
              <span className="ml-1.5 rounded-full bg-sky-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {pendingCount}
              </span>
            )}
            {t === 'overdue' && overdueCount > 0 && (
              <span className="ml-1.5 rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {overdueCount}
              </span>
            )}
            {t === 'denied' && deniedCount > 0 && (
              <span className="ml-1.5 rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                {deniedCount}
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
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-start"
            >
              <div className="min-w-0 flex-1">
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

                <BookingStepper status={b.status} />

                {b.status === 'rejected' && b.rejection_reason && (
                  <p className="mt-2 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 ring-1 ring-rose-200/80">
                    Denial reason: {b.rejection_reason}
                  </p>
                )}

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

              {(b.status === 'pending' || b.status === 'confirmed') && (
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
