import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { CollectionPoint, Coordinates, RoutePlanResult } from '../types';

export const ROUTE_COLORS = [
  '#059669', // emerald-600
  '#0284c7', // sky-600
  '#d97706', // amber-600
  '#7c3aed', // violet-600
  '#db2777', // pink-600
];

interface RouteMapProps {
  depot: Coordinates;
  points: CollectionPoint[];
  routePlan: RoutePlanResult | null;
}

function buildPopupElement(title: string, lines: string[]): HTMLElement {
  const container = document.createElement('div');
  container.className = 'text-xs leading-relaxed text-slate-800';

  const heading = document.createElement('div');
  heading.className = 'font-semibold text-slate-900 mb-1';
  heading.textContent = title;
  container.appendChild(heading);

  for (const line of lines) {
    const row = document.createElement('div');
    row.textContent = line;
    container.appendChild(row);
  }
  return container;
}

export function RouteMap({ depot, points, routePlan }: RouteMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [depot.lat, depot.lng],
      zoom: 14,
      scrollWheelZoom: false,
      zoomAnimation: false,
      fadeAnimation: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.stop();
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    const pointMap = new Map<string, CollectionPoint>();
    for (const p of points) {
      pointMap.set(p.id, p);
    }

    const stopColorMap = new Map<string, string>();
    const stopRouteLabelMap = new Map<string, string>();

    if (routePlan) {
      routePlan.routes.forEach((route, idx) => {
        const color = ROUTE_COLORS[idx % ROUTE_COLORS.length];
        route.stop_order.forEach((stopId, orderIdx) => {
          stopColorMap.set(stopId, color);
          stopRouteLabelMap.set(stopId, `${route.vehicle_id} · Stop #${orderIdx + 1}`);
        });

        const coords: L.LatLngExpression[] = [[depot.lat, depot.lng]];
        for (const stopId of route.stop_order) {
          const pt = pointMap.get(stopId);
          if (pt) coords.push([pt.lat, pt.lng]);
        }
        coords.push([depot.lat, depot.lng]);

        const polyline = L.polyline(coords, {
          color,
          weight: 4,
          opacity: 0.85,
        });
        polyline.bindPopup(
          buildPopupElement(`${route.vehicle_id} Collection Loop`, [
            `Stops: ${route.stop_order.join(' -> ')}`,
            `Load: ${route.total_load_kg} kg`,
            `Distance: ${route.estimated_distance_km} km`,
            `Energy: ${route.estimated_energy_kwh} kWh`,
          ])
        );
        polyline.addTo(group);
      });
    }

    // Depot marker
    const depotIcon = L.divIcon({
      className: '',
      html: '<div style="width:18px;height:18px;background:#0f172a;border:3px solid #ffffff;border-radius:4px;box-shadow:0 2px 6px rgba(15,23,42,0.35);"></div>',
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    });
    const depotMarker = L.marker([depot.lat, depot.lng], { icon: depotIcon });
    depotMarker.bindPopup(
      buildPopupElement('Central Dispatch DEPOT', [
        `Lat: ${depot.lat.toFixed(4)}`,
        `Lng: ${depot.lng.toFixed(4)}`,
      ])
    );
    depotMarker.addTo(group);

    // Stop markers
    const bounds = L.latLngBounds([[depot.lat, depot.lng]]);
    for (const pt of points) {
      bounds.extend([pt.lat, pt.lng]);
      const fallbackColor =
        pt.fill_level_pct > 80
          ? '#dc2626'
          : pt.fill_level_pct >= 60
            ? '#d97706'
            : '#16a34a';
      const fillColor = stopColorMap.get(pt.id) ?? fallbackColor;

      const marker = L.circleMarker([pt.lat, pt.lng], {
        radius: 8,
        color: '#ffffff',
        weight: 2,
        fillColor,
        fillOpacity: 0.95,
      });

      const assignment = stopRouteLabelMap.get(pt.id);
      const lines = [
        `Waste: ${pt.estimated_kg} kg · Fill: ${pt.fill_level_pct}%`,
        `Coords: ${pt.lat.toFixed(4)}, ${pt.lng.toFixed(4)}`,
      ];
      if (assignment) {
        lines.unshift(`Assigned: ${assignment}`);
      }
      marker.bindPopup(buildPopupElement(`${pt.id} — ${pt.name}`, lines));
      marker.addTo(group);
    }

    if (points.length > 0) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 15, animate: false });
    } else {
      map.setView([depot.lat, depot.lng], 14, { animate: false });
    }
  }, [depot, points, routePlan]);

  return (
    <div className="space-y-3">
      <div
        ref={containerRef}
        data-testid="route-leaflet-map"
        className="h-[380px] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
      />
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
          <span className="inline-block h-3 w-3 rounded-xs bg-slate-900" aria-hidden="true" />
          Depot
        </span>
        {routePlan ? (
          routePlan.routes.map((route, idx) => (
            <span key={route.vehicle_id} className="inline-flex items-center gap-1.5 font-medium">
              <span
                className="inline-block h-3 w-3 rounded-full"
                style={{ backgroundColor: ROUTE_COLORS[idx % ROUTE_COLORS.length] }}
                aria-hidden="true"
              />
              {route.vehicle_id} ({route.stop_order.length} stops)
            </span>
          ))
        ) : (
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 rounded-full bg-red-600" aria-hidden="true" />
              &gt;80% Urgent Fill
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 rounded-full bg-amber-600" aria-hidden="true" />
              60–80% Moderate
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 rounded-full bg-green-600" aria-hidden="true" />
              &lt;60% Normal
            </span>
          </>
        )}
      </div>
    </div>
  );
}
