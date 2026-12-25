import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CalendarCheck,
  Clock,
  Cpu,
  Pause,
  Play,
  RefreshCw,
  Wrench,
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
        <div className="h-8 w-48 animate-pulse rounded-lg bg-slate-200" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      </div>
    );
  }

  const { totals, department_breakdown, upcoming_bookings, overdue_items } = summary;
  const pendingCount = totals.pending_approvals ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome back, {user?.name.split(' ')[0]}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {user?.role === 'admin'
              ? 'Campus-wide inventory, approvals, bookings, damage, and overdue overview.'
              : user?.role === 'technician'
                ? `Lab technician overview (${user.department_name || 'All Departments'}).`
                : 'Browse instruments across departments and manage your lab bookings.'}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 lg:flex-nowrap lg:justify-end">
          {/* Live Status Bar */}
          <div className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-600 shadow-xs">
            <span className="relative flex h-2 w-2">
              {autoRefresh && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              )}
              <span
                className={`relative inline-flex h-2 w-2 rounded-full ${
                  autoRefresh ? 'bg-emerald-500' : 'bg-slate-400'
                }`}
              />
            </span>
            <span className="font-medium text-slate-700">
              {autoRefresh ? 'Live' : 'Paused'}
            </span>
            <span className="text-slate-400">·</span>
            <span className="tabular-nums text-slate-500">
              Updated {formatUpdatedAgo(lastUpdated, nowMs)}
            </span>

            {onToggleAutoRefresh && (
              <button
                type="button"
                onClick={onToggleAutoRefresh}
                className="ml-1 inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700 transition hover:bg-slate-100"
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
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-60"
              >
                <RefreshCw className={`h-3 w-3 ${isRefreshing ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            )}
          </div>

          <button
            onClick={() => onNavigate('catalog')}
            className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <Cpu className="h-4 w-4" />
            Browse Equipment
          </button>
        </div>
      </div>

      {/* Admin Pending Approvals Queue Banner */}
      {isAdmin && pendingCount > 0 && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <p className="text-sm font-semibold text-amber-950">
                {pendingCount} {pendingCount === 1 ? 'booking request' : 'booking requests'}{' '}
                awaiting your approval
              </p>
              <p className="text-xs text-amber-800">
                Technicians cannot check out instruments until an admin approves the request.
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigate('admin', { adminTab: 'approvals' })}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-700"
          >
            Review Approvals <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {overdue_items.length > 0 && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <div>
              <p className="text-sm font-semibold text-rose-900">
                {overdue_items.length} overdue {overdue_items.length === 1 ? 'item' : 'items'}{' '}
                {isStaff ? 'requiring follow-up' : 'in your bookings'}
              </p>
              <p className="text-xs text-rose-700">
                Items past their scheduled return time are automatically flagged and block
                overlapping pickups.
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigate(isStaff ? 'overdue' : 'my-bookings')}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
          >
            View Overdue <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Interactive KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigate('catalog')}
          className="group rounded-xl border border-slate-200 bg-white p-5 text-left transition hover:border-emerald-300 hover:shadow-sm"
        >
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-xs font-medium">Available gear</span>
            <Cpu className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="tabular-nums mt-2 text-3xl font-semibold tracking-tight text-slate-900">
            {totals.available}
          </p>
          <p className="mt-1 flex items-center justify-between text-xs text-slate-500">
            <span>
              of {totals.equipment} across {totals.departments} depts
            </span>
            <ArrowRight className="h-3.5 w-3.5 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-emerald-600" />
          </p>
        </button>

        {isAdmin ? (
          <button
            type="button"
            onClick={() => onNavigate('admin', { adminTab: 'approvals' })}
            className="group rounded-xl border border-slate-200 bg-white p-5 text-left transition hover:border-amber-300 hover:shadow-sm"
          >
            <div className="flex items-center justify-between text-slate-600">
              <span className="text-xs font-medium">Pending approvals</span>
              <Clock className="h-4 w-4 text-amber-600" />
            </div>
            <p
              className={`tabular-nums mt-2 text-3xl font-semibold tracking-tight ${
                pendingCount > 0 ? 'text-amber-600' : 'text-slate-900'
              }`}
            >
              {pendingCount}
            </p>
            <p className="mt-1 flex items-center justify-between text-xs text-slate-500">
              <span>{totals.confirmed_bookings} approved, {totals.checked_out_bookings} out</span>
              <ArrowRight className="h-3.5 w-3.5 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-amber-600" />
            </p>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onNavigate(isStaff ? 'tech-desk' : 'my-bookings')}
            className="group rounded-xl border border-slate-200 bg-white p-5 text-left transition hover:border-indigo-300 hover:shadow-sm"
          >
            <div className="flex items-center justify-between text-slate-600">
              <span className="text-xs font-medium">Active bookings</span>
              <CalendarCheck className="h-4 w-4 text-blue-700" />
            </div>
            <p className="tabular-nums mt-2 text-3xl font-semibold tracking-tight text-slate-900">
              {totals.active_bookings}
            </p>
            <p className="mt-1 flex items-center justify-between text-xs text-slate-500">
              <span>
                {totals.confirmed_bookings} approved, {totals.checked_out_bookings} out
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-indigo-600" />
            </p>
          </button>
        )}

        <button
          type="button"
          onClick={() => onNavigate(isStaff ? 'overdue' : 'my-bookings')}
          className="group rounded-xl border border-slate-200 bg-white p-5 text-left transition hover:border-rose-300 hover:shadow-sm"
        >
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-xs font-medium">Overdue loans</span>
            <AlertTriangle className="h-4 w-4 text-rose-600" />
          </div>
          <p className="tabular-nums mt-2 text-3xl font-semibold tracking-tight text-rose-600">
            {totals.overdue_bookings}
          </p>
          <p className="mt-1 flex items-center justify-between text-xs text-slate-500">
            <span>Past scheduled return time</span>
            <ArrowRight className="h-3.5 w-3.5 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-rose-600" />
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate(isStaff ? 'damage-reports' : 'catalog')}
          className="group rounded-xl border border-slate-200 bg-white p-5 text-left transition hover:border-amber-300 hover:shadow-sm"
        >
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-xs font-medium">Under maintenance</span>
            <Wrench className="h-4 w-4 text-amber-600" />
          </div>
          <p className="tabular-nums mt-2 text-3xl font-semibold tracking-tight text-slate-900">
            {totals.maintenance}
          </p>
          <p className="mt-1 flex items-center justify-between text-xs text-slate-500">
            <span>{totals.open_damage_reports} open damage reports</span>
            <ArrowRight className="h-3.5 w-3.5 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-amber-600" />
          </p>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Department Breakdown */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-indigo-600" />
              <h2 className="text-base font-semibold text-slate-900">Department Inventory</h2>
            </div>
            <button
              onClick={() => onNavigate('catalog')}
              className="text-xs font-medium text-blue-700 hover:text-blue-800 hover:underline"
            >
              Filter catalog
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="divide-x divide-slate-200/80 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <th className="whitespace-nowrap pb-2.5 pr-2.5">Department</th>
                  <th className="whitespace-nowrap px-2.5 pb-2.5">Availability</th>
                  <th className="whitespace-nowrap px-2 pb-2.5 text-center">Total</th>
                  <th className="whitespace-nowrap px-2 pb-2.5 text-center">Avail.</th>
                  <th className="whitespace-nowrap px-2 pb-2.5 text-center">Out</th>
                  <th className="whitespace-nowrap px-2 pb-2.5 text-center">Maint.</th>
                  <th className="whitespace-nowrap pb-2.5 pl-2 text-center">Overdue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {department_breakdown.map((d) => {
                  const pctAvailable = d.total > 0 ? Math.round((d.available / d.total) * 100) : 0;
                  const pctOut = d.total > 0 ? Math.round((d.checked_out / d.total) * 100) : 0;
                  const pctMaint = d.total > 0 ? Math.round((d.maintenance / d.total) * 100) : 0;
                  return (
                    <tr
                      key={d.department_id}
                      className="divide-x divide-slate-100 hover:bg-slate-50"
                    >
                      <td className="py-3 pr-2.5 font-medium text-slate-900">
                        <div className="flex items-center gap-2 whitespace-nowrap">
                          <span className="inline-flex w-10 shrink-0 justify-center rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700">
                            {d.code}
                          </span>
                          <span className="truncate text-[13px]">{d.name}</span>
                        </div>
                      </td>
                      <td className="w-28 min-w-[96px] px-2.5 py-3">
                        <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="bg-emerald-500 transition-all duration-300"
                            style={{ width: `${pctAvailable}%` }}
                            title={`${d.available} available`}
                          />
                          <div
                            className="bg-amber-400 transition-all duration-300"
                            style={{ width: `${pctOut}%` }}
                            title={`${d.checked_out} checked out`}
                          />
                          <div
                            className="bg-rose-400 transition-all duration-300"
                            style={{ width: `${pctMaint}%` }}
                            title={`${d.maintenance} maintenance`}
                          />
                        </div>
                        <span className="mt-1 block text-[10px] tabular-nums text-slate-500">
                          {pctAvailable}% ready
                        </span>
                      </td>
                      <td className="px-2 py-3 text-center tabular-nums text-slate-600">{d.total}</td>
                      <td className="px-2 py-3 text-center tabular-nums font-medium text-emerald-700">
                        {d.available}
                      </td>
                      <td className="px-2 py-3 text-center tabular-nums text-amber-700">
                        {d.checked_out}
                      </td>
                      <td className="px-2 py-3 text-center tabular-nums text-slate-600">
                        {d.maintenance}
                      </td>
                      <td className="py-3 pl-2 text-center">
                        {d.overdue > 0 ? (
                          <StatusBadge status="overdue" label={String(d.overdue)} />
                        ) : (
                          <span className="tabular-nums text-slate-400">0</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Upcoming bookings */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-4">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Upcoming & Active</h2>
            <button
              onClick={() => onNavigate(isStaff ? 'tech-desk' : 'my-bookings')}
              className="text-xs font-medium text-blue-700 hover:text-blue-800 hover:underline"
            >
              View all
            </button>
          </div>
          {upcoming_bookings.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">No active bookings right now.</p>
          ) : (
            <div className="space-y-3">
              {upcoming_bookings.slice(0, 5).map((b) => (
                <button
                  key={b.id}
                  onClick={() => onSelectEquipment(b.equipment_id)}
                  className="block w-full rounded-xl border border-slate-100 p-3 text-left transition hover:border-indigo-200 hover:bg-indigo-50/30"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {b.equipment_name}
                    </p>
                    <StatusBadge status={b.is_overdue ? 'overdue' : b.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {formatDateTime(b.start_time)} – {formatDateTime(b.end_time)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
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
