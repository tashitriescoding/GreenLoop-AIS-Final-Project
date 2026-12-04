import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Map as MapIcon,
  Route as RouteIcon,
  Truck,
} from 'lucide-react';
import type {
  CollectionPoint,
  Coordinates,
  EVVehicle,
  RoutePlanResult,
} from '../types';
import { checkRouteFeasibility } from '../utils/planning';
import { getApiUrl, readApiError } from '../utils/api';
import { ROUTE_COLORS, RouteMap } from './RouteMap';

interface RoutePlannerViewProps {
  depot: Coordinates;
  points: CollectionPoint[];
  vehicles: EVVehicle[];
  routePlan: RoutePlanResult | null;
  onSetRoutePlan: (plan: RoutePlanResult) => void;
  onSyncEnergyToMicrogrid: (energyKwh: number) => void;
}

export function RoutePlannerView({
  depot,
  points,
  vehicles,
  routePlan,
  onSetRoutePlan,
  onSyncEnergyToMicrogrid,
}: RoutePlannerViewProps) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorDetails, setErrorDetails] = useState<string[]>([]);

  const feasibility = checkRouteFeasibility(points, vehicles);
  const vehicleMap = new Map(vehicles.map((v) => [v.id, v]));
  const pointMap = new Map(points.map((p) => [p.id, p]));

  const handleGenerateRoutes = async () => {
    if (!feasibility.feasible || loading) return;

    setLoading(true);
    setErrorMsg(null);
    setErrorDetails([]);

    try {
      const response = await fetch(getApiUrl('/api/plan-routes'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ depot, points, vehicles }),
      });

      if (!response.ok) {
        const err = await readApiError(response, 'Failed to generate collection routes.');
        setErrorMsg(err.error);
        setErrorDetails(err.reasons);
        return;
      }

      const payload = (await response.json()) as {
        plan?: RoutePlanResult;
      };

      if (!payload.plan) {
        setErrorMsg('Failed to generate collection routes.');
        return;
      }

      onSetRoutePlan(payload.plan);
    } catch {
      setErrorMsg('Network error while connecting to the GreenLoop route server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="text-xs font-medium text-emerald-700">
            Module A · UN SDG 11 Smart Waste Routing
          </div>
          <h1 className="mt-0.5 font-display text-2xl font-bold text-slate-900">
            EV Collection Route Planner
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Pre-computes Haversine distances, prioritizes &gt;80% full bins, and verifies truck
            capacity and range limits.
          </p>
        </div>

        <button
          type="button"
          disabled={!feasibility.feasible || loading}
          onClick={handleGenerateRoutes}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
        >
          <RouteIcon className="h-4 w-4" aria-hidden="true" />
          {loading ? 'Generating Routes...' : 'Generate Routes with Gemini'}
        </button>
      </div>

      {/* Pre-flight Feasibility Warning */}
      {!feasibility.feasible && (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold">
                Pre-flight Feasibility Check Failed — Gemini Call Blocked
              </h2>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs">
                {feasibility.reasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* API Error Banner */}
      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-900"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold">{errorMsg}</h2>
              {errorDetails.length > 0 && (
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs">
                  {errorDetails.map((detail) => (
                    <li key={detail}>{detail}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2" aria-label="Loading route plan">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="animate-pulse rounded-xl border border-slate-200 bg-white p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="h-5 w-28 rounded bg-slate-200" />
                <div className="h-5 w-20 rounded bg-slate-200" />
              </div>
              <div className="h-4 w-full rounded bg-slate-100" />
              <div className="grid grid-cols-3 gap-3 pt-2">
                <div className="h-10 rounded bg-slate-100" />
                <div className="h-10 rounded bg-slate-100" />
                <div className="h-10 rounded bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Route Plan Results */}
      {!loading && routePlan && (
        <div className="space-y-6">
          {/* Summary Bar + Sync Button */}
          <section className="flex flex-col justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50/60 p-5 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
                <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                Verified Route Plan Ready
              </div>
              <p className="text-xs text-emerald-800 tabular-nums">
                {routePlan.routes.length} active routes · Total fleet energy demand:{' '}
                <span className="font-mono font-semibold">{routePlan.total_energy_kwh} kWh</span>
                {typeof routePlan.organic_waste_kg === 'number' && (
                  <> · Est. organic waste: {routePlan.organic_waste_kg} kg</>
                )}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onSyncEnergyToMicrogrid(routePlan.total_energy_kwh)}
              className="inline-flex min-h-[42px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              Use {routePlan.total_energy_kwh} kWh in Microgrid
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </section>

          {/* Route Cards */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {routePlan.routes.map((route, idx) => {
              const vehicle = vehicleMap.get(route.vehicle_id);
              const routeColor = ROUTE_COLORS[idx % ROUTE_COLORS.length];
              return (
                <article
                  key={route.vehicle_id}
                  className="rounded-xl border border-slate-200 bg-white p-5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-white"
                        style={{ backgroundColor: routeColor }}
                      >
                        <Truck className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <h2 className="font-display text-base font-bold text-slate-900">
                          {route.vehicle_id}
                        </h2>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {route.stop_order.length}{' '}
                          {route.stop_order.length === 1 ? 'stop' : 'stops'} assigned
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-sm font-semibold text-sky-700 tabular-nums">
                      {route.estimated_energy_kwh} kWh
                    </span>
                  </div>

                  {/* Stop sequence */}
                  <div className="mt-4 rounded-lg bg-slate-50 p-3">
                    <div className="text-xs font-medium text-slate-500">Collection Sequence</div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-800">
                      <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-white">
                        DEPOT
                      </span>
                      {route.stop_order.map((stopId) => {
                        const pt = pointMap.get(stopId);
                        const isUrgent = pt && pt.fill_level_pct > 80;
                        return (
                          <span key={stopId} className="inline-flex items-center gap-1.5">
                            <span aria-hidden="true" className="text-slate-400">
                              -&gt;
                            </span>
                            <span
                              className={`rounded border px-2 py-0.5 font-mono ${
                                isUrgent
                                  ? 'border-red-200 bg-red-50 text-red-700'
                                  : 'border-slate-200 bg-white text-slate-800'
                              }`}
                              title={pt?.name}
                            >
                              {stopId}
                              {pt ? ` (${pt.fill_level_pct}%)` : ''}
                            </span>
                          </span>
                        );
                      })}
                      <span aria-hidden="true" className="text-slate-400">
                        -&gt;
                      </span>
                      <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-white">
                        DEPOT
                      </span>
                    </div>
                  </div>

                  <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-slate-100 pt-3 text-xs">
                    <div>
                      <dt className="text-slate-500">Payload</dt>
                      <dd className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                        {route.total_load_kg} / {vehicle?.capacity_kg ?? '?'} kg
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Distance</dt>
                      <dd className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                        {route.estimated_distance_km} / {vehicle?.range_km ?? '?'} km
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Energy</dt>
                      <dd className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                        {route.estimated_energy_kwh} kWh
                      </dd>
                    </div>
                  </dl>
                </article>
              );
            })}
          </div>

          {/* Reasoning & Warnings */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2">
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Routing Rationale
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">
                {routePlan.reasoning_summary}
              </p>
              {routePlan.priority_stops && routePlan.priority_stops.length > 0 && (
                <p className="mt-3 text-xs text-slate-600">
                  <span className="font-semibold text-slate-800">Priority &gt;80% stops:</span>{' '}
                  {routePlan.priority_stops.join(', ')}
                </p>
              )}
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Planner Warnings
              </h2>
              {routePlan.warnings.length === 0 ? (
                <p className="mt-2 text-xs text-emerald-700">
                  No capacity, range, or priority warnings reported.
                </p>
              ) : (
                <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs text-amber-800">
                  {routePlan.warnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}

      {/* Interactive Leaflet Map (always visible so coordinator can inspect stops & depot) */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MapIcon className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-slate-900">
              Barangay Collection Map
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            {routePlan ? 'Showing planned EV loops' : 'Previewing depot & active stops'}
          </span>
        </div>
        <RouteMap depot={depot} points={points} routePlan={routePlan} />
      </section>
    </div>
  );
}
