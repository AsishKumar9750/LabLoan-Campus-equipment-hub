import React, { useMemo, useState } from 'react';
import { CheckCircle2, RefreshCw } from 'lucide-react';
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
    <div className="space-y-5">
      <div className="border-b border-[#d4d4cb] pb-4">
        <h1 className="text-xl font-bold tracking-tight text-[#161b19]">Overdue Items</h1>
        <p className="mt-0.5 text-sm text-[#525956]">
          Process overdue returns or reissue/extend loans with automatic conflict checking.
        </p>
      </div>

      {/* Ruled summary strip */}
      {!loading && overdue.length > 0 && (
        <div className="grid grid-cols-1 divide-y divide-[#d4d4cb] overflow-hidden rounded-md border border-[#d4d4cb] bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="bg-red-50/60 px-4 py-3">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-red-900">
              Total Overdue
            </span>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-red-950">
              {overdue.length}
            </p>
          </div>
          <div className="bg-amber-50/60 px-4 py-3">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-amber-900">
              Longest overdue
            </span>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-amber-950">
              {longestHours} hrs
            </p>
          </div>
          <div className="px-4 py-3">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-[#525956]">
              Affected departments
            </span>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#161b19]">
              {affectedDepts}
            </p>
          </div>
        </div>
      )}

      {message && (
        <div className="flex items-center justify-between gap-3 rounded-md border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-900">
          <span>{message}</span>
          <button onClick={() => setMessage(null)} className="shrink-0 text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <div className="h-48 animate-pulse rounded-md border border-[#d4d4cb] bg-white" />
      ) : overdue.length === 0 ? (
        <div className="rounded-md border border-emerald-300 bg-emerald-50/60 p-10 text-center">
          <CheckCircle2 className="mx-auto mb-2 h-7 w-7 text-emerald-700" />
          <p className="text-sm font-semibold text-emerald-950">All clear! Zero overdue items.</p>
          <p className="mt-1 text-xs text-emerald-800">
            Every checked-out instrument is within its scheduled return window.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-md border border-red-300 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-red-200 bg-red-50 text-[11px] font-semibold uppercase tracking-wide text-red-900">
                <tr>
                  <th className="px-4 py-2.5">Instrument</th>
                  <th className="px-4 py-2.5">Department / Lab</th>
                  <th className="px-4 py-2.5">Borrower</th>
                  <th className="px-4 py-2.5">Due Time</th>
                  <th className="px-4 py-2.5">Overdue By</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5e5dd]">
                {overdue.map((b) => (
                  <tr key={b.id} className="hover:bg-red-50/25">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#161b19]">{b.equipment_name}</p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span className="rounded border border-[#c4c4ba] bg-[#e9e9e2] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#161b19]">
                          {b.asset_tag}
                        </span>
                        {b.reissued_count ? (
                          <span className="rounded border border-blue-300 bg-blue-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-blue-800">
                            Reissued ×{b.reissued_count}
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#525956]">
                      <span className="font-mono font-semibold text-[#161b19]">
                        {b.department_code}
                      </span>{' '}
                      • {b.lab_name} (<span className="font-mono">{b.lab_room}</span>)
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-medium text-[#161b19]">{b.user_name}</p>
                      <p className="text-[#525956]">{b.user_email}</p>
                      {b.student_id && (
                        <p className="font-mono text-[11px] text-[#525956]">{b.student_id}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#525956]">
                      {new Date(b.end_time).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status="overdue" label={`${b.overdue_hours} hrs`} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        <button
                          onClick={() => setReissueTarget(b)}
                          className="inline-flex items-center gap-1 rounded border border-blue-300 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-800 transition-colors hover:bg-blue-100"
                        >
                          <RefreshCw className="h-3 w-3" />
                          Reissue
                        </button>
                        <button
                          onClick={() => setReturnTarget(b)}
                          className="inline-flex items-center gap-1 rounded bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-emerald-800"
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
