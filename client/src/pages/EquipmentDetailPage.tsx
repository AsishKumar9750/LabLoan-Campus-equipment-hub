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
    return <div className="h-64 animate-pulse rounded-md border border-[#d4d4cb] bg-white" />;
  }

  if (error || !detail) {
    return (
      <div className="space-y-4">
        <button onClick={onBack} className="inline-flex items-center gap-1.5 text-sm text-[#c2410c] hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to Catalog
        </button>
        <div className="rounded-md border border-red-300 bg-red-50 p-4 text-sm text-red-900">
          {error || 'Instrument not found'}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#525956] hover:text-[#c2410c]"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Catalog
      </button>

      {toast && (
        <div className="flex items-center justify-between rounded-md border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-900">
          <span>{toast}</span>
          <button onClick={() => setToast(null)} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      <div className="rounded-md border border-[#d4d4cb] bg-white p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded border border-[#c4c4ba] bg-[#e9e9e2] px-2 py-0.5 font-mono text-xs font-semibold text-[#161b19]">
                {detail.asset_tag}
              </span>
              <StatusBadge status={detail.status} />
              <StatusBadge status={detail.condition} />
            </div>
            <h1 className="mt-3 text-xl font-bold tracking-tight text-[#161b19]">{detail.name}</h1>
            <p className="mt-1 font-mono text-xs text-[#525956]">
              {detail.category} • Model: {detail.model} • S/N: {detail.serial_number}
            </p>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#3e4441]">
              {detail.description}
            </p>
            <div className="mt-4 flex flex-wrap gap-4 text-xs text-[#525956]">
              <span className="flex items-center gap-1.5">
                <Building2 className="h-4 w-4 text-[#6e7470]" />
                <span className="font-mono font-semibold text-[#161b19]">
                  {detail.department_code}
                </span>{' '}
                — {detail.department_name}
              </span>
              <span className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#6e7470]" />
                {detail.lab_name} (Room{' '}
                <span className="font-mono text-[#161b19]">{detail.lab_room}</span>)
              </span>
            </div>
          </div>

          <button
            disabled={detail.status !== 'available'}
            onClick={() => setShowBookingModal(true)}
            className="shrink-0 rounded bg-[#c2410c] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#9a3412] disabled:cursor-not-allowed disabled:bg-[#e9e9e2] disabled:text-[#525956]"
          >
            {detail.status === 'available' ? 'Book This Instrument' : 'Unavailable'}
          </button>
        </div>

        {detail.active_issue_summary && (
          <div className="mt-5 flex items-start gap-2.5 rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" />
            <div>
              <p className="font-semibold">Status Notice</p>
              <p>{detail.active_issue_summary}</p>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="overflow-hidden rounded-md border border-[#d4d4cb] bg-white">
          <div className="flex items-center gap-2 border-b border-[#d4d4cb] bg-[#e9e9e2] px-4 py-2.5">
            <Calendar className="h-4 w-4 text-[#161b19]" />
            <h2 className="text-sm font-semibold text-[#161b19]">
              {isStaff ? 'Active & Upcoming Bookings' : 'Reserved Time Slots'}
            </h2>
          </div>
          {detail.upcoming_bookings.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-[#525956]">
              No active reservations — wide open for booking!
            </p>
          ) : (
            <div className="divide-y divide-[#e5e5dd]">
              {detail.upcoming_bookings.map((slot) => (
                <div key={slot.id} className="px-4 py-3 text-xs hover:bg-[#f7f7f3]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-[#161b19]">
                      {formatRange(slot.start_time, slot.end_time)}
                    </span>
                    <div className="flex gap-1">
                      {slot.is_overdue && <StatusBadge status="overdue" />}
                      <StatusBadge status={slot.status} />
                      {slot.is_mine && (
                        <span className="rounded border border-blue-300 bg-blue-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-blue-800">
                          Yours
                        </span>
                      )}
                    </div>
                  </div>
                  {(isStaff || slot.is_mine) && slot.user_name && (
                    <p className="mt-1 text-[#525956]">
                      {slot.user_name}
                      {slot.purpose ? ` — ${slot.purpose}` : ''}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {isStaff && (
          <div className="overflow-hidden rounded-md border border-[#d4d4cb] bg-white">
            <div className="flex items-center gap-2 border-b border-[#d4d4cb] bg-[#e9e9e2] px-4 py-2.5">
              <Wrench className="h-4 w-4 text-amber-800" />
              <h2 className="text-sm font-semibold text-[#161b19]">Open Damage Reports</h2>
            </div>
            {!detail.open_damage_reports || detail.open_damage_reports.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-[#525956]">
                No open damage reports on this instrument.
              </p>
            ) : (
              <div className="divide-y divide-[#e5e5dd]">
                {detail.open_damage_reports.map((r) => (
                  <div key={r.id} className="bg-red-50/30 px-4 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <StatusBadge status={r.severity} />
                      <StatusBadge status={r.status} />
                    </div>
                    <p className="mt-2 text-xs text-[#161b19]">{r.description}</p>
                    <p className="mt-1 font-mono text-[11px] text-[#525956]">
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
