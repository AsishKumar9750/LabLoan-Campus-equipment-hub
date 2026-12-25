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
    <div className="space-y-5">
      <div className="border-b border-[#d4d4cb] pb-4">
        <h1 className="text-xl font-bold tracking-tight text-[#161b19]">Technician Desk</h1>
        <p className="mt-0.5 text-sm text-[#525956]">
          Process approved pickups and returns, inspect condition, and quarantine damaged gear.{' '}
          <span className="font-mono text-xs font-semibold text-[#161b19]">
            Scope:{' '}
            {user?.role === 'admin' ? 'All Departments' : user?.department_name || 'All Departments'}
          </span>
        </p>
      </div>

      {message && (
        <div className="rounded-md border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-900">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-md border border-red-300 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-900">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-56 animate-pulse rounded-md border border-[#d4d4cb] bg-white" />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="space-y-5">
            <section className="overflow-hidden rounded-md border border-[#d4d4cb] bg-white">
              <div className="flex items-center justify-between border-b border-[#d4d4cb] bg-[#e9e9e2] px-4 py-2.5">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-[#161b19]">
                  <ClipboardCheck className="h-4 w-4 text-blue-700" />
                  Approved — Ready to Issue
                </h2>
                <span className="rounded border border-[#c4c4ba] bg-white px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#161b19]">
                  {confirmed.length}
                </span>
              </div>
              {confirmed.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-[#525956]">
                  No approved pickups waiting.
                </p>
              ) : (
                <div className="divide-y divide-[#e5e5dd]">
                  {confirmed.map((b) => (
                    <div key={b.id} className="p-4 hover:bg-[#f7f7f3]">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-[#161b19]">{b.equipment_name}</p>
                          <p className="mt-0.5 font-mono text-[11px] text-[#525956]">
                            {b.asset_tag} • {b.department_code} {b.lab_name}
                          </p>
                        </div>
                        {b.at_risk ? (
                          <StatusBadge status="at_risk" />
                        ) : (
                          <StatusBadge status="confirmed" />
                        )}
                      </div>
                      <p className="mt-2 text-xs text-[#161b19]">
                        <span className="font-medium">{b.user_name}</span>{' '}
                        <span className="text-[#525956]">({b.user_email})</span>
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-[#525956]">
                        {new Date(b.start_time).toLocaleString()} →{' '}
                        {new Date(b.end_time).toLocaleString()}
                      </p>
                      <div className="mt-3 flex justify-end">
                        <button
                          disabled={busyId === b.id || b.at_risk}
                          onClick={() => void handleCheckout(b.id)}
                          className="rounded bg-[#c2410c] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#9a3412] disabled:cursor-not-allowed disabled:bg-[#e9e9e2] disabled:text-[#525956]"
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

            <section className="overflow-hidden rounded-md border border-amber-300 bg-white">
              <div className="flex items-center justify-between border-b border-amber-300 bg-amber-50 px-4 py-2.5">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-amber-950">
                  <Clock className="h-4 w-4 text-amber-800" />
                  Awaiting Admin Approval
                </h2>
                <span className="rounded border border-amber-300 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-amber-900">
                  {pending.length}
                </span>
              </div>
              {pending.length === 0 ? (
                <p className="px-4 py-6 text-center text-sm text-[#525956]">
                  No requests awaiting admin approval.
                </p>
              ) : (
                <div className="divide-y divide-[#e5e5dd]">
                  {pending.map((b) => (
                    <div key={b.id} className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-[#161b19]">{b.equipment_name}</p>
                          <p className="mt-0.5 font-mono text-[11px] text-[#525956]">
                            {b.asset_tag} • {b.department_code} {b.lab_name}
                          </p>
                        </div>
                        <StatusBadge status="pending" />
                      </div>
                      <p className="mt-2 text-xs text-[#161b19]">
                        <span className="font-medium">{b.user_name}</span>{' '}
                        <span className="text-[#525956]">({b.user_email})</span>
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-[#525956]">
                        {new Date(b.start_time).toLocaleString()} →{' '}
                        {new Date(b.end_time).toLocaleString()}
                      </p>
                      <div className="mt-3 flex justify-end">
                        <button
                          disabled
                          className="cursor-not-allowed rounded border border-[#d4d4cb] bg-[#e9e9e2] px-3 py-1.5 text-xs font-semibold text-[#525956]"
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

          <section className="overflow-hidden rounded-md border border-[#d4d4cb] bg-white">
            <div className="flex items-center justify-between border-b border-[#d4d4cb] bg-[#e9e9e2] px-4 py-2.5">
              <h2 className="text-sm font-semibold text-[#161b19]">Currently Checked Out</h2>
              <span className="rounded border border-[#c4c4ba] bg-white px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#161b19]">
                {checkedOut.length}
              </span>
            </div>
            {checkedOut.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-[#525956]">
                No items currently loaned out.
              </p>
            ) : (
              <div className="divide-y divide-[#e5e5dd]">
                {checkedOut.map((b) => (
                  <div
                    key={b.id}
                    className={`p-4 ${b.is_overdue ? 'bg-red-50/40' : 'hover:bg-[#f7f7f3]'}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#161b19]">{b.equipment_name}</p>
                        <p className="mt-0.5 font-mono text-[11px] text-[#525956]">
                          {b.asset_tag} • {b.department_code} {b.lab_name}
                        </p>
                      </div>
                      {b.is_overdue ? (
                        <StatusBadge status="overdue" label={`Overdue ${b.overdue_hours}h`} />
                      ) : (
                        <StatusBadge status="checked_out" />
                      )}
                    </div>
                    <p className="mt-2 text-xs text-[#161b19]">
                      <span className="font-medium">{b.user_name}</span>{' '}
                      <span className="text-[#525956]">({b.user_email})</span>
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-[#525956]">
                      Due: {new Date(b.end_time).toLocaleString()}
                      {b.reissued_count ? (
                        <span className="ml-2 rounded border border-blue-300 bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-800">
                          Reissued ×{b.reissued_count}
                        </span>
                      ) : null}
                    </p>
                    <div className="mt-3 flex justify-end gap-2">
                      <button
                        onClick={() => setReissueTarget(b)}
                        className="inline-flex items-center gap-1 rounded border border-blue-300 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-100"
                      >
                        <RefreshCw className="h-3 w-3" />
                        Reissue
                      </button>
                      <button
                        onClick={() => setReturnTarget(b)}
                        className="rounded bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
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
