import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BatteryCharging,
  CheckCircle2,
  ShieldAlert,
  Sun,
  Zap,
} from 'lucide-react';
import type {
  DispatchPlanResult,
  ForecastSlot,
  MicrogridConfig,
} from '../types';
import { validateMicrogridInput } from '../utils/planning';
import { getApiUrl, readApiError } from '../utils/api';

interface MicrogridPlannerViewProps {
  config: MicrogridConfig;
  syncedEnergyKwh: number | null;
  dispatchPlan: DispatchPlanResult | null;
  onUpdateConfig: (next: MicrogridConfig) => void;
  onSetDispatchPlan: (plan: DispatchPlanResult) => void;
}

export function MicrogridPlannerView({
  config,
  syncedEnergyKwh,
  dispatchPlan,
  onUpdateConfig,
  onSetDispatchPlan,
}: MicrogridPlannerViewProps) {
  const [loading, setLoading] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [apiError, setApiError] = useState<string | null>(null);

  const updateField = (
    field: keyof Omit<MicrogridConfig, 'forecast'>,
    rawValue: string
  ) => {
    const val = rawValue === '' ? Number.NaN : Number(rawValue);
    onUpdateConfig({ ...config, [field]: val });
  };

  const updateForecastRow = (
    index: number,
    field: keyof ForecastSlot,
    rawValue: string
  ) => {
    const nextForecast = config.forecast.map((row, idx) => {
      if (idx !== index) return row;
      if (field === 'time_block') {
        return { ...row, time_block: rawValue };
      }
      return { ...row, [field]: rawValue === '' ? Number.NaN : Number(rawValue) };
    });
    onUpdateConfig({ ...config, forecast: nextForecast });
  };

  const handleGenerateDispatch = async () => {
    const errs = validateMicrogridInput(config);
    if (errs.length > 0) {
      setValidationErrors(errs);
      return;
    }

    setValidationErrors([]);
    setApiError(null);
    setLoading(true);

    try {
      const response = await fetch(getApiUrl('/api/plan-dispatch'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });

      if (!response.ok) {
        const err = await readApiError(response, 'Unable to generate microgrid dispatch plan.');
        setApiError(err.error);
        if (err.reasons.length > 0) {
          setValidationErrors(err.reasons);
        }
        return;
      }

      const payload = (await response.json()) as {
        plan?: DispatchPlanResult;
      };

      if (!payload.plan) {
        setApiError('Unable to generate microgrid dispatch plan.');
        return;
      }

      onSetDispatchPlan(payload.plan);
    } catch {
      setApiError('Network error while connecting to the GreenLoop microgrid server.');
    } finally {
      setLoading(false);
    }
  };

  const riskBadge = (risk: DispatchPlanResult['risk_level']) => {
    if (risk === 'Low') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          Low Blackout Risk
        </span>
      );
    }
    if (risk === 'Medium') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-3 py-1 text-sm font-semibold text-amber-800">
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          Medium Blackout Risk
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-3 py-1 text-sm font-semibold text-red-700">
        <ShieldAlert className="h-4 w-4" aria-hidden="true" />
        High Blackout Risk
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="text-xs font-medium text-sky-700">
            Module B · USC SDG 19 Off-Grid Renewable Microgrids
          </div>
          <h1 className="mt-0.5 font-display text-2xl font-bold text-slate-900">
            Microgrid Dispatch Planner
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Prioritizes solar power, protects the 20% minimum battery SoC, and schedules EV truck
            charging during surplus solar windows.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={handleGenerateDispatch}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-sky-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
        >
          <Zap className="h-4 w-4" aria-hidden="true" />
          {loading ? 'Generating Dispatch Plan...' : 'Generate Dispatch Plan'}
        </button>
      </div>

      {/* Validation & API Errors */}
      {validationErrors.length > 0 && (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900"
        >
          <p className="text-sm font-semibold">Check Microgrid Inputs</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs">
            {validationErrors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {apiError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-900"
        >
          <div className="flex items-center gap-2 text-sm font-semibold">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
            <span>{apiError}</span>
          </div>
        </div>
      )}

      {/* System Parameters */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BatteryCharging className="h-4 w-4 text-sky-600" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-slate-900">
              Microgrid Assets &amp; EV Charging Demand
            </h2>
          </div>
          {syncedEnergyKwh !== null && (
            <span className="text-xs font-medium text-emerald-700 tabular-nums">
              Synced from Route Planner: {syncedEnergyKwh} kWh
            </span>
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="mg-ev-demand" className="block text-xs font-medium text-slate-700">
              EV Charging Demand (kWh)
            </label>
            <input
              id="mg-ev-demand"
              type="number"
              step="0.1"
              min="0"
              value={Number.isNaN(config.ev_charging_demand_kwh) ? '' : config.ev_charging_demand_kwh}
              onChange={(e) => updateField('ev_charging_demand_kwh', e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="mg-bat-cap" className="block text-xs font-medium text-slate-700">
              Battery Capacity (kWh)
            </label>
            <input
              id="mg-bat-cap"
              type="number"
              step="1"
              min="1"
              value={Number.isNaN(config.battery_capacity_kwh) ? '' : config.battery_capacity_kwh}
              onChange={(e) => updateField('battery_capacity_kwh', e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="mg-bat-soc" className="block text-xs font-medium text-slate-700">
              Battery SoC (%)
            </label>
            <input
              id="mg-bat-soc"
              type="number"
              step="1"
              min="0"
              max="100"
              value={Number.isNaN(config.battery_soc_pct) ? '' : config.battery_soc_pct}
              onChange={(e) => updateField('battery_soc_pct', e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="mg-gen-cap" className="block text-xs font-medium text-slate-700">
              Diesel Generator Capacity (kW)
            </label>
            <input
              id="mg-gen-cap"
              type="number"
              step="1"
              min="0"
              value={Number.isNaN(config.generator_capacity_kw) ? '' : config.generator_capacity_kw}
              onChange={(e) => updateField('generator_capacity_kw', e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Editable 5-row Forecast Table */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center gap-2 border-b border-slate-200 p-5">
          <Sun className="h-4 w-4 text-amber-600" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-slate-900">
            Hourly Solar Forecast &amp; Past Usage
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-600">
                <th className="px-5 py-3">Time Block</th>
                <th className="px-5 py-3">Cloud Cover (%)</th>
                <th className="px-5 py-3">Expected Solar (kW)</th>
                <th className="px-5 py-3">Past Usage Load (kW)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {config.forecast.map((row, idx) => (
                <tr key={idx}>
                  <td className="px-5 py-2.5">
                    <label htmlFor={`slot-time-${idx}`} className="sr-only">
                      Time block row {idx + 1}
                    </label>
                    <input
                      id={`slot-time-${idx}`}
                      type="text"
                      value={row.time_block}
                      onChange={(e) => updateForecastRow(idx, 'time_block', e.target.value)}
                      className="w-36 rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
                    />
                  </td>
                  <td className="px-5 py-2.5">
                    <label htmlFor={`slot-cloud-${idx}`} className="sr-only">
                      Cloud cover percent row {idx + 1}
                    </label>
                    <input
                      id={`slot-cloud-${idx}`}
                      type="number"
                      min="0"
                      max="100"
                      value={Number.isNaN(row.cloud_cover_pct) ? '' : row.cloud_cover_pct}
                      onChange={(e) => updateForecastRow(idx, 'cloud_cover_pct', e.target.value)}
                      className="w-28 rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
                    />
                  </td>
                  <td className="px-5 py-2.5">
                    <label htmlFor={`slot-solar-${idx}`} className="sr-only">
                      Expected solar kW row {idx + 1}
                    </label>
                    <input
                      id={`slot-solar-${idx}`}
                      type="number"
                      min="0"
                      step="0.5"
                      value={Number.isNaN(row.expected_solar_kw) ? '' : row.expected_solar_kw}
                      onChange={(e) => updateForecastRow(idx, 'expected_solar_kw', e.target.value)}
                      className="w-28 rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
                    />
                  </td>
                  <td className="px-5 py-2.5">
                    <label htmlFor={`slot-load-${idx}`} className="sr-only">
                      Past usage load kW row {idx + 1}
                    </label>
                    <input
                      id={`slot-load-${idx}`}
                      type="number"
                      min="0"
                      step="0.5"
                      value={Number.isNaN(row.load_kw) ? '' : row.load_kw}
                      onChange={(e) => updateForecastRow(idx, 'load_kw', e.target.value)}
                      className="w-28 rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Loading Skeleton */}
      {loading && (
        <div
          className="animate-pulse space-y-4 rounded-xl border border-slate-200 bg-white p-6"
          aria-label="Loading dispatch plan"
        >
          <div className="flex items-center justify-between">
            <div className="h-7 w-40 rounded bg-slate-200" />
            <div className="h-6 w-32 rounded bg-slate-200" />
          </div>
          <div className="space-y-2.5 pt-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="h-10 w-full rounded bg-slate-100" />
            ))}
          </div>
        </div>
      )}

      {/* Dispatch Output */}
      {!loading && dispatchPlan && (
        <div className="space-y-6">
          <section className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-3">
              {riskBadge(dispatchPlan.risk_level)}
              {typeof dispatchPlan.expected_generator_hours === 'number' && (
                <span className="text-sm text-slate-700 tabular-nums">
                  Expected diesel runtime:{' '}
                  <strong className="font-mono text-slate-900">
                    {dispatchPlan.expected_generator_hours} hrs
                  </strong>
                </span>
              )}
            </div>
            <span className="text-xs text-slate-500">
              Minimum battery reserve floor: 20% SoC
            </span>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 p-5">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Hourly Dispatch Timeline
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-600">
                    <th className="px-5 py-3">Time Block</th>
                    <th className="px-5 py-3 text-right">Solar (kW)</th>
                    <th className="px-5 py-3">Battery Action</th>
                    <th className="px-5 py-3">Diesel Generator</th>
                    <th className="px-5 py-3">EV Charging</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dispatchPlan.dispatch_plan.map((slot) => (
                    <tr key={slot.time_block} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-900">
                        {slot.time_block}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-slate-900 tabular-nums">
                        {typeof slot.solar_kw === 'number' ? `${slot.solar_kw} kW` : '—'}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${
                            slot.battery_action === 'Charge'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : slot.battery_action === 'Discharge'
                                ? 'border-sky-200 bg-sky-50 text-sky-700'
                                : 'border-slate-200 bg-slate-50 text-slate-600'
                          }`}
                        >
                          {slot.battery_action}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        {slot.generator_on ? (
                          <span className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
                            On (Backup)
                          </span>
                        ) : (
                          <span className="text-xs text-slate-500">Off</span>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        {slot.ev_charging ? (
                          <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                            Charging Window
                          </span>
                        ) : (
                          <span className="text-xs text-slate-500">Idle</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Coordinator Action Items
              </h2>
              <ul className="mt-3 list-disc space-y-2 pl-4 text-sm text-slate-700">
                {dispatchPlan.action_items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Grid Warnings
              </h2>
              {!dispatchPlan.warnings || dispatchPlan.warnings.length === 0 ? (
                <p className="mt-3 text-sm text-emerald-700">
                  No grid stability or reserve warnings reported.
                </p>
              ) : (
                <ul className="mt-3 list-disc space-y-2 pl-4 text-sm text-amber-800">
                  {dispatchPlan.warnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
