export type NavTab =
  | 'dashboard'
  | 'points'
  | 'fleet'
  | 'routes'
  | 'microgrid'
  | 'explainer';

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface CollectionPoint {
  id: string;
  name: string;
  lat: number;
  lng: number;
  estimated_kg: number;
  fill_level_pct: number;
}

export interface EVVehicle {
  id: string;
  capacity_kg: number;
  range_km: number;
  kwh_per_km: number;
}

export interface PlannedRoute {
  vehicle_id: string;
  stop_order: string[];
  total_load_kg: number;
  estimated_distance_km: number;
  estimated_energy_kwh: number;
}

export interface RoutePlanResult {
  routes: PlannedRoute[];
  organic_waste_kg?: number;
  priority_stops?: string[];
  warnings: string[];
  reasoning_summary: string;
  total_energy_kwh: number;
}

export interface ForecastSlot {
  time_block: string;
  cloud_cover_pct: number;
  expected_solar_kw: number;
  load_kw: number;
}

export interface MicrogridConfig {
  ev_charging_demand_kwh: number;
  battery_capacity_kwh: number;
  battery_soc_pct: number;
  generator_capacity_kw: number;
  forecast: ForecastSlot[];
}

export interface DispatchSlot {
  time_block: string;
  solar_kw?: number;
  battery_action: 'Charge' | 'Discharge' | 'Idle';
  generator_on: boolean;
  ev_charging: boolean;
}

export interface DispatchPlanResult {
  risk_level: 'Low' | 'Medium' | 'High';
  dispatch_plan: DispatchSlot[];
  expected_generator_hours?: number;
  action_items: string[];
  warnings?: string[];
}
