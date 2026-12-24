import React from 'react';
import { AlertTriangle, ArrowRight, Building2, CalendarCheck, Cpu, Wrench } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { DashboardSummary } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import type { NavPage } from '../components/Layout';

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

interface DashboardPageProps {
  summary: DashboardSummary | null;
  loading: boolean;
  onNavigate: (page: NavPage) => void;
  onSelectEquipment: (id: string) => void;
}

export function DashboardPage({
  summary,
  loading,
  onNavigate,
  onSelectEquipment,
}: DashboardPageProps) {
  const { user } = useAuth();
  const isStaff = user?.role === 'technician' || user?.role === 'admin';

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

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome back, {user?.name.split(' ')[0]}
          </h1>
          <p className="text-sm text-slate-500">
            {user?.role === 'admin'
              ? 'Campus-wide inventory, bookings, damage, and overdue overview.'
              : user?.role === 'technician'
                ? `Lab technician overview (${user.department_name || 'All Departments'}).`
                : 'Browse instruments across departments and manage your lab bookings.'}
          </p>
        </div>
        <button
          onClick={() => onNavigate('catalog')}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <Cpu className="h-4 w-4" />
          Browse Equipment
        </button>
      </div>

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

      {/* KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-xs font-medium">Available gear</span>
            <Cpu className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="tabular-nums mt-2 text-3xl font-semibold tracking-tight text-slate-900">
            {totals.available}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            of {totals.equipment} instruments across {totals.departments} departments
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-xs font-medium">Active bookings</span>
            <CalendarCheck className="h-4 w-4 text-blue-700" />
          </div>
          <p className="tabular-nums mt-2 text-3xl font-semibold tracking-tight text-slate-900">
            {totals.active_bookings}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {totals.confirmed_bookings} confirmed, {totals.checked_out_bookings} checked out
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-xs font-medium">Overdue loans</span>
            <AlertTriangle className="h-4 w-4 text-rose-600" />
          </div>
          <p className="tabular-nums mt-2 text-3xl font-semibold tracking-tight text-rose-600">
            {totals.overdue_bookings}
          </p>
          <p className="mt-1 text-xs text-slate-500">Past scheduled return time</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-xs font-medium">Under maintenance</span>
            <Wrench className="h-4 w-4 text-amber-600" />
          </div>
          <p className="tabular-nums mt-2 text-3xl font-semibold tracking-tight text-slate-900">
            {totals.maintenance}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {totals.open_damage_reports} open damage reports
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Department Breakdown */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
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
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-medium uppercase tracking-wider text-slate-500">
                  <th className="pb-2.5">Department</th>
                  <th className="pb-2.5 text-right">Total</th>
                  <th className="pb-2.5 text-right">Available</th>
                  <th className="pb-2.5 text-right">Out</th>
                  <th className="pb-2.5 text-right">Maint.</th>
                  <th className="pb-2.5 text-right">Overdue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {department_breakdown.map((d) => (
                  <tr key={d.department_id} className="hover:bg-slate-50">
                    <td className="py-3 font-medium text-slate-900">
                      <span className="mr-2 rounded bg-slate-100 px-1.5 py-0.5 text-xs font-semibold text-slate-700">
                        {d.code}
                      </span>
                      {d.name}
                    </td>
                    <td className="py-3 text-right text-slate-600">{d.total}</td>
                    <td className="py-3 text-right font-medium text-emerald-700">{d.available}</td>
                    <td className="py-3 text-right text-amber-700">{d.checked_out}</td>
                    <td className="py-3 text-right text-slate-600">{d.maintenance}</td>
                    <td className="py-3 text-right">
                      {d.overdue > 0 ? (
                        <StatusBadge status="overdue" label={String(d.overdue)} />
                      ) : (
                        <span className="text-slate-400">0</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Upcoming bookings */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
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
