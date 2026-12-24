import React, { useState } from 'react';
import { Cpu, X } from 'lucide-react';
import { apiRequest } from '../api/client';
import type {
  Department,
  Equipment,
  EquipmentCategory,
  EquipmentCondition,
  EquipmentStatus,
} from '../types';

const CATEGORIES: EquipmentCategory[] = [
  'Microcontroller',
  'Sensor',
  'Camera',
  'Optics',
  'Robotics',
  'Test Gear',
  'Other',
];

interface EquipmentModalProps {
  departments: Department[];
  editing?: Equipment | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export function EquipmentModal({ departments, editing, onClose, onSaved }: EquipmentModalProps) {
  const allLabs = departments.flatMap((d) =>
    d.labs.map((l) => ({ ...l, label: `${d.code} — ${l.name} (${l.room_number})` })),
  );

  const [labId, setLabId] = useState(editing?.lab_id || allLabs[0]?.id || '');
  const [assetTag, setAssetTag] = useState(editing?.asset_tag || '');
  const [name, setName] = useState(editing?.name || '');
  const [category, setCategory] = useState<EquipmentCategory>(
    editing?.category || 'Microcontroller',
  );
  const [model, setModel] = useState(editing?.model || '');
  const [serialNumber, setSerialNumber] = useState(editing?.serial_number || '');
  const [description, setDescription] = useState(editing?.description || '');
  const [status, setStatus] = useState<EquipmentStatus>(editing?.status || 'available');
  const [condition, setCondition] = useState<EquipmentCondition>(editing?.condition || 'good');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (editing) {
        const res = await apiRequest<{ equipment: Equipment; affected_bookings_count: number }>(
          `/api/equipment/${editing.id}`,
          {
            method: 'PATCH',
            body: JSON.stringify({
              lab_id: labId,
              name,
              category,
              model,
              serial_number: serialNumber,
              description,
              status,
              condition,
            }),
          },
        );
        const warning =
          res.affected_bookings_count > 0
            ? ` (${res.affected_bookings_count} existing confirmed booking(s) flagged At Risk!)`
            : '';
        onSaved(`Updated ${res.equipment.name}.${warning}`);
      } else {
        const res = await apiRequest<{ equipment: Equipment }>('/api/equipment', {
          method: 'POST',
          body: JSON.stringify({
            lab_id: labId,
            asset_tag: assetTag.trim(),
            name: name.trim(),
            category,
            model: model.trim(),
            serial_number: serialNumber.trim(),
            description: description.trim(),
            status,
            condition,
          }),
        });
        onSaved(`Added ${res.equipment.name} to inventory.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save equipment');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-indigo-600">
            <Cpu className="h-5 w-5" />
            <h2 className="text-lg font-bold text-slate-900">
              {editing ? 'Edit Instrument' : 'Add New Instrument'}
            </h2>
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

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Asset Tag</label>
              <input
                required
                disabled={Boolean(editing)}
                value={assetTag}
                onChange={(e) => setAssetTag(e.target.value)}
                placeholder="ECE-RPI-010"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as EquipmentCategory)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Instrument Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Raspberry Pi 5 (8GB) Starter Kit"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Lab Location</label>
            <select
              required
              value={labId}
              onChange={(e) => setLabId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {allLabs.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Model</label>
              <input
                required
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Serial Number</label>
              <input
                required
                value={serialNumber}
                onChange={(e) => setSerialNumber(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as EquipmentStatus)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="available">Available</option>
                <option value="maintenance">Maintenance</option>
                <option value="retired">Retired</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Condition</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as EquipmentCondition)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="excellent">Excellent</option>
                <option value="good">Good</option>
                <option value="minor_wear">Minor Wear</option>
                <option value="damaged">Damaged</option>
                <option value="lost">Lost</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Description</label>
            <textarea
              required
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          {error && (
            <div className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 ring-1 ring-rose-200">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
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
              {submitting ? 'Saving...' : editing ? 'Save Changes' : 'Add Instrument'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
