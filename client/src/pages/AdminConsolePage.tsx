import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Check,
  CheckCircle2,
  Cpu,
  Edit2,
  Plus,
  Search,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import type { Booking, Department, Equipment, Role, User } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { EquipmentModal } from '../components/EquipmentModal';

export type AdminTab = 'approvals' | 'inventory' | 'departments' | 'users';
type ApprovalFilter = 'pending' | 'confirmed' | 'rejected' | 'all';

interface AdminConsolePageProps {
  departments: Department[];
  equipment: Equipment[];
  bookings: Booking[];
  initialTab?: AdminTab;
  onChanged: () => void;
}

function formatRange(startIso: string, endIso: string): string {
  const opts: Intl.DateTimeFormatOptions = {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  };
  return `${new Date(startIso).toLocaleString(undefined, opts)} → ${new Date(endIso).toLocaleString(undefined, opts)}`;
}

export function AdminConsolePage({
  departments,
  equipment,
  bookings,
  initialTab,
  onChanged,
}: AdminConsolePageProps) {
  const hasPending = bookings.some((b) => b.status === 'pending');
  const [tab, setTab] = useState<AdminTab>(() => initialTab ?? (hasPending ? 'approvals' : 'inventory'));
  const [approvalFilter, setApprovalFilter] = useState<ApprovalFilter>('pending');
  const [approvalSearch, setApprovalSearch] = useState('');
  const [approvalNotes, setApprovalNotes] = useState<Record<string, string>>({});
  const [denyTargetId, setDenyTargetId] = useState<string | null>(null);
  const [denyReason, setDenyReason] = useState('');
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);

  const [users, setUsers] = useState<User[]>([]);
  const [editingEq, setEditingEq] = useState<Equipment | null>(null);
  const [showAddEq, setShowAddEq] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Add department form
  const [deptCode, setDeptCode] = useState('');
  const [deptName, setDeptName] = useState('');
  const [deptBuilding, setDeptBuilding] = useState('');

  // Add lab form
  const [labDeptId, setLabDeptId] = useState(departments[0]?.id || '');
  const [labName, setLabName] = useState('');
  const [labRoom, setLabRoom] = useState('');

  useEffect(() => {
    if (initialTab) {
      setTab(initialTab);
      setError(null);
      setMessage(null);
    }
  }, [initialTab]);

  const switchTab = (next: AdminTab) => {
    setTab(next);
    setError(null);
    setMessage(null);
  };

  const loadUsers = useCallback(async () => {
    try {
      const data = await apiRequest<{ users: User[] }>('/api/users');
      setUsers(data.users);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users.');
    }
  }, []);

  useEffect(() => {
    if (tab === 'users') void loadUsers();
  }, [tab, loadUsers]);

  const pendingCount = useMemo(
    () => bookings.filter((b) => b.status === 'pending').length,
    [bookings],
  );

  const filteredApprovals = useMemo(() => {
    const q = approvalSearch.trim().toLowerCase();
    return bookings
      .filter((b) => {
        if (approvalFilter === 'all') return true;
        return b.status === approvalFilter;
      })
      .filter((b) => {
        if (!q) return true;
        return (
          (b.equipment_name || '').toLowerCase().includes(q) ||
          (b.asset_tag || '').toLowerCase().includes(q) ||
          (b.user_name || '').toLowerCase().includes(q) ||
          (b.user_email || '').toLowerCase().includes(q) ||
          (b.student_id || '').toLowerCase().includes(q) ||
          (b.department_code || '').toLowerCase().includes(q) ||
          (b.purpose || '').toLowerCase().includes(q)
        );
      });
  }, [bookings, approvalFilter, approvalSearch]);

  const handleApprove = async (booking: Booking) => {
    setError(null);
    setMessage(null);
    setBusyBookingId(booking.id);
    try {
      const note = approvalNotes[booking.id]?.trim();
      await apiRequest(`/api/bookings/${booking.id}/approve`, {
        method: 'POST',
        body: JSON.stringify(note ? { notes: note } : {}),
      });
      setApprovalNotes((prev) => {
        const next = { ...prev };
        delete next[booking.id];
        return next;
      });
      setMessage(`Approved booking for ${booking.equipment_name} (${booking.user_name}).`);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to approve booking');
    } finally {
      setBusyBookingId(null);
    }
  };

  const handleDeny = async (booking: Booking) => {
    setError(null);
    setMessage(null);
    setBusyBookingId(booking.id);
    try {
      const reason = denyReason.trim();
      await apiRequest(`/api/bookings/${booking.id}/deny`, {
        method: 'POST',
        body: JSON.stringify(reason ? { reason } : {}),
      });
      setDenyTargetId(null);
      setDenyReason('');
      setMessage(`Denied booking for ${booking.equipment_name} (${booking.user_name}).`);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to deny booking');
    } finally {
      setBusyBookingId(null);
    }
  };

  const handleCreateDept = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await apiRequest('/api/departments', {
        method: 'POST',
        body: JSON.stringify({ code: deptCode, name: deptName, building: deptBuilding }),
      });
      setDeptCode('');
      setDeptName('');
      setDeptBuilding('');
      setMessage('Department created.');
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create department');
    }
  };

  const handleCreateLab = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await apiRequest(`/api/departments/${labDeptId || departments[0]?.id}/labs`, {
        method: 'POST',
        body: JSON.stringify({ name: labName, room_number: labRoom }),
      });
      setLabName('');
      setLabRoom('');
      setMessage('Lab added.');
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create lab');
    }
  };

  const handleRoleUpdate = async (userId: string, role: Role, departmentId: string | null) => {
    setError(null);
    setMessage(null);
    try {
      await apiRequest(`/api/users/${userId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role, department_id: departmentId }),
      });
      setMessage('User role updated.');
      void loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update role');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Admin Console</h1>
          <p className="text-sm text-slate-500">
            Approve booking requests and manage departments, labs, equipment, and user permissions.
          </p>
        </div>
        {tab === 'inventory' && (
          <button
            onClick={() => setShowAddEq(true)}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" /> Add Instrument
          </button>
        )}
      </div>

      {message && (
        <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 ring-1 ring-emerald-200">
          {message}
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-200"
        >
          {error}
        </div>
      )}

      <div className="inline-flex flex-wrap rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200">
        <button
          onClick={() => switchTab('approvals')}
          className={`flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-sm font-medium ${
            tab === 'approvals' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <CheckCircle2 className="h-4 w-4" /> Approvals
          {pendingCount > 0 && (
            <span
              className={`ml-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                tab === 'approvals'
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-amber-500 text-slate-950'
              }`}
            >
              {pendingCount}
            </span>
          )}
        </button>
        <button
          onClick={() => switchTab('inventory')}
          className={`flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-sm font-medium ${
            tab === 'inventory' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Cpu className="h-4 w-4" /> Inventory
        </button>
        <button
          onClick={() => switchTab('departments')}
          className={`flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-sm font-medium ${
            tab === 'departments' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Building2 className="h-4 w-4" /> Departments & Labs
        </button>
        <button
          onClick={() => switchTab('users')}
          className={`flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-sm font-medium ${
            tab === 'users' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Users className="h-4 w-4" /> Users & Roles
        </button>
      </div>

      {tab === 'approvals' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'pending', label: 'Pending' },
                  { id: 'confirmed', label: 'Approved' },
                  { id: 'rejected', label: 'Denied' },
                  { id: 'all', label: 'All' },
                ] as Array<{ id: ApprovalFilter; label: string }>
              ).map((f) => {
                const count =
                  f.id === 'all'
                    ? bookings.length
                    : bookings.filter((b) => b.status === f.id).length;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setApprovalFilter(f.id)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                      approvalFilter === f.id
                        ? 'bg-slate-900 text-white'
                        : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {f.label}{' '}
                    <span
                      className={`ml-1 tabular-nums ${
                        approvalFilter === f.id ? 'text-slate-300' : 'text-slate-400'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={approvalSearch}
                onChange={(e) => setApprovalSearch(e.target.value)}
                placeholder="Search student, gear, tag..."
                className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          {filteredApprovals.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-slate-300" />
              <p className="text-sm text-slate-500">
                No {approvalFilter === 'all' ? '' : approvalFilter === 'confirmed' ? 'approved ' : approvalFilter === 'rejected' ? 'denied ' : 'pending '}
                booking requests match this view.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredApprovals.map((b) => {
                const isDenying = denyTargetId === b.id;
                const isBusy = busyBookingId === b.id;
                return (
                  <div
                    key={b.id}
                    className={`rounded-2xl border bg-white p-5 shadow-sm ${
                      b.status === 'pending'
                        ? 'border-amber-200 ring-1 ring-amber-100'
                        : 'border-slate-200'
                    }`}
                  >
                    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-slate-900">{b.equipment_name}</h3>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-600">
                            {b.asset_tag}
                          </span>
                          <StatusBadge status={b.is_overdue ? 'overdue' : b.status} />
                        </div>
                        <p className="text-xs text-slate-500">
                          {b.department_code} • {b.lab_name}
                          {b.lab_room ? ` (${b.lab_room})` : ''}
                        </p>
                        <p className="text-xs font-medium text-slate-800">
                          {b.user_name} ({b.user_email})
                          {b.student_id ? (
                            <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">
                              {b.student_id}
                            </span>
                          ) : null}
                        </p>
                        <p className="text-xs text-slate-600">
                          <span className="font-medium text-slate-700">Window:</span>{' '}
                          {formatRange(b.start_time, b.end_time)}
                        </p>
                        <p className="text-xs text-slate-600">
                          <span className="font-medium text-slate-700">Purpose:</span> {b.purpose}
                        </p>
                        {b.status === 'confirmed' && b.approved_by_name && (
                          <p className="text-[11px] text-emerald-700">
                            Approved by {b.approved_by_name}
                            {b.approval_notes ? ` — "${b.approval_notes}"` : ''}
                          </p>
                        )}
                        {b.status === 'rejected' && (
                          <p className="text-[11px] text-rose-700">
                            Denied{b.rejected_by_name ? ` by ${b.rejected_by_name}` : ''}
                            {b.rejection_reason ? ` — Reason: ${b.rejection_reason}` : ''}
                          </p>
                        )}
                      </div>

                      {b.status === 'pending' && (
                        <div className="flex w-full flex-col gap-2 lg:w-72 lg:shrink-0">
                          {!isDenying ? (
                            <>
                              <input
                                type="text"
                                value={approvalNotes[b.id] || ''}
                                onChange={(e) =>
                                  setApprovalNotes((prev) => ({
                                    ...prev,
                                    [b.id]: e.target.value,
                                  }))
                                }
                                placeholder="Optional approval note..."
                                className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                              />
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleApprove(b)}
                                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  {isBusy ? 'Saving...' : 'Approve'}
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => {
                                    setDenyTargetId(b.id);
                                    setDenyReason('');
                                  }}
                                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                  Deny
                                </button>
                              </div>
                            </>
                          ) : (
                            <div className="space-y-2 rounded-xl border border-rose-200 bg-rose-50/70 p-2.5">
                              <input
                                type="text"
                                value={denyReason}
                                onChange={(e) => setDenyReason(e.target.value)}
                                placeholder="Reason for denial (optional)..."
                                className="w-full rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                              />
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleDeny(b)}
                                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                                >
                                  {isBusy ? 'Denying...' : 'Confirm Deny'}
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => {
                                    setDenyTargetId(null);
                                    setDenyReason('');
                                  }}
                                  className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                                  aria-label="Cancel denial"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'inventory' && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Asset Tag</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Dept / Lab</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Condition</th>
                  <th className="px-4 py-3 text-right">Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {equipment.map((eq) => (
                  <tr key={eq.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">{eq.asset_tag}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{eq.name}</p>
                      <p className="text-xs text-slate-500">{eq.category}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <span className="font-semibold">{eq.department_code}</span> • {eq.lab_name} (
                      {eq.lab_room})
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={eq.status} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={eq.condition} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setEditingEq(eq)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        <Edit2 className="h-3 w-3" /> Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'departments' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            {departments.map((d) => (
              <div key={d.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="rounded bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-700">
                      {d.code}
                    </span>
                    <h3 className="mt-1 text-base font-bold text-slate-900">{d.name}</h3>
                    <p className="text-xs text-slate-500">{d.building}</p>
                  </div>
                  <span className="text-xs font-medium text-slate-500">
                    {d.equipment_count ?? 0} instruments
                  </span>
                </div>
                <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3">
                  {d.labs.map((l) => (
                    <div key={l.id} className="flex justify-between text-xs text-slate-600">
                      <span>
                        {l.name} <span className="text-slate-400">({l.room_number})</span>
                      </span>
                      <span>{l.equipment_count ?? 0} items</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-6">
            <form
              onSubmit={(e) => void handleCreateDept(e)}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <h3 className="text-base font-semibold text-slate-900">Create Department</h3>
              <input
                required
                value={deptCode}
                onChange={(e) => setDeptCode(e.target.value)}
                placeholder="Code (e.g., MECH)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                required
                value={deptName}
                onChange={(e) => setDeptName(e.target.value)}
                placeholder="Department Name"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                required
                value={deptBuilding}
                onChange={(e) => setDeptBuilding(e.target.value)}
                placeholder="Building (e.g., Engineering Block D)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <button className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
                Add Department
              </button>
            </form>

            <form
              onSubmit={(e) => void handleCreateLab(e)}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <h3 className="text-base font-semibold text-slate-900">Add Lab to Department</h3>
              <select
                value={labDeptId || departments[0]?.id || ''}
                onChange={(e) => setLabDeptId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code} — {d.name}
                  </option>
                ))}
              </select>
              <input
                required
                value={labName}
                onChange={(e) => setLabName(e.target.value)}
                placeholder="Lab Name (e.g., Thermal Lab)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                required
                value={labRoom}
                onChange={(e) => setLabRoom(e.target.value)}
                placeholder="Room Number (e.g., D-105)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <button className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
                Add Lab
              </button>
            </form>
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Department Scope</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{u.name}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={u.role}
                        onChange={(e) =>
                          void handleRoleUpdate(u.id, e.target.value as Role, u.department_id)
                        }
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium"
                      >
                        <option value="student">Student</option>
                        <option value="technician">Technician</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={u.department_id || ''}
                        onChange={(e) =>
                          void handleRoleUpdate(u.id, u.role, e.target.value || null)
                        }
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                      >
                        <option value="">All Departments (Unscoped)</option>
                        {departments.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.code} — {d.name}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(showAddEq || editingEq) && (
        <EquipmentModal
          departments={departments}
          editing={editingEq}
          onClose={() => {
            setShowAddEq(false);
            setEditingEq(null);
          }}
          onSaved={(msg) => {
            setShowAddEq(false);
            setEditingEq(null);
            setMessage(msg);
            onChanged();
          }}
        />
      )}
    </div>
  );
}
