import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Clock,
  Cpu,
  Pause,
  Play,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { DashboardSummary } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import type { NavPage } from '../components/Layout';
import type { AdminTab } from './AdminConsolePage';

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatUpdatedAgo(date: Date | null, nowMs: number): string {
  if (!date) return 'Never';
  const diffSec = Math.max(0, Math.floor((nowMs - date.getTime()) / 1000));
  if (diffSec < 5) return 'just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

interface DashboardPageProps {
  summary: DashboardSummary | null;
  loading: boolean;
  autoRefresh?: boolean;
  onToggleAutoRefresh?: () => void;
  isRefreshing?: boolean;
  lastUpdated?: Date | null;
  onRefresh?: () => void;
  onNavigate: (page: NavPage, options?: { adminTab?: AdminTab }) => void;
  onSelectEquipment: (id: string) => void;
}

export function DashboardPage({
  summary,
  loading,
  autoRefresh = true,
  onToggleAutoRefresh,
  isRefreshing = false,
  lastUpdated = null,
  onRefresh,
  onNavigate,
  onSelectEquipment,
}: DashboardPageProps) {
  const { user } = useAuth();
  const isStaff = user?.role === 'technician' || user?.role === 'admin';
  const isAdmin = user?.role === 'admin';
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 5000);
    return () => window.clearInterval(id);
  }, []);

  if (loading || !summary) {
    return (
      <div className="space-y-4">
        <div className="h-7 w-48 animate-pulse rounded bg-[#e9e9e2]" />
        <div className="h-24 animate-pulse rounded-md border border-[#d4d4cb] bg-white" />
        <div className="h-64 animate-pulse rounded-md border border-[#d4d4cb] bg-white" />
      </div>
    );
  }

  const { totals, department_breakdown, upcoming_bookings, overdue_items } = summary;
  const pendingCount = totals.pending_approvals ?? 0;

  return (
    <div className="space-y-5">
      {/* Header row */}
      <div className="flex flex-col justify-between gap-3 border-b border-[#d4d4cb] pb-4 lg:flex-row lg:items-end">
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-[#161b19]">
            Welcome back, {user?.name.split(' ')[0]}
          </h1>
          <p className="mt-0.5 text-sm text-[#525956]">
            {user?.role === 'admin'
              ? 'Campus-wide inventory, approvals, bookings, damage, and overdue overview.'
              : user?.role === 'technician'
                ? `Lab technician overview (${user.department_name || 'All Departments'}).`
                : 'Browse instruments across departments and manage your lab bookings.'}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 lg:flex-nowrap">
          <div className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[#d4d4cb] bg-white px-2.5 py-1.5 text-xs text-[#525956]">
            <span
              className={`h-2 w-2 rounded-full ${
                autoRefresh ? 'bg-emerald-600' : 'bg-[#949a96]'
              }`}
              aria-hidden="true"
            />
            <span className="font-medium text-[#161b19]">{autoRefresh ? 'Live' : 'Paused'}</span>
            <span className="text-[#a3a8a3]">·</span>
            <span className="font-mono text-[11px] tabular-nums text-[#525956]">
              {formatUpdatedAgo(lastUpdated, nowMs)}
            </span>

            {onToggleAutoRefresh && (
              <button
                type="button"
                onClick={onToggleAutoRefresh}
                className="ml-1 inline-flex items-center gap-1 rounded border border-[#d4d4cb] bg-[#f2f2ee] px-1.5 py-0.5 text-[11px] font-medium text-[#161b19] transition-colors hover:bg-[#e9e9e2]"
                title={autoRefresh ? 'Pause auto-refresh' : 'Resume auto-refresh'}
              >
                {autoRefresh ? (
                  <>
                    <Pause className="h-3 w-3" /> Pause
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3" /> Resume
                  </>
                )}
              </button>
            )}

            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={isRefreshing}
                aria-label="Refresh dashboard"
                className="inline-flex items-center gap-1 rounded border border-[#d4d4cb] bg-[#f2f2ee] px-1.5 py-0.5 text-[11px] font-medium text-[#161b19] transition-colors hover:bg-[#e9e9e2] disabled:opacity-60"
              >
                <RefreshCw className={`h-3 w-3 ${isRefreshing ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            )}
          </div>

          <button
            onClick={() => onNavigate('catalog')}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded bg-[#c2410c] px-3.5 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-[#9a3412]"
          >
            <Cpu className="h-4 w-4" />
            Browse Equipment
          </button>
        </div>
      </div>

      {/* Action banners */}
      {isAdmin && pendingCount > 0 && (
        <div className="flex flex-col justify-between gap-3 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" />
            <div>
              <p className="text-sm font-semibold text-amber-950">
                {pendingCount} {pendingCount === 1 ? 'booking request' : 'booking requests'}{' '}
                awaiting your approval
              </p>
              <p className="text-xs text-amber-900">
                Technicians cannot check out instruments until an admin approves the request.
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigate('admin', { adminTab: 'approvals' })}
            className="inline-flex shrink-0 items-center gap-1.5 rounded bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-amber-800"
          >
            Review Approvals <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {overdue_items.length > 0 && (
        <div className="flex flex-col justify-between gap-3 rounded-md border border-red-300 bg-red-50 px-4 py-3 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-800" />
            <div>
              <p className="text-sm font-semibold text-red-950">
                {overdue_items.length} overdue {overdue_items.length === 1 ? 'item' : 'items'}{' '}
                {isStaff ? 'requiring follow-up' : 'in your bookings'}
              </p>
              <p className="text-xs text-red-900">
                Items past their scheduled return time are flagged and block overlapping pickups.
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigate(isStaff ? 'overdue' : 'my-bookings')}
            className="inline-flex shrink-0 items-center gap-1 rounded bg-red-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-800"
          >
            View Overdue <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Ruled 4-column Status Ledger Bar */}
      <div className="grid grid-cols-2 divide-y divide-[#d4d4cb] overflow-hidden rounded-md border border-[#d4d4cb] bg-white lg:grid-cols-4 lg:divide-x lg:divide-y-0">
        <button
          type="button"
          onClick={() => onNavigate('catalog')}
          className="group flex flex-col justify-between p-4 text-left transition-colors hover:bg-[#f7f7f3]"
        >
          <span className="text-[11px] font-semibold uppercase tracking-wide text-[#525956]">
            Available gear
          </span>
          <p className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold tabular-nums text-[#161b19]">
              {totals.available}
            </span>
            <span className="text-xs text-[#525956]">/ {totals.equipment} total</span>
          </p>
          <span className="mt-1 text-xs text-emerald-800 group-hover:underline">
            {totals.departments} depts stocked →
          </span>
        </button>

        {isAdmin ? (
          <button
            type="button"
            onClick={() => onNavigate('admin', { adminTab: 'approvals' })}
            className="group flex flex-col justify-between border-l border-[#d4d4cb] p-4 text-left transition-colors hover:bg-[#f7f7f3] lg:border-l-0"
          >
            <span className="text-[11px] font-semibold uppercase tracking-wide text-[#525956]">
              Pending approvals
            </span>
            <p className="mt-1.5 flex items-baseline gap-2">
              <span
                className={`font-mono text-2xl font-bold tabular-nums ${
                  pendingCount > 0 ? 'text-amber-700' : 'text-[#161b19]'
                }`}
              >
                {pendingCount}
              </span>
              <span className="text-xs text-[#525956]">
                {totals.confirmed_bookings} approved
              </span>
            </p>
            <span className="mt-1 text-xs text-[#525956] group-hover:text-[#c2410c] group-hover:underline">
              Open queue →
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onNavigate(isStaff ? 'tech-desk' : 'my-bookings')}
            className="group flex flex-col justify-between border-l border-[#d4d4cb] p-4 text-left transition-colors hover:bg-[#f7f7f3] lg:border-l-0"
          >
            <span className="text-[11px] font-semibold uppercase tracking-wide text-[#525956]">
              Active bookings
            </span>
            <p className="mt-1.5 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-bold tabular-nums text-[#161b19]">
                {totals.active_bookings}
              </span>
              <span className="text-xs text-[#525956]">
                {totals.checked_out_bookings} out
              </span>
            </p>
            <span className="mt-1 text-xs text-[#525956] group-hover:text-[#c2410c] group-hover:underline">
              {totals.confirmed_bookings} approved →
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => onNavigate(isStaff ? 'overdue' : 'my-bookings')}
          className="group flex flex-col justify-between p-4 text-left transition-colors hover:bg-[#f7f7f3]"
        >
          <span className="text-[11px] font-semibold uppercase tracking-wide text-[#525956]">
            Overdue loans
          </span>
          <p className="mt-1.5 flex items-baseline gap-2">
            <span
              className={`font-mono text-2xl font-bold tabular-nums ${
                totals.overdue_bookings > 0 ? 'text-red-700' : 'text-[#161b19]'
              }`}
            >
              {totals.overdue_bookings}
            </span>
            <span className="text-xs text-[#525956]">past return</span>
          </p>
          <span className="mt-1 text-xs text-[#525956] group-hover:text-red-800 group-hover:underline">
            Review overdue →
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate(isStaff ? 'damage-reports' : 'catalog')}
          className="group flex flex-col justify-between border-l border-[#d4d4cb] p-4 text-left transition-colors hover:bg-[#f7f7f3] lg:border-l-0"
        >
          <span className="text-[11px] font-semibold uppercase tracking-wide text-[#525956]">
            Maintenance
          </span>
          <p className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold tabular-nums text-[#161b19]">
              {totals.maintenance}
            </span>
            <span className="text-xs text-[#525956]">
              {totals.open_damage_reports} open reports
            </span>
          </p>
          <span className="mt-1 text-xs text-[#525956] group-hover:text-[#c2410c] group-hover:underline">
            Inspect queue →
          </span>
        </button>
      </div>

      {/* Main split ledger */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="overflow-hidden rounded-md border border-[#d4d4cb] bg-white xl:col-span-8">
          <div className="flex items-center justify-between border-b border-[#d4d4cb] bg-[#e9e9e2] px-4 py-2.5">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-[#161b19]" />
              <h2 className="text-sm font-semibold text-[#161b19]">Department Inventory</h2>
            </div>
            <button
              onClick={() => onNavigate('catalog')}
              className="text-xs font-medium text-[#c2410c] hover:underline"
            >
              Filter catalog
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="divide-x divide-[#e5e5dd] border-b border-[#d4d4cb] bg-[#f7f7f3] text-[11px] font-semibold uppercase tracking-wide text-[#525956]">
                  <th className="whitespace-nowrap px-4 py-2">Department</th>
                  <th className="whitespace-nowrap px-3 py-2">Readiness</th>
                  <th className="whitespace-nowrap px-2.5 py-2 text-center">Total</th>
                  <th className="whitespace-nowrap px-2.5 py-2 text-center">Avail.</th>
                  <th className="whitespace-nowrap px-2.5 py-2 text-center">Out</th>
                  <th className="whitespace-nowrap px-2.5 py-2 text-center">Maint.</th>
                  <th className="whitespace-nowrap px-3 py-2 text-center">Overdue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5e5dd]">
                {department_breakdown.map((d) => {
                  const pctAvailable = d.total > 0 ? Math.round((d.available / d.total) * 100) : 0;
                  const pctOut = d.total > 0 ? Math.round((d.checked_out / d.total) * 100) : 0;
                  const pctMaint = d.total > 0 ? Math.round((d.maintenance / d.total) * 100) : 0;
                  return (
                    <tr
                      key={d.department_id}
                      className="divide-x divide-[#e5e5dd] hover:bg-[#f7f7f3]"
                    >
                      <td className="px-4 py-2.5 font-medium text-[#161b19]">
                        <div className="flex items-center gap-2 whitespace-nowrap">
                          <span className="inline-flex w-11 shrink-0 justify-center rounded border border-[#c4c4ba] bg-[#e9e9e2] px-1 py-0.5 font-mono text-[10px] font-semibold text-[#161b19]">
                            {d.code}
                          </span>
                          <span className="truncate text-[13px]">{d.name}</span>
                        </div>
                      </td>
                      <td className="w-28 min-w-[96px] px-3 py-2.5">
                        <div className="flex h-2 w-full overflow-hidden bg-[#e9e9e2]">
                          <div
                            className="bg-emerald-600"
                            style={{ width: `${pctAvailable}%` }}
                            title={`${d.available} available`}
                          />
                          <div
                            className="bg-amber-500"
                            style={{ width: `${pctOut}%` }}
                            title={`${d.checked_out} checked out`}
                          />
                          <div
                            className="bg-red-500"
                            style={{ width: `${pctMaint}%` }}
                            title={`${d.maintenance} maintenance`}
                          />
                        </div>
                        <span className="mt-1 block font-mono text-[10px] tabular-nums text-[#525956]">
                          {pctAvailable}% ready
                        </span>
                      </td>
                      <td className="px-2.5 py-2.5 text-center font-mono text-xs tabular-nums text-[#525956]">
                        {d.total}
                      </td>
                      <td className="px-2.5 py-2.5 text-center font-mono text-xs font-semibold tabular-nums text-emerald-800">
                        {d.available}
                      </td>
                      <td className="px-2.5 py-2.5 text-center font-mono text-xs tabular-nums text-amber-800">
                        {d.checked_out}
                      </td>
                      <td className="px-2.5 py-2.5 text-center font-mono text-xs tabular-nums text-[#525956]">
                        {d.maintenance}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        {d.overdue > 0 ? (
                          <StatusBadge status="overdue" label={String(d.overdue)} />
                        ) : (
                          <span className="font-mono text-xs tabular-nums text-[#525956]">0</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="overflow-hidden rounded-md border border-[#d4d4cb] bg-white xl:col-span-4">
          <div className="flex items-center justify-between border-b border-[#d4d4cb] bg-[#e9e9e2] px-4 py-2.5">
            <h2 className="text-sm font-semibold text-[#161b19]">Upcoming & Active</h2>
            <button
              onClick={() => onNavigate(isStaff ? 'tech-desk' : 'my-bookings')}
              className="text-xs font-medium text-[#c2410c] hover:underline"
            >
              View all
            </button>
          </div>
          {upcoming_bookings.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-[#525956]">
              No active bookings right now.
            </p>
          ) : (
            <div className="divide-y divide-[#e5e5dd]">
              {upcoming_bookings.slice(0, 6).map((b) => (
                <button
                  key={b.id}
                  onClick={() => onSelectEquipment(b.equipment_id)}
                  className="block w-full px-4 py-3 text-left transition-colors hover:bg-[#f7f7f3]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate text-[13px] font-semibold text-[#161b19]">
                      {b.equipment_name}
                    </p>
                    <StatusBadge status={b.is_overdue ? 'overdue' : b.status} />
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-[#525956]">
                    {formatDateTime(b.start_time)} – {formatDateTime(b.end_time)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#525956]">
                    {b.department_code} • {b.lab_name}
                    {isStaff && b.user_name ? ` • ${b.user_name}` : ''}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
