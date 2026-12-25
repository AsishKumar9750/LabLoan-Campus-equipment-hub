import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArrowLeft, Building2, Calendar, MapPin, Wrench } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { EquipmentDetail } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { BookingModal } from '../components/BookingModal';

function formatRange(startIso: string, endIso: string): string {
  const s = new Date(startIso);
  const e = new Date(endIso);
  return `${s.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })} → ${e.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`;
}

interface EquipmentDetailPageProps {
  equipmentId: string;
  refreshVersion?: number;
  onBack: () => void;
  onChanged: () => void;
}

export function EquipmentDetailPage({
  equipmentId,
  refreshVersion = 0,
  onBack,
  onChanged,
}: EquipmentDetailPageProps) {
  const { user } = useAuth();
  const isStaff = user?.role === 'technician' || user?.role === 'admin';
  const [detail, setDetail] = useState<EquipmentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(
    async ({ silent = false }: { silent?: boolean } = {}) => {
      if (!silent) {
        setLoading(true);
        setError(null);
      }
      try {
        const data = await apiRequest<{ equipment: EquipmentDetail }>(
          `/api/equipment/${equipmentId}`,
        );
        setDetail(data.equipment);
        if (!silent) setError(null);
      } catch (err) {
        if (!silent) {
          setError(err instanceof Error ? err.message : 'Failed to load equipment details');
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [equipmentId],
  );

  const prevRefreshVersionRef = useRef(refreshVersion);

  useEffect(() => {
    void load({ silent: false });
  }, [load]);

  useEffect(() => {
    if (refreshVersion !== prevRefreshVersionRef.current) {
      prevRefreshVersionRef.current = refreshVersion;
      void load({ silent: true });
    }
  }, [refreshVersion, load]);

  if (loading) {
    return <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />;
  }

  if (error || !detail) {
    return (
      <div className="space-y-4">
        <button onClick={onBack} className="inline-flex items-center gap-1.5 text-sm text-indigo-600">
          <ArrowLeft className="h-4 w-4" /> Back to Catalog
        </button>
        <div className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700 ring-1 ring-rose-200">
          {error || 'Instrument not found'}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Catalog
      </button>

      {toast && (
        <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 ring-1 ring-emerald-200">
          <span>{toast}</span>
          <button onClick={() => setToast(null)} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                {detail.asset_tag}
              </span>
              <StatusBadge status={detail.status} />
              <StatusBadge status={detail.condition} />
            </div>
            <h1 className="mt-3 text-2xl font-bold text-slate-900">{detail.name}</h1>
            <p className="mt-1 text-sm text-slate-500">
              {detail.category} • Model: {detail.model} • S/N: {detail.serial_number}
            </p>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-700">
              {detail.description}
            </p>
            <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-600">
              <span className="flex items-center gap-1.5">
                <Building2 className="h-4 w-4 text-slate-400" />
                {detail.department_code} — {detail.department_name}
              </span>
              <span className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-slate-400" />
                {detail.lab_name} (Room {detail.lab_room})
              </span>
            </div>
          </div>

          <button
            disabled={detail.status !== 'available'}
            onClick={() => setShowBookingModal(true)}
            className="shrink-0 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
          >
            {detail.status === 'available' ? 'Book This Instrument' : 'Unavailable'}
          </button>
        </div>

        {detail.active_issue_summary && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <p className="font-semibold">Status Notice</p>
              <p>{detail.active_issue_summary}</p>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Upcoming bookings / busy slots */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <Calendar className="h-4 w-4 text-indigo-600" />
            <h2 className="text-base font-semibold text-slate-900">
              {isStaff ? 'Active & Upcoming Bookings' : 'Reserved Time Slots'}
            </h2>
          </div>
          {detail.upcoming_bookings.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">
              No active reservations — wide open for booking!
            </p>
          ) : (
            <div className="space-y-2.5">
              {detail.upcoming_bookings.map((slot) => (
                <div
                  key={slot.id}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-800">
                      {formatRange(slot.start_time, slot.end_time)}
                    </span>
                    <div className="flex gap-1">
                      {slot.is_overdue && <StatusBadge status="overdue" />}
                      <StatusBadge status={slot.status} />
                      {slot.is_mine && (
                        <span className="rounded-full bg-indigo-100 px-2 py-0.5 font-medium text-indigo-700">
                          Yours
                        </span>
                      )}
                    </div>
                  </div>
                  {(isStaff || slot.is_mine) && slot.user_name && (
                    <p className="mt-1 text-slate-500">
                      {slot.user_name}
                      {slot.purpose ? ` — ${slot.purpose}` : ''}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Damage Reports (Staff only) */}
        {isStaff && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <Wrench className="h-4 w-4 text-amber-600" />
              <h2 className="text-base font-semibold text-slate-900">Open Damage Reports</h2>
            </div>
            {!detail.open_damage_reports || detail.open_damage_reports.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">
                No open damage reports on this instrument.
              </p>
            ) : (
              <div className="space-y-2.5">
                {detail.open_damage_reports.map((r) => (
                  <div key={r.id} className="rounded-xl border border-rose-100 bg-rose-50/50 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <StatusBadge status={r.severity} />
                      <StatusBadge status={r.status} />
                    </div>
                    <p className="mt-2 text-xs text-slate-700">{r.description}</p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Reported by {r.reported_by_name} on{' '}
                      {new Date(r.created_at).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {showBookingModal && (
        <BookingModal
          equipment={detail}
          onClose={() => setShowBookingModal(false)}
          onBooked={() => {
            setShowBookingModal(false);
            setToast('Booking request submitted! It is now awaiting Admin approval.');
            void load({ silent: true });
            onChanged();
          }}
        />
      )}
    </div>
  );
}
