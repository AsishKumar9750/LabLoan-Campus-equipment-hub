import React, { useEffect, useState } from 'react';
import { AlertCircle, RefreshCw, X } from 'lucide-react';
import { apiRequest } from '../api/client';
import type { Booking } from '../types';

function toLocalInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const PRESETS = [
  { label: '+4 hours', hours: 4 },
  { label: '+1 day', hours: 24 },
  { label: '+2 days', hours: 48 },
  { label: '+3 days', hours: 72 },
  { label: '+7 days', hours: 168 },
];

interface ReissueModalProps {
  booking: Booking;
  onClose: () => void;
  onReissued: (message: string, updated: Booking) => void;
}

export function ReissueModal({ booking, onClose, onReissued }: ReissueModalProps) {
  const baseDate = () => {
    const now = new Date();
    const currentEnd = new Date(booking.end_time);
    return currentEnd.getTime() > now.getTime() ? currentEnd : now;
  };

  const [newEndTime, setNewEndTime] = useState(() => {
    const d = new Date(baseDate().getTime() + 24 * 60 * 60 * 1000);
    d.setMinutes(0, 0, 0);
    return toLocalInputValue(d);
  });
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const applyPreset = (hours: number) => {
    const d = new Date(baseDate().getTime() + hours * 60 * 60 * 1000);
    d.setMinutes(0, 0, 0);
    setNewEndTime(toLocalInputValue(d));
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedDate = new Date(newEndTime);
    if (Number.isNaN(parsedDate.getTime())) {
      setError('Please enter a valid return date and time.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ booking: Booking }>(`/api/bookings/${booking.id}/reissue`, {
        method: 'POST',
        body: JSON.stringify({
          new_end_time: parsedDate.toISOString(),
          notes: notes.trim() || undefined,
        }),
      });
      onReissued(
        `Reissued ${booking.equipment_name} to ${booking.user_name} until ${new Date(res.booking.end_time).toLocaleString()}.`,
        res.booking,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reissue equipment');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18221e]/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reissue-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-md bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h2
              id="reissue-modal-title"
              className="flex items-center gap-2 text-lg font-bold text-[#161b19]"
            >
              <RefreshCw className="h-5 w-5 shrink-0 text-[#c2410c]" />
              <span>Reissue {booking.equipment_name}</span>
            </h2>
            <p className="mt-1 text-xs text-[#525956]">
              {booking.user_name} • {booking.asset_tag}
              {booking.reissued_count ? ` • Reissued ×${booking.reissued_count}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reissue modal"
            className="rounded p-1 text-slate-400 hover:bg-[#e9e9e2] hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-4 rounded bg-[#f2f2ee] px-3 py-2.5 text-xs text-slate-600 ring-1 ring-slate-200/70">
          <span className="font-medium text-slate-800">Current due time:</span>{' '}
          {new Date(booking.end_time).toLocaleString()}
          {booking.is_overdue && (
            <span className="ml-2 rounded-full bg-rose-100 px-2 py-0.5 font-semibold text-rose-700">
              Overdue {booking.overdue_hours}h
            </span>
          )}
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <span className="mb-1.5 block text-xs font-medium text-slate-700">Quick extend</span>
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p.hours}
                  type="button"
                  onClick={() => applyPreset(p.hours)}
                  className="rounded border border-orange-300 bg-orange-50/60 px-2.5 py-1 text-xs font-medium text-[#9a3412] transition hover:bg-orange-100"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="reissue-new-end"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              New Return Date & Time
            </label>
            <input
              id="reissue-new-end"
              required
              type="datetime-local"
              value={newEndTime}
              onChange={(e) => setNewEndTime(e.target.value)}
              className="w-full rounded border border-[#c4c4ba] px-3 py-2 text-sm focus:border-[#c2410c] focus:outline-none focus:ring-2 focus:ring-[#c2410c]/20"
            />
          </div>

          <div>
            <label htmlFor="reissue-notes" className="mb-1 block text-xs font-medium text-slate-700">
              Reason / Technician Notes (optional)
            </label>
            <textarea
              id="reissue-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Approved lab extension for final demo"
              className="w-full rounded border border-[#c4c4ba] px-3 py-2 text-sm focus:border-[#c2410c] focus:outline-none focus:ring-2 focus:ring-[#c2410c]/20"
            />
          </div>

          <p className="text-[11px] text-[#525956]">
            Reissuing automatically clears the overdue flag and checks for overlapping bookings up
            to the new return time (max 14 days from now).
          </p>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700 ring-1 ring-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded border border-[#c4c4ba] px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#f2f2ee]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded bg-[#c2410c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#9a3412] disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${submitting ? 'animate-spin' : ''}`} />
              {submitting ? 'Reissuing...' : 'Confirm Reissue'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
