import React, { useMemo, useState } from 'react';
import { ClipboardCheck, Clock, RefreshCw } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { Booking } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { ReturnModal } from '../components/ReturnModal';
import { ReissueModal } from '../components/ReissueModal';

interface TechnicianDeskPageProps {
  bookings: Booking[];
  loading: boolean;
  onChanged: () => void;
}

export function TechnicianDeskPage({ bookings, loading, onChanged }: TechnicianDeskPageProps) {
  const { user } = useAuth();
  const [returnTarget, setReturnTarget] = useState<Booking | null>(null);
  const [reissueTarget, setReissueTarget] = useState<Booking | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const confirmed = useMemo(() => bookings.filter((b) => b.status === 'confirmed'), [bookings]);
  const pending = useMemo(() => bookings.filter((b) => b.status === 'pending'), [bookings]);
  const checkedOut = useMemo(() => bookings.filter((b) => b.status === 'checked_out'), [bookings]);

  const handleCheckout = async (bookingId: string) => {
    setError(null);
    setMessage(null);
    setBusyId(bookingId);
    try {
      const res = await apiRequest<{ booking: Booking }>(`/api/bookings/${bookingId}/checkout`, {
        method: 'POST',
      });
      setMessage(`Checked out ${res.booking.equipment_name} to ${res.booking.user_name}.`);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Technician Desk</h1>
        <p className="text-sm text-slate-500">
          Process approved pickups and returns, inspect condition, and quarantine damaged gear.{' '}
          <span className="font-medium text-indigo-700">
            Scope:{' '}
            {user?.role === 'admin' ? 'All Departments' : user?.department_name || 'All Departments'}
          </span>
        </p>
      </div>

      {message && (
        <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 ring-1 ring-emerald-200">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-56 animate-pulse rounded-2xl bg-slate-200" />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Left column: Approved pickups + Awaiting admin approval */}
          <div className="space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                  <ClipboardCheck className="h-4 w-4 text-indigo-600" />
                  Approved — Ready to Issue
                </h2>
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                  {confirmed.length}
                </span>
              </div>
              {confirmed.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-400">
                  No approved pickups waiting.
                </p>
              ) : (
                <div className="space-y-3">
                  {confirmed.map((b) => (
                    <div key={b.id} className="rounded-xl border border-slate-100 p-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-slate-900">{b.equipment_name}</p>
                          <p className="text-xs text-slate-500">
                            {b.asset_tag} • {b.department_code} {b.lab_name}
                          </p>
                        </div>
                        {b.at_risk ? (
                          <StatusBadge status="at_risk" />
                        ) : (
                          <StatusBadge status="confirmed" />
                        )}
                      </div>
                      <p className="mt-2 text-xs text-slate-700">
                        <span className="font-medium">{b.user_name}</span> ({b.user_email})
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {new Date(b.start_time).toLocaleString()} →{' '}
                        {new Date(b.end_time).toLocaleString()}
                      </p>
                      <div className="mt-3 flex justify-end">
                        <button
                          disabled={busyId === b.id || b.at_risk}
                          onClick={() => void handleCheckout(b.id)}
                          className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                        >
                          {b.at_risk
                            ? 'Blocked (Unavailable)'
                            : busyId === b.id
                              ? 'Checking Out...'
                              : 'Check Out'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-amber-200 bg-amber-50/30 p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                  <Clock className="h-4 w-4 text-amber-600" />
                  Awaiting Admin Approval
                </h2>
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                  {pending.length}
                </span>
              </div>
              {pending.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-400">
                  No requests awaiting admin approval.
                </p>
              ) : (
                <div className="space-y-3">
                  {pending.map((b) => (
                    <div
                      key={b.id}
                      className="rounded-xl border border-amber-200/80 bg-white p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-slate-900">{b.equipment_name}</p>
                          <p className="text-xs text-slate-500">
                            {b.asset_tag} • {b.department_code} {b.lab_name}
                          </p>
                        </div>
                        <StatusBadge status="pending" />
                      </div>
                      <p className="mt-2 text-xs text-slate-700">
                        <span className="font-medium">{b.user_name}</span> ({b.user_email})
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {new Date(b.start_time).toLocaleString()} →{' '}
                        {new Date(b.end_time).toLocaleString()}
                      </p>
                      <div className="mt-3 flex justify-end">
                        <button
                          disabled
                          className="cursor-not-allowed rounded-lg bg-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-500"
                        >
                          Awaiting Admin Approval
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Currently out */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Currently Checked Out</h2>
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                {checkedOut.length}
              </span>
            </div>
            {checkedOut.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">
                No items currently loaned out.
              </p>
            ) : (
              <div className="space-y-3">
                {checkedOut.map((b) => (
                  <div
                    key={b.id}
                    className={`rounded-xl border p-3.5 ${
                      b.is_overdue ? 'border-rose-200 bg-rose-50/40' : 'border-slate-100'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900">{b.equipment_name}</p>
                        <p className="text-xs text-slate-500">
                          {b.asset_tag} • {b.department_code} {b.lab_name}
                        </p>
                      </div>
                      {b.is_overdue ? (
                        <StatusBadge status="overdue" label={`Overdue ${b.overdue_hours}h`} />
                      ) : (
                        <StatusBadge status="checked_out" />
                      )}
                    </div>
                    <p className="mt-2 text-xs text-slate-700">
                      <span className="font-medium">{b.user_name}</span> ({b.user_email})
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Due: {new Date(b.end_time).toLocaleString()}
                      {b.reissued_count ? (
                        <span className="ml-2 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 ring-1 ring-indigo-200">
                          Reissued ×{b.reissued_count}
                        </span>
                      ) : null}
                    </p>
                    <div className="mt-3 flex justify-end gap-2">
                      <button
                        onClick={() => setReissueTarget(b)}
                        className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                      >
                        <RefreshCw className="h-3 w-3" />
                        Reissue
                      </button>
                      <button
                        onClick={() => setReturnTarget(b)}
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        Process Return
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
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
