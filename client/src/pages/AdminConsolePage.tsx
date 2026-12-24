import React, { useCallback, useEffect, useState } from 'react';
import { Building2, Cpu, Edit2, Plus, Users } from 'lucide-react';
import { apiRequest } from '../api/client';
import type { Department, Equipment, Role, User } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { EquipmentModal } from '../components/EquipmentModal';

interface AdminConsolePageProps {
  departments: Department[];
  equipment: Equipment[];
  onChanged: () => void;
}

export function AdminConsolePage({ departments, equipment, onChanged }: AdminConsolePageProps) {
  const [tab, setTab] = useState<'inventory' | 'departments' | 'users'>('inventory');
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

  const loadUsers = useCallback(async () => {
    try {
      const data = await apiRequest<{ users: User[] }>('/api/users');
      setUsers(data.users);
    } catch {
      // handled gracefully
    }
  }, []);

  useEffect(() => {
    if (tab === 'users') void loadUsers();
  }, [tab, loadUsers]);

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
            Manage departments, labs, equipment inventory, and user permissions across campus.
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
        <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-200">
          {error}
        </div>
      )}

      <div className="inline-flex rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200">
        <button
          onClick={() => setTab('inventory')}
          className={`flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-sm font-medium ${
            tab === 'inventory' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Cpu className="h-4 w-4" /> Inventory
        </button>
        <button
          onClick={() => setTab('departments')}
          className={`flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-sm font-medium ${
            tab === 'departments' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Building2 className="h-4 w-4" /> Departments & Labs
        </button>
        <button
          onClick={() => setTab('users')}
          className={`flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-sm font-medium ${
            tab === 'users' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Users className="h-4 w-4" /> Users & Roles
        </button>
      </div>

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
