import React, { useMemo, useState } from 'react';
import { AlertTriangle, Building2, CheckCircle2, Clock, RefreshCw } from 'lucide-react';
import type { Booking } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { ReturnModal } from '../components/ReturnModal';
import { ReissueModal } from '../components/ReissueModal';

interface OverduePageProps {
  bookings: Booking[];
  loading?: boolean;
  onChanged: () => void;
}

export function OverduePage({ bookings, loading = false, onChanged }: OverduePageProps) {
  const overdue = useMemo(() => bookings.filter((b) => b.is_overdue), [bookings]);
  const [returnTarget, setReturnTarget] = useState<Booking | null>(null);
  const [reissueTarget, setReissueTarget] = useState<Booking | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const longestHours = useMemo(
    () => (overdue.length ? Math.max(...overdue.map((b) => b.overdue_hours)) : 0),
    [overdue],
  );
  const affectedDepts = useMemo(
    () => new Set(overdue.map((b) => b.department_code).filter(Boolean)).size,
    [overdue],
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Overdue Items</h1>
        <p className="text-sm text-slate-500">
          Process overdue returns or reissue/extend loans with automatic conflict checking.
        </p>
      </div>

      {/* Summary KPI strip */}
      {!loading && overdue.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-rose-700">
              <span>Total Overdue</span>
              <AlertTriangle className="h-4 w-4" />
            </div>
            <p className="mt-2 text-2xl font-bold text-rose-900">{overdue.length}</p>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-amber-800">
              <span>Longest Overdue</span>
              <Clock className="h-4 w-4" />
            </div>
            <p className="mt-2 text-2xl font-bold text-amber-950">{longestHours} hrs</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
              <span>Affected Depts</span>
              <Building2 className="h-4 w-4" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{affectedDepts}</p>
          </div>
        </div>
      )}

      {message && (
        <div className="flex items-center justify-between gap-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 ring-1 ring-emerald-200">
          <span>{message}</span>
          <button onClick={() => setMessage(null)} className="shrink-0 text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <div className="h-48 animate-pulse rounded-2xl bg-slate-200" />
      ) : overdue.length === 0 ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-12 text-center">
          <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-emerald-500" />
          <p className="text-sm font-semibold text-emerald-900">All clear! Zero overdue items.</p>
          <p className="mt-1 text-xs text-emerald-700">
            Every checked-out instrument is within its scheduled return window.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-rose-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-rose-50 text-xs font-semibold uppercase tracking-wider text-rose-800">
                <tr>
                  <th className="px-4 py-3">Instrument</th>
                  <th className="px-4 py-3">Department / Lab</th>
                  <th className="px-4 py-3">Borrower</th>
                  <th className="px-4 py-3">Due Time</th>
                  <th className="px-4 py-3">Overdue By</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {overdue.map((b) => (
                  <tr key={b.id} className="hover:bg-rose-50/20">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900">{b.equipment_name}</p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-xs text-slate-500">{b.asset_tag}</span>
                        {b.reissued_count ? (
                          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 ring-1 ring-indigo-200">
                            Reissued ×{b.reissued_count}
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      <span className="font-semibold">{b.department_code}</span> • {b.lab_name} (
                      {b.lab_room})
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="font-medium text-slate-900">{b.user_name}</p>
                      <p className="text-slate-500">{b.user_email}</p>
                      {b.student_id && <p className="text-[11px] text-slate-500">{b.student_id}</p>}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {new Date(b.end_time).toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status="overdue" label={`${b.overdue_hours} hrs`} />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-2">
                        <button
                          onClick={() => setReissueTarget(b)}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                        >
                          <RefreshCw className="h-3 w-3" />
                          Reissue
                        </button>
                        <button
                          onClick={() => setReturnTarget(b)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          Return
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {reissueTarget && (
        <ReissueModal
          booking={reissueTarget}
          onClose={() => setReissueTarget(null)}
          onReissued={(msg) => {
            setReissueTarget(null);
            setMessage(msg);
            onChanged();
          }}
        />
      )}

      {returnTarget && (
        <ReturnModal
          booking={returnTarget}
          onClose={() => setReturnTarget(null)}
          onReturned={(msg) => {
            setReturnTarget(null);
            setMessage(msg);
            onChanged();
          }}
        />
      )}
    </div>
  );
}
