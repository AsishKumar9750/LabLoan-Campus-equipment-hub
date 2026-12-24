import React, { useState } from 'react';
import { Wrench, X } from 'lucide-react';
import { apiRequest } from '../api/client';
import type { DamageSeverity, Equipment } from '../types';

interface DamageReportModalProps {
  equipmentList: Equipment[];
  onClose: () => void;
  onCreated: () => void;
}

export function DamageReportModal({ equipmentList, onClose, onCreated }: DamageReportModalProps) {
  const [equipmentId, setEquipmentId] = useState(equipmentList[0]?.id || '');
  const [severity, setSeverity] = useState<DamageSeverity>('moderate');
  const [description, setDescription] = useState('');
  const [quarantine, setQuarantine] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await apiRequest('/api/damage-reports', {
        method: 'POST',
        body: JSON.stringify({
          equipment_id: equipmentId,
          severity,
          description: description.trim(),
          quarantine: severity === 'minor' ? quarantine : undefined,
        }),
      });
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create report');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-start justify-between">
          <div className="flex items-center gap-2 text-amber-600">
            <Wrench className="h-5 w-5" />
            <h2 className="text-lg font-bold text-slate-900">Log Damage Report</h2>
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
            <label className="mb-1 block text-xs font-medium text-slate-700">Instrument</label>
            <select
              required
              value={equipmentId}
              onChange={(e) => setEquipmentId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {equipmentList.map((eq) => (
                <option key={eq.id} value={eq.id}>
                  {eq.asset_tag} — {eq.name} ({eq.department_code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Severity</label>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value as DamageSeverity)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="minor">Minor (keeps available unless quarantined)</option>
              <option value="moderate">Moderate (auto-quarantines to Maintenance)</option>
              <option value="severe">Severe (auto-quarantines to Maintenance)</option>
              <option value="lost">Lost (auto-retires instrument)</option>
            </select>
          </div>

          {severity === 'minor' && (
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={quarantine}
                onChange={(e) => setQuarantine(e.target.checked)}
                className="rounded border-slate-300"
              />
              Quarantine instrument to Maintenance anyway
            </label>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Description</label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What happened and what needs repair?"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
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
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
