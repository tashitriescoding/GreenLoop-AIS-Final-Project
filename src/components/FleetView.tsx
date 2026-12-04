import { useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2, Truck, X } from 'lucide-react';
import type { EVVehicle } from '../types';
import { roundTo, validateVehicleInput } from '../utils/planning';
import { ConfirmDialog } from './ConfirmDialog';

interface FleetViewProps {
  vehicles: EVVehicle[];
  onAddVehicle: (vehicle: EVVehicle) => void;
  onUpdateVehicle: (originalId: string, updated: EVVehicle) => void;
  onDeleteVehicle: (id: string) => void;
}

const emptyDraft = {
  id: '',
  capacity_kg: '550',
  range_km: '35',
  kwh_per_km: '0.85',
};

export function FleetView({
  vehicles,
  onAddVehicle,
  onUpdateVehicle,
  onDeleteVehicle,
}: FleetViewProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState(emptyDraft);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<EVVehicle | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const candidate: EVVehicle = {
      id: draft.id.trim(),
      capacity_kg: Number(draft.capacity_kg),
      range_km: Number(draft.range_km),
      kwh_per_km: Number(draft.kwh_per_km),
    };

    const errs = validateVehicleInput(
      candidate,
      vehicles.map((v) => v.id),
      editingId
    );
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    setFieldErrors({});
    if (editingId) {
      onUpdateVehicle(editingId, candidate);
      setEditingId(null);
    } else {
      onAddVehicle(candidate);
    }
    setDraft(emptyDraft);
  };

  const startEdit = (v: EVVehicle) => {
    setEditingId(v.id);
    setFieldErrors({});
    setDraft({
      id: v.id,
      capacity_kg: String(v.capacity_kg),
      range_km: String(v.range_km),
      kwh_per_km: String(v.kwh_per_km),
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setFieldErrors({});
    setDraft(emptyDraft);
  };

  const totalCapacity = vehicles.reduce((sum, v) => sum + v.capacity_kg, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Electric Waste-Collection Fleet
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Configure payload capacity, battery driving range, and energy draw per kilometer.
          </p>
        </div>
        <div className="text-xs text-slate-500 tabular-nums">
          {vehicles.length} {vehicles.length === 1 ? 'truck' : 'trucks'} ·{' '}
          {totalCapacity.toLocaleString()} kg combined payload
        </div>
      </div>

      {/* Add / Edit EV Truck Form */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-slate-900">
            {editingId ? `Edit EV Truck (${editingId})` : 'Add Electric Truck'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={cancelEdit}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Cancel Edit
            </button>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
          noValidate
        >
          <div>
            <label htmlFor="ev-id" className="block text-xs font-medium text-slate-700">
              Vehicle ID
            </label>
            <input
              id="ev-id"
              type="text"
              placeholder="e.g. EV-3"
              value={draft.id}
              onChange={(e) => setDraft((d) => ({ ...d, id: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
            />
            {fieldErrors.id && (
              <p className="mt-1 text-xs text-red-700">{fieldErrors.id}</p>
            )}
          </div>

          <div>
            <label htmlFor="ev-cap" className="block text-xs font-medium text-slate-700">
              Payload Capacity (kg)
            </label>
            <input
              id="ev-cap"
              type="number"
              step="10"
              min="1"
              value={draft.capacity_kg}
              onChange={(e) => setDraft((d) => ({ ...d, capacity_kg: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
            />
            {fieldErrors.capacity_kg && (
              <p className="mt-1 text-xs text-red-700">{fieldErrors.capacity_kg}</p>
            )}
          </div>

          <div>
            <label htmlFor="ev-range" className="block text-xs font-medium text-slate-700">
              Max Range (km)
            </label>
            <input
              id="ev-range"
              type="number"
              step="1"
              min="1"
              value={draft.range_km}
              onChange={(e) => setDraft((d) => ({ ...d, range_km: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
            />
            {fieldErrors.range_km && (
              <p className="mt-1 text-xs text-red-700">{fieldErrors.range_km}</p>
            )}
          </div>

          <div>
            <label htmlFor="ev-kwh" className="block text-xs font-medium text-slate-700">
              Energy Rate (kWh/km)
            </label>
            <input
              id="ev-kwh"
              type="number"
              step="0.05"
              min="0.05"
              value={draft.kwh_per_km}
              onChange={(e) => setDraft((d) => ({ ...d, kwh_per_km: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
            />
            {fieldErrors.kwh_per_km && (
              <p className="mt-1 text-xs text-red-700">{fieldErrors.kwh_per_km}</p>
            )}
          </div>

          <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {editingId ? 'Save Truck Changes' : 'Add EV Truck'}
            </button>
          </div>
        </form>
      </section>

      {/* Fleet Cards */}
      {vehicles.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-sm font-medium text-slate-700">
            No electric trucks configured in the fleet.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Add at least one EV collection truck above to enable route planning.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {vehicles.map((v) => (
            <article
              key={v.id}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
                    <Truck className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-bold text-slate-900">
                      {v.id}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Max loop energy {roundTo(v.range_km * v.kwh_per_km, 1)} kWh
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => startEdit(v)}
                    aria-label={`Edit ${v.id}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(v)}
                    aria-label={`Delete ${v.id}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-red-600 transition-colors hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-slate-100 pt-4 text-xs">
                <div>
                  <dt className="text-slate-500">Capacity</dt>
                  <dd className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {v.capacity_kg} kg
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Range</dt>
                  <dd className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {v.range_km} km
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Efficiency</dt>
                  <dd className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {v.kwh_per_km} kWh/km
                  </dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title={deleteTarget ? `Remove ${deleteTarget.id} from fleet?` : 'Remove truck?'}
        message="This vehicle will no longer be available when generating waste collection routes."
        confirmLabel="Remove Truck"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteVehicle(deleteTarget.id);
            if (editingId === deleteTarget.id) {
              cancelEdit();
            }
          }
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
