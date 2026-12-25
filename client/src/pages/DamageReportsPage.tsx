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
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 border-b border-[#d4d4cb] pb-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#161b19]">Damage Reports</h1>
          <p className="mt-0.5 text-sm text-[#525956]">
            Track damaged or lost instruments, quarantine status, and repair resolutions.
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center justify-center gap-1.5 rounded bg-[#c2410c] px-3.5 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-[#9a3412]"
        >
          <Plus className="h-4 w-4" /> Log Damage Report
        </button>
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

      <div className="inline-flex rounded border border-[#d4d4cb] bg-white p-0.5">
        {(['all', 'open', 'in_repair', 'resolved'] as const).map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`rounded px-3 py-1 text-xs font-medium capitalize transition-colors ${
              statusFilter === s
                ? 'bg-[#18221e] text-white'
                : 'text-[#525956] hover:bg-[#f2f2ee] hover:text-[#161b19]'
            }`}
          >
            {s.replace('_', ' ')}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="h-48 animate-pulse rounded-md border border-[#d4d4cb] bg-white" />
      ) : filtered.length === 0 ? (
        <div className="rounded-md border border-dashed border-[#b9b9ae] bg-white p-10 text-center">
          <Wrench className="mx-auto mb-2 h-7 w-7 text-[#949a96]" />
          <p className="text-sm text-[#525956]">No damage reports found.</p>
        </div>
      ) : (
        <div className="divide-y divide-[#d4d4cb] overflow-hidden rounded-md border border-[#d4d4cb] bg-white">
          {filtered.map((r) => (
            <div
              key={r.id}
              className="flex flex-col justify-between gap-4 p-4 hover:bg-[#f7f7f3] sm:flex-row sm:items-start"
            >
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[15px] font-bold text-[#161b19]">{r.equipment_name}</span>
                  <span className="rounded border border-[#c4c4ba] bg-[#e9e9e2] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#161b19]">
                    {r.asset_tag}
                  </span>
                  <StatusBadge status={r.severity} />
                  <StatusBadge status={r.status} />
                </div>
                <p className="mt-2 text-sm text-[#3e4441]">{r.description}</p>
                <p className="mt-1 font-mono text-[11px] text-[#525956]">
                  {r.department_code} • {r.lab_name} • Reported by {r.reported_by_name} on{' '}
                  {new Date(r.created_at).toLocaleDateString()}
                </p>
                {r.resolution_notes && (
                  <p className="mt-2 rounded border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs text-emerald-900">
                    Resolution: {r.resolution_notes}
                  </p>
                )}
              </div>

              {r.status !== 'resolved' && (
                <div className="flex shrink-0 gap-1.5">
                  {r.status === 'open' && (
                    <button
                      disabled={submittingId === r.id}
                      onClick={() => void updateStatus(r, 'in_repair')}
                      className="rounded border border-blue-300 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-800 hover:bg-blue-100 disabled:opacity-50"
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
                    className="rounded bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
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
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#18221e]/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-md border border-[#d4d4cb] bg-white p-5 shadow-xl">
            <h2 className="text-base font-bold text-[#161b19]">Resolve Damage Report</h2>
            <p className="mt-1 font-mono text-xs text-[#525956]">
              {resolving.equipment_name} ({resolving.asset_tag})
            </p>
            <textarea
              rows={3}
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
              placeholder="Parts replaced, tested & calibrated..."
              className="mt-3 w-full rounded border border-[#c4c4ba] bg-[#f7f7f3] px-3 py-2 text-sm text-[#161b19] focus:border-[#c2410c] focus:bg-white focus:outline-none"
            />
            <label className="mt-3 flex items-center gap-2 text-xs text-[#3e4441]">
              <input
                type="checkbox"
                checked={restoreEquipment}
                onChange={(e) => setRestoreEquipment(e.target.checked)}
                className="rounded border-[#c4c4ba]"
              />
              Restore instrument to Available (if no other severe/moderate open reports remain)
            </label>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => {
                  setResolving(null);
                  setResolutionNotes('');
                }}
                className="rounded border border-[#c4c4ba] bg-white px-3.5 py-1.5 text-xs font-medium text-[#161b19] hover:bg-[#f2f2ee]"
              >
                Cancel
              </button>
              <button
                disabled={submittingId === resolving.id}
                onClick={() => void updateStatus(resolving, 'resolved')}
                className="rounded bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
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
