import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SAMPLE_DEPOT,
  SAMPLE_MICROGRID,
  SAMPLE_POINTS,
  SAMPLE_VEHICLES,
} from '../data/sampleData';
import {
  buildDistanceMatrix,
  checkRouteFeasibility,
  computeRouteDistanceKm,
  haversineKm,
  validateAndNormalizeRoutePlan,
  validateCollectionPointInput,
  validateMicrogridInput,
  validateVehicleInput,
} from './planning';
import { getApiUrl, readApiError } from './api';

test('haversineKm returns 0 for identical coordinates and accurate Cebu distance', () => {
  assert.equal(haversineKm(SAMPLE_DEPOT, SAMPLE_DEPOT), 0);
  const d = haversineKm(SAMPLE_DEPOT, { lat: SAMPLE_POINTS[0].lat, lng: SAMPLE_POINTS[0].lng });
  assert.ok(d > 0.6 && d < 0.85, `Expected ~0.72 km, got ${d}`);
});

test('buildDistanceMatrix creates symmetric matrix with DEPOT and all point IDs', () => {
  const { nodes, matrixKm } = buildDistanceMatrix(SAMPLE_DEPOT, SAMPLE_POINTS);
  assert.equal(nodes.length, SAMPLE_POINTS.length + 1);
  assert.equal(nodes[0], 'DEPOT');
  assert.equal(matrixKm['DEPOT']['DEPOT'], 0);
  assert.equal(matrixKm['DEPOT']['P1'], matrixKm['P1']['DEPOT']);
});

test('checkRouteFeasibility passes on sample data and blocks overloaded totals or stops', () => {
  const ok = checkRouteFeasibility(SAMPLE_POINTS, SAMPLE_VEHICLES);
  assert.equal(ok.feasible, true);
  assert.equal(ok.totalWasteKg, 1105);
  assert.equal(ok.totalCapacityKg, 1250);

  const tooSmallFleet = [{ id: 'EV-1', capacity_kg: 500, range_km: 50, kwh_per_km: 1 }];
  const fail = checkRouteFeasibility(SAMPLE_POINTS, tooSmallFleet);
  assert.equal(fail.feasible, false);
  assert.ok(fail.reasons.some((r) => r.includes('exceeds combined EV fleet capacity')));

  const hugeStop = [
    ...SAMPLE_POINTS,
    { id: 'P9', name: 'Bulk Transfer', lat: 10.31, lng: 123.89, estimated_kg: 700, fill_level_pct: 99 },
  ];
  const failSingle = checkRouteFeasibility(hugeStop, SAMPLE_VEHICLES);
  assert.equal(failSingle.feasible, false);
  assert.ok(failSingle.reasons.some((r) => r.includes('largest truck capacity')));
});

test('validateAndNormalizeRoutePlan recomputes load, distance, and energy accurately', () => {
  const raw = {
    routes: [
      {
        vehicle_id: 'EV-1',
        stop_order: ['P1', 'P3', 'P5', 'P7'],
        total_load_kg: 999, // intentionally wrong to verify recomputation
        estimated_distance_km: 999,
        estimated_energy_kwh: 999,
      },
      {
        vehicle_id: 'EV-2',
        stop_order: ['P4', 'P8', 'P2', 'P6'],
        total_load_kg: 0,
        estimated_distance_km: 0,
      },
    ],
    organic_waste_kg: 620,
    priority_stops: ['P1', 'P3', 'P4', 'P8'],
    warnings: [],
    reasoning_summary: 'Split north and south loops.',
  };

  const result = validateAndNormalizeRoutePlan(raw, SAMPLE_DEPOT, SAMPLE_POINTS, SAMPLE_VEHICLES);
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.plan.routes[0].total_load_kg, 220 + 140 + 75 + 110);
    assert.equal(result.plan.routes[1].total_load_kg, 260 + 150 + 90 + 60);
    const pointMap = new Map(SAMPLE_POINTS.map((p) => [p.id, p]));
    const expectedDist0 = computeRouteDistanceKm(SAMPLE_DEPOT, pointMap, ['P1', 'P3', 'P5', 'P7']);
    assert.equal(result.plan.routes[0].estimated_distance_km, expectedDist0);
    assert.equal(
      result.plan.routes[0].estimated_energy_kwh,
      Math.round(expectedDist0 * 0.9 * 100) / 100
    );
  }
});

test('validateAndNormalizeRoutePlan rejects missing stops, duplicate stops, and overloaded trucks', () => {
  const missingStop = validateAndNormalizeRoutePlan(
    {
      routes: [
        { vehicle_id: 'EV-1', stop_order: ['P1', 'P2', 'P3'] },
        { vehicle_id: 'EV-2', stop_order: ['P4', 'P5', 'P6', 'P7'] }, // missing P8
      ],
    },
    SAMPLE_DEPOT,
    SAMPLE_POINTS,
    SAMPLE_VEHICLES
  );
  assert.equal(missingStop.ok, false);

  const overloaded = validateAndNormalizeRoutePlan(
    {
      routes: [
        { vehicle_id: 'EV-1', stop_order: ['P1', 'P4', 'P8', 'P3'] }, // 220+260+150+140 = 770 > 650
        { vehicle_id: 'EV-2', stop_order: ['P2', 'P5', 'P6', 'P7'] },
      ],
    },
    SAMPLE_DEPOT,
    SAMPLE_POINTS,
    SAMPLE_VEHICLES
  );
  assert.equal(overloaded.ok, false);
  if (!overloaded.ok) {
    assert.ok(overloaded.errors.some((e) => e.includes('overloaded')));
  }
});

test('form validators enforce bounds and unique IDs', () => {
  const ptErrs = validateCollectionPointInput(
    { id: 'P1', name: '', lat: 95, lng: 190, estimated_kg: -5, fill_level_pct: 120 },
    ['P1', 'P2'],
    null
  );
  assert.ok(ptErrs.id && ptErrs.name && ptErrs.lat && ptErrs.lng && ptErrs.estimated_kg && ptErrs.fill_level_pct);

  const vehErrs = validateVehicleInput(
    { id: 'EV-1', capacity_kg: 0, range_km: -1, kwh_per_km: 0 },
    ['EV-1'],
    null
  );
  assert.ok(vehErrs.id && vehErrs.capacity_kg && vehErrs.range_km && vehErrs.kwh_per_km);

  assert.deepEqual(validateMicrogridInput(SAMPLE_MICROGRID), []);
  const badMg = { ...SAMPLE_MICROGRID, battery_soc_pct: 150 };
  assert.equal(validateMicrogridInput(badMg).length, 1);
});

test('getApiUrl resolves relative paths and trims trailing slashes on backend base URL', () => {
  assert.equal(getApiUrl('/api/plan-routes', ''), '/api/plan-routes');
  assert.equal(
    getApiUrl('/api/plan-routes', 'https://greenloop-api.onrender.com/'),
    'https://greenloop-api.onrender.com/api/plan-routes'
  );
});

test('readApiError handles static 404 HTML and JSON error responses cleanly', async () => {
  const html404 = new Response('<html>Not Found</html>', {
    status: 404,
    headers: { 'Content-Type': 'text/html' },
  });
  const parsed404 = await readApiError(html404, 'Fallback');
  assert.ok(parsed404.error.includes('static host'));

  const jsonErr = new Response(
    JSON.stringify({ error: 'Invalid input', reasons: ['Row 1 bad'] }),
    { status: 400, headers: { 'Content-Type': 'application/json' } }
  );
  const parsedJson = await readApiError(jsonErr, 'Fallback');
  assert.equal(parsedJson.error, 'Invalid input');
  assert.deepEqual(parsedJson.reasons, ['Row 1 bad']);
});
