import type {
  CollectionPoint,
  Coordinates,
  EVVehicle,
  MicrogridConfig,
  PlannedRoute,
  RoutePlanResult,
} from '../types';

const EARTH_RADIUS_KM = 6371;

export function roundTo(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function haversineKm(a: Coordinates, b: Coordinates): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);

  const h =
    sinDLat * sinDLat +
    Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return EARTH_RADIUS_KM * c;
}

export interface DistanceMatrix {
  nodes: string[];
  matrixKm: Record<string, Record<string, number>>;
}

export function buildDistanceMatrix(
  depot: Coordinates,
  points: CollectionPoint[]
): DistanceMatrix {
  const coordsById: Record<string, Coordinates> = {
    DEPOT: depot,
  };
  for (const p of points) {
    coordsById[p.id] = { lat: p.lat, lng: p.lng };
  }

  const nodes = ['DEPOT', ...points.map((p) => p.id)];
  const matrixKm: Record<string, Record<string, number>> = {};

  for (const from of nodes) {
    matrixKm[from] = {};
    for (const to of nodes) {
      matrixKm[from][to] =
        from === to ? 0 : roundTo(haversineKm(coordsById[from], coordsById[to]), 3);
    }
  }

  return { nodes, matrixKm };
}

export interface FeasibilityResult {
  feasible: boolean;
  reasons: string[];
  totalWasteKg: number;
  totalCapacityKg: number;
  maxVehicleCapacityKg: number;
}

export function checkRouteFeasibility(
  points: CollectionPoint[],
  vehicles: EVVehicle[]
): FeasibilityResult {
  const totalWasteKg = points.reduce((sum, p) => sum + p.estimated_kg, 0);
  const totalCapacityKg = vehicles.reduce((sum, v) => sum + v.capacity_kg, 0);
  const maxVehicleCapacityKg = vehicles.reduce(
    (max, v) => Math.max(max, v.capacity_kg),
    0
  );

  const reasons: string[] = [];

  if (points.length === 0) {
    reasons.push('Add at least one collection point before generating routes.');
  }
  if (vehicles.length === 0) {
    reasons.push('Add at least one EV collection truck before generating routes.');
  }
  if (points.length > 0 && vehicles.length > 0) {
    if (totalWasteKg > totalCapacityKg) {
      reasons.push(
        `Total estimated waste (${roundTo(totalWasteKg, 1)} kg) exceeds combined EV fleet capacity (${roundTo(totalCapacityKg, 1)} kg).`
      );
    }
    const oversizedStops = points.filter(
      (p) => p.estimated_kg > maxVehicleCapacityKg
    );
    for (const stop of oversizedStops) {
      reasons.push(
        `Stop ${stop.id} (${stop.name}) has ${stop.estimated_kg} kg of waste, which exceeds the largest truck capacity (${maxVehicleCapacityKg} kg).`
      );
    }
  }

  return {
    feasible: reasons.length === 0,
    reasons,
    totalWasteKg: roundTo(totalWasteKg, 1),
    totalCapacityKg: roundTo(totalCapacityKg, 1),
    maxVehicleCapacityKg,
  };
}

export function computeRouteDistanceKm(
  depot: Coordinates,
  pointMap: Map<string, CollectionPoint>,
  stopOrder: string[]
): number {
  if (stopOrder.length === 0) return 0;

  let distance = 0;
  let current: Coordinates = depot;

  for (const stopId of stopOrder) {
    const pt = pointMap.get(stopId);
    if (!pt) {
      throw new Error(`Unknown collection point "${stopId}" in stop_order.`);
    }
    distance += haversineKm(current, { lat: pt.lat, lng: pt.lng });
    current = { lat: pt.lat, lng: pt.lng };
  }

  distance += haversineKm(current, depot);
  return roundTo(distance, 2);
}

export interface RouteValidationSuccess {
  ok: true;
  plan: RoutePlanResult;
}

export interface RouteValidationError {
  ok: false;
  errors: string[];
}

export function validateAndNormalizeRoutePlan(
  raw: unknown,
  depot: Coordinates,
  points: CollectionPoint[],
  vehicles: EVVehicle[]
): RouteValidationSuccess | RouteValidationError {
  const errors: string[] = [];

  if (!raw || typeof raw !== 'object') {
    return { ok: false, errors: ['AI returned an empty or non-object route response.'] };
  }

  const candidate = raw as {
    routes?: unknown;
    organic_waste_kg?: unknown;
    priority_stops?: unknown;
    warnings?: unknown;
    reasoning_summary?: unknown;
  };

  if (!Array.isArray(candidate.routes)) {
    return { ok: false, errors: ['AI response is missing a valid "routes" array.'] };
  }

  const pointMap = new Map<string, CollectionPoint>();
  for (const p of points) pointMap.set(p.id, p);

  const vehicleMap = new Map<string, EVVehicle>();
  for (const v of vehicles) vehicleMap.set(v.id, v);

  const seenVehicles = new Set<string>();
  const assignedStops = new Map<string, number>();
  const normalizedRoutes: PlannedRoute[] = [];

  for (const rawRoute of candidate.routes) {
    if (!rawRoute || typeof rawRoute !== 'object') {
      errors.push('Route entry is malformed.');
      continue;
    }

    const r = rawRoute as {
      vehicle_id?: unknown;
      stop_order?: unknown;
    };

    if (typeof r.vehicle_id !== 'string' || !vehicleMap.has(r.vehicle_id)) {
      errors.push(`Unknown vehicle "${String(r.vehicle_id)}" returned in route plan.`);
      continue;
    }

    if (seenVehicles.has(r.vehicle_id)) {
      errors.push(`Vehicle "${r.vehicle_id}" appeared in multiple route entries.`);
      continue;
    }
    seenVehicles.add(r.vehicle_id);

    if (!Array.isArray(r.stop_order)) {
      errors.push(`Route for ${r.vehicle_id} is missing "stop_order".`);
      continue;
    }

    const cleanStopOrder: string[] = [];
    for (const stop of r.stop_order) {
      if (typeof stop !== 'string') {
        errors.push(`Route for ${r.vehicle_id} contains a non-string stop ID.`);
        continue;
      }
      if (stop === 'DEPOT') {
        errors.push(`Route for ${r.vehicle_id} listed DEPOT inside stop_order.`);
        continue;
      }
      if (!pointMap.has(stop)) {
        errors.push(`Route for ${r.vehicle_id} references unknown stop "${stop}".`);
        continue;
      }
      cleanStopOrder.push(stop);
      assignedStops.set(stop, (assignedStops.get(stop) ?? 0) + 1);
    }

    const vehicle = vehicleMap.get(r.vehicle_id)!;
    const totalLoadKg = roundTo(
      cleanStopOrder.reduce((sum, id) => sum + (pointMap.get(id)?.estimated_kg ?? 0), 0),
      2
    );

    let estimatedDistanceKm = 0;
    try {
      estimatedDistanceKm = computeRouteDistanceKm(depot, pointMap, cleanStopOrder);
    } catch (err) {
      errors.push(err instanceof Error ? err.message : 'Failed to compute route distance.');
    }

    const estimatedEnergyKwh = roundTo(estimatedDistanceKm * vehicle.kwh_per_km, 2);

    if (totalLoadKg > vehicle.capacity_kg) {
      errors.push(
        `Route for ${vehicle.id} is overloaded: ${totalLoadKg} kg exceeds ${vehicle.capacity_kg} kg capacity.`
      );
    }

    if (estimatedDistanceKm > vehicle.range_km) {
      errors.push(
        `Route for ${vehicle.id} exceeds battery range: ${estimatedDistanceKm} km > ${vehicle.range_km} km.`
      );
    }

    normalizedRoutes.push({
      vehicle_id: vehicle.id,
      stop_order: cleanStopOrder,
      total_load_kg: totalLoadKg,
      estimated_distance_km: estimatedDistanceKm,
      estimated_energy_kwh: estimatedEnergyKwh,
    });
  }

  for (const p of points) {
    const count = assignedStops.get(p.id) ?? 0;
    if (count === 0) {
      errors.push(`Collection point ${p.id} (${p.name}) was not assigned to any vehicle.`);
    } else if (count > 1) {
      errors.push(`Collection point ${p.id} (${p.name}) was assigned ${count} times.`);
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const totalEnergyKwh = roundTo(
    normalizedRoutes.reduce((sum, r) => sum + r.estimated_energy_kwh, 0),
    2
  );

  const warnings = Array.isArray(candidate.warnings)
    ? candidate.warnings.filter((w): w is string => typeof w === 'string' && w.trim().length > 0)
    : [];

  const priorityStops = Array.isArray(candidate.priority_stops)
    ? candidate.priority_stops.filter((s): s is string => typeof s === 'string' && pointMap.has(s))
    : points.filter((p) => p.fill_level_pct > 80).map((p) => p.id);

  const organicWasteKg =
    typeof candidate.organic_waste_kg === 'number' && Number.isFinite(candidate.organic_waste_kg)
      ? roundTo(candidate.organic_waste_kg, 1)
      : undefined;

  const reasoningSummary =
    typeof candidate.reasoning_summary === 'string' && candidate.reasoning_summary.trim().length > 0
      ? candidate.reasoning_summary.trim()
      : 'Routes ordered by fill priority and shortest Haversine loop from the barangay depot.';

  return {
    ok: true,
    plan: {
      routes: normalizedRoutes,
      organic_waste_kg: organicWasteKg,
      priority_stops: priorityStops,
      warnings,
      reasoning_summary: reasoningSummary,
      total_energy_kwh: totalEnergyKwh,
    },
  };
}

export function validateDepotCoordinates(depot: Coordinates): string | null {
  if (!Number.isFinite(depot.lat) || depot.lat < -90 || depot.lat > 90) {
    return 'Depot latitude must be between -90 and 90.';
  }
  if (!Number.isFinite(depot.lng) || depot.lng < -180 || depot.lng > 180) {
    return 'Depot longitude must be between -180 and 180.';
  }
  return null;
}

export function validateCollectionPointInput(
  point: CollectionPoint,
  existingIds: string[],
  editingId: string | null
): Record<string, string> {
  const errors: Record<string, string> = {};
  const id = point.id.trim();
  const name = point.name.trim();

  if (!id) {
    errors.id = 'Point ID is required.';
  } else if (id.toUpperCase() === 'DEPOT') {
    errors.id = 'DEPOT is a reserved identifier.';
  } else if (
    existingIds.some(
      (existing) => existing.toLowerCase() === id.toLowerCase() && existing !== editingId
    )
  ) {
    errors.id = `ID "${id}" already exists.`;
  }

  if (!name) {
    errors.name = 'Location name is required.';
  }

  if (!Number.isFinite(point.lat) || point.lat < -90 || point.lat > 90) {
    errors.lat = 'Latitude must be between -90 and 90.';
  }

  if (!Number.isFinite(point.lng) || point.lng < -180 || point.lng > 180) {
    errors.lng = 'Longitude must be between -180 and 180.';
  }

  if (!Number.isFinite(point.estimated_kg) || point.estimated_kg < 0) {
    errors.estimated_kg = 'Estimated waste (kg) must be 0 or greater.';
  }

  if (
    !Number.isFinite(point.fill_level_pct) ||
    point.fill_level_pct < 0 ||
    point.fill_level_pct > 100
  ) {
    errors.fill_level_pct = 'Fill level must be between 0% and 100%.';
  }

  return errors;
}

export function validateVehicleInput(
  vehicle: EVVehicle,
  existingIds: string[],
  editingId: string | null
): Record<string, string> {
  const errors: Record<string, string> = {};
  const id = vehicle.id.trim();

  if (!id) {
    errors.id = 'Vehicle ID is required.';
  } else if (
    existingIds.some(
      (existing) => existing.toLowerCase() === id.toLowerCase() && existing !== editingId
    )
  ) {
    errors.id = `Vehicle ID "${id}" already exists.`;
  }

  if (!Number.isFinite(vehicle.capacity_kg) || vehicle.capacity_kg <= 0) {
    errors.capacity_kg = 'Capacity must be greater than 0 kg.';
  }

  if (!Number.isFinite(vehicle.range_km) || vehicle.range_km <= 0) {
    errors.range_km = 'Range must be greater than 0 km.';
  }

  if (!Number.isFinite(vehicle.kwh_per_km) || vehicle.kwh_per_km <= 0) {
    errors.kwh_per_km = 'Energy rate must be greater than 0 kWh/km.';
  }

  return errors;
}

export function validateMicrogridInput(config: MicrogridConfig): string[] {
  const errors: string[] = [];

  if (!Number.isFinite(config.ev_charging_demand_kwh) || config.ev_charging_demand_kwh < 0) {
    errors.push('EV charging demand must be 0 kWh or greater.');
  }
  if (!Number.isFinite(config.battery_capacity_kwh) || config.battery_capacity_kwh <= 0) {
    errors.push('Battery capacity must be greater than 0 kWh.');
  }
  if (
    !Number.isFinite(config.battery_soc_pct) ||
    config.battery_soc_pct < 0 ||
    config.battery_soc_pct > 100
  ) {
    errors.push('Battery SoC must be between 0% and 100%.');
  }
  if (!Number.isFinite(config.generator_capacity_kw) || config.generator_capacity_kw < 0) {
    errors.push('Generator capacity must be 0 kW or greater.');
  }
  if (!Array.isArray(config.forecast) || config.forecast.length === 0) {
    errors.push('At least one forecast time block is required.');
  } else {
    config.forecast.forEach((slot, idx) => {
      if (!slot.time_block.trim()) {
        errors.push(`Row ${idx + 1}: Time block is required.`);
      }
      if (!Number.isFinite(slot.cloud_cover_pct) || slot.cloud_cover_pct < 0 || slot.cloud_cover_pct > 100) {
        errors.push(`Row ${idx + 1}: Cloud cover must be between 0% and 100%.`);
      }
      if (!Number.isFinite(slot.expected_solar_kw) || slot.expected_solar_kw < 0) {
        errors.push(`Row ${idx + 1}: Expected solar kW must be 0 or greater.`);
      }
      if (!Number.isFinite(slot.load_kw) || slot.load_kw < 0) {
        errors.push(`Row ${idx + 1}: Past usage load kW must be 0 or greater.`);
      }
    });
  }

  return errors;
}
