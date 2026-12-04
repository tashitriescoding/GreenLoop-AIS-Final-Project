import { useState, type FormEvent } from 'react';
import { MapPin, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import type { CollectionPoint, Coordinates } from '../types';
import {
  validateCollectionPointInput,
  validateDepotCoordinates,
} from '../utils/planning';
import { ConfirmDialog } from './ConfirmDialog';

interface CollectionPointsViewProps {
  depot: Coordinates;
  points: CollectionPoint[];
  onUpdateDepot: (depot: Coordinates) => void;
  onAddPoint: (point: CollectionPoint) => void;
  onUpdatePoint: (originalId: string, updated: CollectionPoint) => void;
  onDeletePoint: (id: string) => void;
}

const emptyPointDraft = {
  id: '',
  name: '',
  lat: '10.3150',
  lng: '123.8850',
  estimated_kg: '100',
  fill_level_pct: '60',
};

export function CollectionPointsView({
  depot,
  points,
  onUpdateDepot,
  onAddPoint,
  onUpdatePoint,
  onDeletePoint,
}: CollectionPointsViewProps) {
  const [depotLat, setDepotLat] = useState(String(depot.lat));
  const [depotLng, setDepotLng] = useState(String(depot.lng));
  const [depotMsg, setDepotMsg] = useState<{ type: 'error' | 'success'; text: string } | null>(
    null
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState(emptyPointDraft);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<CollectionPoint | null>(null);

  // Sync depot inputs when sample data is reloaded externally
  const depotKey = `${depot.lat},${depot.lng}`;
  const [lastDepotKey, setLastDepotKey] = useState(depotKey);
  if (depotKey !== lastDepotKey) {
    setLastDepotKey(depotKey);
    setDepotLat(String(depot.lat));
    setDepotLng(String(depot.lng));
    setDepotMsg(null);
  }

  const handleDepotSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed: Coordinates = {
      lat: Number(depotLat),
      lng: Number(depotLng),
    };
    const err = validateDepotCoordinates(parsed);
    if (err) {
      setDepotMsg({ type: 'error', text: err });
      return;
    }
    onUpdateDepot(parsed);
    setDepotMsg({ type: 'success', text: 'Depot coordinates updated.' });
  };

  const handlePointSubmit = (e: FormEvent) => {
    e.preventDefault();
    const candidate: CollectionPoint = {
      id: draft.id.trim(),
      name: draft.name.trim(),
      lat: Number(draft.lat),
      lng: Number(draft.lng),
      estimated_kg: Number(draft.estimated_kg),
      fill_level_pct: Number(draft.fill_level_pct),
    };

    const errs = validateCollectionPointInput(
      candidate,
      points.map((p) => p.id),
      editingId
    );
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    setFieldErrors({});
    if (editingId) {
      onUpdatePoint(editingId, candidate);
      setEditingId(null);
    } else {
      onAddPoint(candidate);
    }
    setDraft(emptyPointDraft);
  };

  const startEdit = (pt: CollectionPoint) => {
    setEditingId(pt.id);
    setFieldErrors({});
    setDraft({
      id: pt.id,
      name: pt.name,
      lat: String(pt.lat),
      lng: String(pt.lng),
      estimated_kg: String(pt.estimated_kg),
      fill_level_pct: String(pt.fill_level_pct),
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setFieldErrors({});
    setDraft(emptyPointDraft);
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredPoints = points.filter(
    (p) =>
      p.id.toLowerCase().includes(normalizedQuery) ||
      p.name.toLowerCase().includes(normalizedQuery)
  );

  const getFillBadge = (pct: number) => {
    if (pct > 80) {
      return (
        <span className="inline-flex items-center rounded-md border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700 tabular-nums">
          {pct}% Urgent
        </span>
      );
    }
    if (pct >= 60) {
      return (
        <span className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 tabular-nums">
          {pct}% Moderate
        </span>
      );
    }
    return (
      <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 tabular-nums">
        {pct}% Normal
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Barangay Collection Points
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage the central dispatch depot and waste pickup locations across the barangay.
          </p>
        </div>
        <div className="text-xs text-slate-500 tabular-nums">
          {points.length} {points.length === 1 ? 'stop' : 'stops'} configured
        </div>
      </div>

      {/* Depot Configuration + Add/Edit Form */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Depot Card */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-slate-900">
              Central Depot Coordinates
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Every collection truck starts and ends its loop at this depot.
          </p>

          <form onSubmit={handleDepotSubmit} className="mt-4 space-y-3" noValidate>
            <div>
              <label
                htmlFor="depot-lat"
                className="block text-xs font-medium text-slate-700"
              >
                Depot Latitude
              </label>
              <input
                id="depot-lat"
                type="number"
                step="0.0001"
                value={depotLat}
                onChange={(e) => setDepotLat(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="depot-lng"
                className="block text-xs font-medium text-slate-700"
              >
                Depot Longitude
              </label>
              <input
                id="depot-lng"
                type="number"
                step="0.0001"
                value={depotLng}
                onChange={(e) => setDepotLng(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>

            {depotMsg && (
              <p
                role="status"
                className={`text-xs font-medium ${
                  depotMsg.type === 'error' ? 'text-red-700' : 'text-emerald-700'
                }`}
              >
                {depotMsg.text}
              </p>
            )}

            <button
              type="submit"
              className="w-full whitespace-nowrap rounded-lg border border-slate-200 bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800"
            >
              Update Depot Location
            </button>
          </form>
        </section>

        {/* Add / Edit Collection Point Form */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-slate-900">
              {editingId ? `Edit Collection Point (${editingId})` : 'Add Collection Point'}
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

          <form onSubmit={handlePointSubmit} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate>
            <div>
              <label htmlFor="point-id" className="block text-xs font-medium text-slate-700">
                Stop ID
              </label>
              <input
                id="point-id"
                type="text"
                placeholder="e.g. P9"
                value={draft.id}
                onChange={(e) => setDraft((d) => ({ ...d, id: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
              {fieldErrors.id && (
                <p className="mt-1 text-xs text-red-700">{fieldErrors.id}</p>
              )}
            </div>

            <div>
              <label htmlFor="point-name" className="block text-xs font-medium text-slate-700">
                Location Name
              </label>
              <input
                id="point-name"
                type="text"
                placeholder="e.g. Purok 2 Covered Court"
                value={draft.name}
                onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
              {fieldErrors.name && (
                <p className="mt-1 text-xs text-red-700">{fieldErrors.name}</p>
              )}
            </div>

            <div>
              <label htmlFor="point-lat" className="block text-xs font-medium text-slate-700">
                Latitude (-90 to 90)
              </label>
              <input
                id="point-lat"
                type="number"
                step="0.0001"
                value={draft.lat}
                onChange={(e) => setDraft((d) => ({ ...d, lat: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
              {fieldErrors.lat && (
                <p className="mt-1 text-xs text-red-700">{fieldErrors.lat}</p>
              )}
            </div>

            <div>
              <label htmlFor="point-lng" className="block text-xs font-medium text-slate-700">
                Longitude (-180 to 180)
              </label>
              <input
                id="point-lng"
                type="number"
                step="0.0001"
                value={draft.lng}
                onChange={(e) => setDraft((d) => ({ ...d, lng: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
              {fieldErrors.lng && (
                <p className="mt-1 text-xs text-red-700">{fieldErrors.lng}</p>
              )}
            </div>

            <div>
              <label htmlFor="point-kg" className="block text-xs font-medium text-slate-700">
                Estimated Waste (kg)
              </label>
              <input
                id="point-kg"
                type="number"
                step="1"
                min="0"
                value={draft.estimated_kg}
                onChange={(e) => setDraft((d) => ({ ...d, estimated_kg: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
              {fieldErrors.estimated_kg && (
                <p className="mt-1 text-xs text-red-700">{fieldErrors.estimated_kg}</p>
              )}
            </div>

            <div>
              <label htmlFor="point-fill" className="block text-xs font-medium text-slate-700">
                Bin Fill Level (%)
              </label>
              <input
                id="point-fill"
                type="number"
                step="1"
                min="0"
                max="100"
                value={draft.fill_level_pct}
                onChange={(e) => setDraft((d) => ({ ...d, fill_level_pct: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
              {fieldErrors.fill_level_pct && (
                <p className="mt-1 text-xs text-red-700">{fieldErrors.fill_level_pct}</p>
              )}
            </div>

            <div className="sm:col-span-2 flex justify-end gap-3 pt-1">
              <button
                type="submit"
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                {editingId ? 'Save Changes' : 'Add Collection Point'}
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* Table + Search */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Active Stops
          </h2>
          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <label htmlFor="points-search" className="sr-only">
              Search collection points by ID or name
            </label>
            <input
              id="points-search"
              type="search"
              placeholder="Filter by ID or location name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
            />
          </div>
        </div>

        {filteredPoints.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-slate-700">
              {points.length === 0
                ? 'No collection points configured yet.'
                : `No stops match "${searchQuery}".`}
            </p>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-3 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Clear search
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-600">
                  <th className="px-5 py-3">ID</th>
                  <th className="px-5 py-3">Location Name</th>
                  <th className="px-5 py-3">Coordinates</th>
                  <th className="px-5 py-3 text-right">Waste (kg)</th>
                  <th className="px-5 py-3">Fill Level</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPoints.map((pt) => (
                  <tr key={pt.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-900">
                      {pt.id}
                    </td>
                    <td className="px-5 py-3 font-medium text-slate-900">{pt.name}</td>
                    <td className="px-5 py-3 font-mono text-xs text-slate-600 tabular-nums">
                      {pt.lat.toFixed(4)}, {pt.lng.toFixed(4)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-slate-900 tabular-nums">
                      {pt.estimated_kg} kg
                    </td>
                    <td className="px-5 py-3">{getFillBadge(pt.fill_level_pct)}</td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEdit(pt)}
                          aria-label={`Edit ${pt.id} ${pt.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(pt)}
                          aria-label={`Delete ${pt.id} ${pt.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-red-600 transition-colors hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={deleteTarget !== null}
        title={deleteTarget ? `Delete ${deleteTarget.id} (${deleteTarget.name})?` : 'Delete stop?'}
        message="Removing this collection point will exclude it from future waste route calculations."
        confirmLabel="Delete Stop"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeletePoint(deleteTarget.id);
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
