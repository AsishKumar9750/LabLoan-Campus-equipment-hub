import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { apiRequest } from '../api/client';
import type { Booking, DamageSeverity } from '../types';

interface ReturnModalProps {
  booking: Booking;
  onClose: () => void;
  onReturned: (message: string) => void;
}

export function ReturnModal({ booking, onClose, onReturned }: ReturnModalProps) {
  const [condition, setCondition] = useState<'good' | 'minor_wear' | 'damaged' | 'lost'>('good');
  const [severity, setSeverity] = useState<DamageSeverity>('moderate');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const payload: Record<string, string> = {
        return_condition: condition,
        return_notes: notes.trim(),
      };
      if (condition === 'damaged') payload.severity = severity;
      if (condition === 'lost') payload.severity = 'lost';

      await apiRequest(`/api/bookings/${booking.id}/return`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      const msg =
        condition === 'damaged'
          ? `Returned & quarantined: damage report logged for ${booking.equipment_name}.`
          : condition === 'lost'
            ? `Marked LOST & retired: ${booking.equipment_name}.`
            : `Return recorded for ${booking.equipment_name}.`;
      onReturned(msg);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process return');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
              <span className="text-xs font-semibold uppercase tracking-wider">Process Return</span>
            </div>
            <h2 className="mt-1 text-lg font-bold text-slate-900">{booking.equipment_name}</h2>
            <p className="text-xs text-slate-500">
              Borrower: {booking.user_name} ({booking.asset_tag})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Return Condition
            </label>
            <select
              value={condition}
              onChange={(e) => setCondition(e.target.value as typeof condition)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            >
              <option value="good">Good — ready for next booking</option>
              <option value="minor_wear">Minor Wear — usable</option>
              <option value="damaged">Damaged — quarantine to Maintenance</option>
              <option value="lost">Lost — retire instrument</option>
            </select>
          </div>

          {condition === 'damaged' && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Damage Severity
              </label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as DamageSeverity)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                <option value="minor">Minor</option>
                <option value="moderate">Moderate</option>
                <option value="severe">Severe</option>
              </select>
            </div>
          )}

          {(condition === 'damaged' || condition === 'lost') && (
            <div className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-900 ring-1 ring-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>
                {condition === 'damaged'
                  ? 'A damage report will be opened and this instrument will move to Maintenance, blocking new bookings until resolved.'
                  : 'A lost-item report will be opened and this instrument will be Retired.'}
              </span>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Condition Notes {condition === 'damaged' || condition === 'lost' ? '*' : '(optional)'}
            </label>
            <textarea
              rows={3}
              required={condition === 'damaged' || condition === 'lost'}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Describe scratches, missing cables, calibration issues, etc."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 ring-1 ring-rose-200">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting ? 'Saving...' : 'Complete Return'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
