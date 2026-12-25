import React from 'react';

const STYLES: Record<string, string> = {
  available: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  returned: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  excellent: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  good: 'bg-teal-50 text-teal-700 ring-teal-200',
  resolved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',

  confirmed: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  in_repair: 'bg-indigo-50 text-indigo-700 ring-indigo-200',

  pending: 'bg-sky-50 text-sky-800 ring-sky-200',
  rejected: 'bg-rose-50 text-rose-700 ring-rose-200',

  checked_out: 'bg-amber-50 text-amber-800 ring-amber-200',
  minor_wear: 'bg-amber-50 text-amber-800 ring-amber-200',
  minor: 'bg-amber-50 text-amber-800 ring-amber-200',
  moderate: 'bg-orange-50 text-orange-800 ring-orange-200',

  overdue: 'bg-rose-100 text-rose-800 ring-rose-300 font-semibold',
  maintenance: 'bg-rose-50 text-rose-700 ring-rose-200',
  damaged: 'bg-rose-50 text-rose-700 ring-rose-200',
  severe: 'bg-rose-100 text-rose-800 ring-rose-300',
  open: 'bg-rose-50 text-rose-700 ring-rose-200',
  at_risk: 'bg-orange-100 text-orange-800 ring-orange-300 font-semibold',

  retired: 'bg-slate-100 text-slate-700 ring-slate-300',
  cancelled: 'bg-slate-100 text-slate-600 ring-slate-200',
  lost: 'bg-slate-800 text-white ring-slate-700',
};

const LABELS: Record<string, string> = {
  pending: 'Pending Approval',
  confirmed: 'Approved',
  rejected: 'Denied',
  checked_out: 'Checked Out',
  minor_wear: 'Minor Wear',
  in_repair: 'In Repair',
  at_risk: 'At Risk',
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const key = status.toLowerCase();
  const cls = STYLES[key] || 'bg-slate-100 text-slate-700 ring-slate-200';
  const text =
    label || LABELS[key] || key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap ${cls}`}
    >
      {text}
    </span>
  );
}
