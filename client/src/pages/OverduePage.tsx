import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { Booking } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { ReturnModal } from '../components/ReturnModal';

interface OverduePageProps {
  bookings: Booking[];
  loading?: boolean;
  onChanged: () => void;
}

export function OverduePage({ bookings, loading = false, onChanged }: OverduePageProps) {
  const overdue = bookings.filter((b) => b.is_overdue);
  const [returnTarget, setReturnTarget] = useState<Booking | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Overdue Items</h1>
        <p className="text-sm text-slate-500">
          Dynamically flagged equipment that is checked out past its scheduled return time.
        </p>
      </div>

      {message && (
        <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 ring-1 ring-emerald-200">
          {message}
        </div>
      )}

      {loading ? (
        <div className="h-48 animate-pulse rounded-2xl bg-slate-200" />
      ) : overdue.length === 0 ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-12 text-center">
          <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-emerald-500" />
          <p className="text-sm font-semibold text-emerald-900">All clear! Zero overdue items.</p>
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
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {overdue.map((b) => (
                  <tr key={b.id} className="hover:bg-rose-50/20">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900">{b.equipment_name}</p>
                      <p className="font-mono text-xs text-slate-500">{b.asset_tag}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      <span className="font-semibold">{b.department_code}</span> • {b.lab_name} (
                      {b.lab_room})
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="font-medium text-slate-900">{b.user_name}</p>
                      <p className="text-slate-500">{b.user_email}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {new Date(b.end_time).toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status="overdue" label={`${b.overdue_hours} hrs`} />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        onClick={() => setReturnTarget(b)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <AlertTriangle className="h-3 w-3" />
                        Process Return
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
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
