import type {
  CollectionPoint,
  Coordinates,
  EVVehicle,
  MicrogridConfig,
} from '../types';

export const SAMPLE_DEPOT: Coordinates = {
  lat: 10.3157,
  lng: 123.8854,
};

export const SAMPLE_POINTS: CollectionPoint[] = [
  { id: 'P1', name: 'Purok 1 Market Corner', lat: 10.3201, lng: 123.8902, estimated_kg: 220, fill_level_pct: 92 },
  { id: 'P2', name: 'Barangay Hall', lat: 10.3123, lng: 123.8811, estimated_kg: 90, fill_level_pct: 55 },
  { id: 'P3', name: 'Elementary School', lat: 10.3250, lng: 123.8750, estimated_kg: 140, fill_level_pct: 81 },
  { id: 'P4', name: 'Fish Landing', lat: 10.3050, lng: 123.8950, estimated_kg: 260, fill_level_pct: 95 },
  { id: 'P5', name: 'Purok 4 Chapel', lat: 10.3180, lng: 123.8680, estimated_kg: 75, fill_level_pct: 40 },
  { id: 'P6', name: 'Health Center', lat: 10.3010, lng: 123.8800, estimated_kg: 60, fill_level_pct: 35 },
  { id: 'P7', name: 'Basketball Court', lat: 10.3300, lng: 123.8900, estimated_kg: 110, fill_level_pct: 70 },
  { id: 'P8', name: 'Public Plaza', lat: 10.3090, lng: 123.8990, estimated_kg: 150, fill_level_pct: 85 },
];

export const SAMPLE_VEHICLES: EVVehicle[] = [
  { id: 'EV-1', capacity_kg: 650, range_km: 40, kwh_per_km: 0.9 },
  { id: 'EV-2', capacity_kg: 600, range_km: 35, kwh_per_km: 0.8 },
];

export const SAMPLE_MICROGRID: MicrogridConfig = {
  ev_charging_demand_kwh: 0,
  battery_capacity_kwh: 60,
  battery_soc_pct: 55,
  generator_capacity_kw: 15,
  forecast: [
    { time_block: '06:00-09:00', cloud_cover_pct: 30, expected_solar_kw: 8, load_kw: 10 },
    { time_block: '09:00-12:00', cloud_cover_pct: 20, expected_solar_kw: 22, load_kw: 12 },
    { time_block: '12:00-15:00', cloud_cover_pct: 25, expected_solar_kw: 25, load_kw: 13 },
    { time_block: '15:00-18:00', cloud_cover_pct: 60, expected_solar_kw: 9, load_kw: 14 },
    { time_block: '18:00-22:00', cloud_cover_pct: 70, expected_solar_kw: 0, load_kw: 18 },
  ],
};
