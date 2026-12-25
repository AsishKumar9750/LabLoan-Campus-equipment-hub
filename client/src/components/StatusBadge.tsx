import React from 'react';

const STYLES: Record<string, string> = {
  available: 'bg-emerald-50 text-emerald-800 border-emerald-300',
  returned: 'bg-emerald-50 text-emerald-800 border-emerald-300',
  excellent: 'bg-emerald-50 text-emerald-800 border-emerald-300',
  good: 'bg-teal-50 text-teal-800 border-teal-300',
  resolved: 'bg-emerald-50 text-emerald-800 border-emerald-300',

  confirmed: 'bg-blue-50 text-blue-800 border-blue-300',
  in_repair: 'bg-blue-50 text-blue-800 border-blue-300',

  pending: 'bg-sky-50 text-sky-900 border-sky-300',
  rejected: 'bg-red-50 text-red-800 border-red-300',

  checked_out: 'bg-amber-50 text-amber-900 border-amber-300',
  minor_wear: 'bg-amber-50 text-amber-900 border-amber-300',
  minor: 'bg-amber-50 text-amber-900 border-amber-300',
  moderate: 'bg-orange-50 text-orange-900 border-orange-300',

  overdue: 'bg-red-100 text-red-900 border-red-400 font-semibold',
  maintenance: 'bg-red-50 text-red-800 border-red-300',
  damaged: 'bg-red-50 text-red-800 border-red-300',
  severe: 'bg-red-100 text-red-900 border-red-400 font-semibold',
  open: 'bg-red-50 text-red-800 border-red-300',
  at_risk: 'bg-orange-100 text-orange-900 border-orange-400 font-semibold',

  retired: 'bg-[#e9e9e2] text-[#3f4643] border-[#c4c4ba]',
  cancelled: 'bg-[#f2f2ee] text-[#525956] border-[#d4d4cb]',
  lost: 'bg-[#18221e] text-[#f2f2ee] border-[#18221e]',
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
  const cls = STYLES[key] || 'bg-[#e9e9e2] text-[#161b19] border-[#c4c4ba]';
  const text =
    label || LABELS[key] || key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium leading-4 whitespace-nowrap ${cls}`}
    >
      {text}
    </span>
  );
}
