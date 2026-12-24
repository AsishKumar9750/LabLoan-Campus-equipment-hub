import React, { useMemo, useState } from 'react';
import { Plus, Wrench } from 'lucide-react';
import { apiRequest } from '../api/client';
import type { DamageReport, Equipment } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { DamageReportModal } from '../components/DamageReportModal';

interface DamageReportsPageProps {
  reports: DamageReport[];
  equipment: Equipment[];
  loading: boolean;
  onChanged: () => void;
}

export function DamageReportsPage({
  reports,
  equipment,
  loading,
  onChanged,
}: DamageReportsPageProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'in_repair' | 'resolved'>('all');
  const [showCreate, setShowCreate] = useState(false);
  const [resolving, setResolving] = useState<DamageReport | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [restoreEquipment, setRestoreEquipment] = useState(true);
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(
    () => (statusFilter === 'all' ? reports : reports.filter((r) => r.status === statusFilter)),
    [reports, statusFilter],
  );

  const updateStatus = async (report: DamageReport, status: 'in_repair' | 'resolved') => {
    setError(null);
    setMessage(null);
    setSubmittingId(report.id);
    try {
      await apiRequest(`/api/damage-reports/${report.id}`, {
        method: 'PATCH',
        body: JSON.stringify(
          status === 'resolved'
            ? {
                status: 'resolved',
                resolution_notes: resolutionNotes.trim() || 'Repaired and inspected.',
                restore_equipment: restoreEquipment,
                restored_condition: 'good',
              }
            : { status: 'in_repair' },
        ),
      });
      setResolving(null);
      setResolutionNotes('');
      setMessage(
        status === 'resolved'
          ? `Resolved damage report for ${report.equipment_name}.`
          : `Moved ${report.equipment_name} report to In Repair.`,
      );
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update report');
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Damage Reports</h1>
          <p className="text-sm text-slate-500">
            Track damaged or lost instruments, quarantine status, and repair resolutions.
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" /> Log Damage Report
        </button>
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

      <div className="inline-flex rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200">
        {(['all', 'open', 'in_repair', 'resolved'] as const).map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-medium capitalize transition ${
              statusFilter === s ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            {s.replace('_', ' ')}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="h-48 animate-pulse rounded-2xl bg-slate-200" />
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Wrench className="mx-auto mb-2 h-8 w-8 text-slate-300" />
          <p className="text-sm text-slate-500">No damage reports found.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((r) => (
            <div
              key={r.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-start"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-bold text-slate-900">{r.equipment_name}</span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-600">
                    {r.asset_tag}
                  </span>
                  <StatusBadge status={r.severity} />
                  <StatusBadge status={r.status} />
                </div>
                <p className="mt-2 text-sm text-slate-700">{r.description}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {r.department_code} • {r.lab_name} • Reported by {r.reported_by_name} on{' '}
                  {new Date(r.created_at).toLocaleDateString()}
                </p>
                {r.resolution_notes && (
                  <p className="mt-2 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs text-emerald-800">
                    Resolution: {r.resolution_notes}
                  </p>
                )}
              </div>

              {r.status !== 'resolved' && (
                <div className="flex shrink-0 gap-2">
                  {r.status === 'open' && (
                    <button
                      disabled={submittingId === r.id}
                      onClick={() => void updateStatus(r, 'in_repair')}
                      className="rounded-lg border border-indigo-200 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
                    >
                      Mark In Repair
                    </button>
                  )}
                  <button
                    disabled={submittingId === r.id}
                    onClick={() => {
                      setResolving(r);
                      setResolutionNotes('');
                      setRestoreEquipment(true);
                    }}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    Resolve
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <DamageReportModal
          equipmentList={equipment}
          onClose={() => setShowCreate(false)}
          onCreated={() => {
            setShowCreate(false);
            setMessage('Damage report submitted.');
            onChanged();
          }}
        />
      )}

      {resolving && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">Resolve Damage Report</h2>
            <p className="mt-1 text-xs text-slate-500">
              {resolving.equipment_name} ({resolving.asset_tag})
            </p>
            <textarea
              rows={3}
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
              placeholder="Parts replaced, tested & calibrated..."
              className="mt-4 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <label className="mt-3 flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={restoreEquipment}
                onChange={(e) => setRestoreEquipment(e.target.checked)}
                className="rounded border-slate-300"
              />
              Restore instrument to Available (if no other severe/moderate open reports remain)
            </label>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => {
                  setResolving(null);
                  setResolutionNotes('');
                }}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700"
              >
                Cancel
              </button>
              <button
                disabled={submittingId === resolving.id}
                onClick={() => void updateStatus(resolving, 'resolved')}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {submittingId === resolving.id ? 'Resolving...' : 'Confirm Resolution'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
