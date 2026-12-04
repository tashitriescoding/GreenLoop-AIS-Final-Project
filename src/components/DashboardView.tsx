import {
  ArrowRight,
  BatteryCharging,
  CheckCircle2,
  MapPin,
  RotateCcw,
  Route as RouteIcon,
  ShieldCheck,
  Sparkles,
  Truck,
  Zap,
} from 'lucide-react';
import type {
  CollectionPoint,
  DispatchPlanResult,
  EVVehicle,
  MicrogridConfig,
  NavTab,
  RoutePlanResult,
} from '../types';
import { checkRouteFeasibility, roundTo } from '../utils/planning';

interface DashboardViewProps {
  points: CollectionPoint[];
  vehicles: EVVehicle[];
  routePlan: RoutePlanResult | null;
  microgrid: MicrogridConfig;
  dispatchPlan: DispatchPlanResult | null;
  onReloadSampleData: () => void;
  onNavigate: (tab: NavTab) => void;
}

export function DashboardView({
  points,
  vehicles,
  routePlan,
  microgrid,
  dispatchPlan,
  onReloadSampleData,
  onNavigate,
}: DashboardViewProps) {
  const feasibility = checkRouteFeasibility(points, vehicles);
  const urgentStopsCount = points.filter((p) => p.fill_level_pct > 80).length;
  const routesCount = routePlan ? routePlan.routes.length : 0;
  const plannedEnergyKwh = routePlan ? roundTo(routePlan.total_energy_kwh, 2) : 0;

  const riskStyles = {
    Low: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Medium: 'bg-amber-50 text-amber-800 border-amber-200',
    High: 'bg-red-50 text-red-700 border-red-200',
  };

  return (
    <div className="space-y-8">
      {/* Overview Banner */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-2.5">
            <div className="flex flex-col gap-1 text-xs font-medium text-emerald-700 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2">
              <span>UN SDG 11 · Sustainable Cities & Communities</span>
              <span aria-hidden="true" className="hidden text-slate-300 sm:inline">
                /
              </span>
              <span className="text-sky-700">USC SDG 19 · Off-Grid Renewable Microgrids</span>
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl [text-wrap:balance]">
              Barangay Waste Routing &amp; Microgrid Operations
            </h1>
            <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
              Coordinate Ate Maria&apos;s electric waste-truck collection loops and feed the
              fleet&apos;s charging demand directly into the island solar-battery-diesel
              dispatch schedule.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onReloadSampleData}
              className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
            >
              <RotateCcw className="h-4 w-4 text-slate-500" aria-hidden="true" />
              Reload Sample Data
            </button>
            <button
              type="button"
              onClick={() => onNavigate('routes')}
              className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
            >
              Open Route Planner
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* 4 KPI Cards */}
      <section aria-label="Operational Key Performance Indicators">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {/* KPI 1: Total Estimated Waste */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Total Estimated Waste</span>
              <MapPin className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                {feasibility.totalWasteKg.toLocaleString()} kg
              </span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600">
              <span
                className={`whitespace-nowrap ${
                  urgentStopsCount > 0
                    ? 'font-medium text-red-700'
                    : 'font-medium text-emerald-700'
                }`}
              >
                {urgentStopsCount} urgent (&gt;80%)
              </span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="whitespace-nowrap tabular-nums">
                {points.length} {points.length === 1 ? 'stop' : 'stops'}
              </span>
            </div>
          </div>

          {/* KPI 2: EV Fleet Capacity */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>EV Fleet Capacity</span>
              <Truck className="h-4 w-4 text-sky-600" aria-hidden="true" />
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                {feasibility.totalCapacityKg.toLocaleString()} kg
              </span>
            </div>
            <div className="mt-2 flex items-center gap-2 text-xs">
              {feasibility.feasible ? (
                <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Sufficient capacity
                </span>
              ) : (
                <span className="font-medium text-red-700">Capacity deficit</span>
              )}
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="text-slate-600 tabular-nums">
                {vehicles.length} {vehicles.length === 1 ? 'truck' : 'trucks'}
              </span>
            </div>
          </div>

          {/* KPI 3: Routes Planned */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Routes Planned</span>
              <RouteIcon className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                {routesCount}
              </span>
              <span className="text-xs text-slate-500">active loops</span>
            </div>
            <div className="mt-2 flex items-center gap-2 text-xs text-slate-600">
              <span className="font-mono font-medium text-sky-700 tabular-nums">
                {plannedEnergyKwh} kWh
              </span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span>total EV energy</span>
            </div>
          </div>

          {/* KPI 4: Microgrid Status */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Microgrid Status</span>
              <BatteryCharging className="h-4 w-4 text-sky-600" aria-hidden="true" />
            </div>
            <div className="mt-3 flex items-center gap-2.5">
              {dispatchPlan ? (
                <span
                  className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-sm font-semibold ${
                    riskStyles[dispatchPlan.risk_level]
                  }`}
                >
                  {dispatchPlan.risk_level} Risk
                </span>
              ) : (
                <span className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                  {microgrid.battery_soc_pct}% SoC
                </span>
              )}
            </div>
            <div className="mt-2 flex items-center gap-2 text-xs text-slate-600">
              <span className="tabular-nums">
                {microgrid.battery_capacity_kwh} kWh bank
              </span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="tabular-nums">
                {microgrid.ev_charging_demand_kwh} kWh EV load
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Workflow Guide + System Safeguards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-2">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Daily Coordinator Workflow
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Follow these steps each morning to dispatch electric trucks and balance island power.
          </p>

          <div className="mt-5 divide-y divide-slate-100">
            <div className="flex flex-col justify-between gap-3 py-3.5 first:pt-0 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  01. Verify Barangay Stops &amp; EV Fleet
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  Confirm fill levels (&gt;80% urgent bins) and available electric trucks before
                  routing.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('points')}
                className="shrink-0 self-start whitespace-nowrap rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 sm:self-center"
              >
                Review Stops
              </button>
            </div>

            <div className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  02. Optimize EV Collection Routes (SDG 11)
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  Generate depot-to-depot routes and transfer total kWh charging demand to the
                  microgrid.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('routes')}
                className="shrink-0 self-start whitespace-nowrap rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-100 sm:self-center"
              >
                Plan Routes
              </button>
            </div>

            <div className="flex flex-col justify-between gap-3 py-3.5 last:pb-0 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  03. Schedule Microgrid &amp; Brief the Team (SDG 19)
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  Charge EVs during surplus solar hours, protect the 20% battery floor, and review
                  the plain-language briefing.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2 self-start sm:self-center">
                <button
                  type="button"
                  onClick={() => onNavigate('microgrid')}
                  className="whitespace-nowrap rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-700 transition-colors hover:bg-sky-100"
                >
                  <Zap className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                  Microgrid
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('explainer')}
                  className="whitespace-nowrap rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  <Sparkles className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                  Explainer
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-600" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-slate-900">
              Operational Safeguards
            </h2>
          </div>
          <ul className="mt-4 space-y-3 text-xs leading-relaxed text-slate-600">
            <li className="border-b border-slate-100 pb-2.5">
              <span className="font-semibold text-slate-800">Pre-flight Capacity Gate:</span>{' '}
              Blocks route generation immediately if waste exceeds fleet or single-truck capacity.
            </li>
            <li className="border-b border-slate-100 pb-2.5">
              <span className="font-semibold text-slate-800">Deterministic Math Check:</span>{' '}
              Haversine distances, truck loads, and kWh energy are recomputed and verified after AI
              routing.
            </li>
            <li className="border-b border-slate-100 pb-2.5">
              <span className="font-semibold text-slate-800">20% Battery Reserve Floor:</span>{' '}
              Microgrid dispatch protects battery longevity and prioritizes solar EV charging windows.
            </li>
            <li>
              <span className="font-semibold text-slate-800">Server-Side AI Isolation:</span>{' '}
              All Gemini requests run securely through the backend with strict JSON schemas.
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
