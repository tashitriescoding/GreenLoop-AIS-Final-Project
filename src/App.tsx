import { useState } from 'react';
import {
  BatteryCharging,
  LayoutDashboard,
  Leaf,
  MapPin,
  Menu,
  MessageSquareText,
  Route as RouteIcon,
  Truck,
  X,
} from 'lucide-react';
import { CollectionPointsView } from './components/CollectionPointsView';
import { DashboardView } from './components/DashboardView';
import { ExplainerView } from './components/ExplainerView';
import { FleetView } from './components/FleetView';
import { MicrogridPlannerView } from './components/MicrogridPlannerView';
import { RoutePlannerView } from './components/RoutePlannerView';
import {
  SAMPLE_DEPOT,
  SAMPLE_MICROGRID,
  SAMPLE_POINTS,
  SAMPLE_VEHICLES,
} from './data/sampleData';
import type {
  CollectionPoint,
  Coordinates,
  DispatchPlanResult,
  EVVehicle,
  MicrogridConfig,
  NavTab,
  RoutePlanResult,
} from './types';

interface NavItem {
  id: NavTab;
  label: string;
  subtitle: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', subtitle: 'SDG overview & KPIs', icon: LayoutDashboard },
  { id: 'points', label: 'Collection Points', subtitle: 'Depot & bin fill levels', icon: MapPin },
  { id: 'fleet', label: 'EV Fleet', subtitle: 'Electric trucks & range', icon: Truck },
  { id: 'routes', label: 'Route Planner', subtitle: 'Module A · SDG 11', icon: RouteIcon },
  {
    id: 'microgrid',
    label: 'Microgrid Planner',
    subtitle: 'Module B · SDG 19',
    icon: BatteryCharging,
  },
  { id: 'explainer', label: 'AI Explainer', subtitle: 'Plain-language briefing', icon: MessageSquareText },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [depot, setDepot] = useState<Coordinates>(() => ({ ...SAMPLE_DEPOT }));
  const [points, setPoints] = useState<CollectionPoint[]>(() =>
    SAMPLE_POINTS.map((p) => ({ ...p }))
  );
  const [vehicles, setVehicles] = useState<EVVehicle[]>(() =>
    SAMPLE_VEHICLES.map((v) => ({ ...v }))
  );
  const [microgrid, setMicrogrid] = useState<MicrogridConfig>(() => ({
    ...SAMPLE_MICROGRID,
    forecast: SAMPLE_MICROGRID.forecast.map((row) => ({ ...row })),
  }));

  const [routePlan, setRoutePlan] = useState<RoutePlanResult | null>(null);
  const [dispatchPlan, setDispatchPlan] = useState<DispatchPlanResult | null>(null);
  const [syncedEnergyKwh, setSyncedEnergyKwh] = useState<number | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const navigateTo = (tab: NavTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    setStatusBanner(null);
  };

  const handleReloadSampleData = () => {
    setDepot({ ...SAMPLE_DEPOT });
    setPoints(SAMPLE_POINTS.map((p) => ({ ...p })));
    setVehicles(SAMPLE_VEHICLES.map((v) => ({ ...v })));
    setMicrogrid({
      ...SAMPLE_MICROGRID,
      forecast: SAMPLE_MICROGRID.forecast.map((row) => ({ ...row })),
    });
    setRoutePlan(null);
    setDispatchPlan(null);
    setSyncedEnergyKwh(null);
    setStatusBanner('Cebu barangay sample dataset restored.');
  };

  const handleUpdateDepot = (nextDepot: Coordinates) => {
    setDepot(nextDepot);
    setRoutePlan(null);
  };

  const handleAddPoint = (pt: CollectionPoint) => {
    setPoints((prev) => [...prev, pt]);
    setRoutePlan(null);
  };

  const handleUpdatePoint = (originalId: string, updated: CollectionPoint) => {
    setPoints((prev) => prev.map((p) => (p.id === originalId ? updated : p)));
    setRoutePlan(null);
  };

  const handleDeletePoint = (id: string) => {
    setPoints((prev) => prev.filter((p) => p.id !== id));
    setRoutePlan(null);
  };

  const handleAddVehicle = (v: EVVehicle) => {
    setVehicles((prev) => [...prev, v]);
    setRoutePlan(null);
  };

  const handleUpdateVehicle = (originalId: string, updated: EVVehicle) => {
    setVehicles((prev) => prev.map((v) => (v.id === originalId ? updated : v)));
    setRoutePlan(null);
  };

  const handleDeleteVehicle = (id: string) => {
    setVehicles((prev) => prev.filter((v) => v.id !== id));
    setRoutePlan(null);
  };

  const handleSyncEnergyToMicrogrid = (energyKwh: number) => {
    setMicrogrid((prev) => ({
      ...prev,
      ev_charging_demand_kwh: energyKwh,
    }));
    setSyncedEnergyKwh(energyKwh);
    setDispatchPlan(null);
    setActiveTab('microgrid');
  };

  const currentNav = NAV_ITEMS.find((item) => item.id === activeTab) ?? NAV_ITEMS[0];

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white">
              <Leaf className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="font-display text-base font-bold tracking-tight text-slate-900">
                GreenLoop
              </div>
              <div className="text-[11px] font-medium text-slate-500">
                Waste &amp; Microgrid
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Primary navigation" className="space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-900'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-emerald-600' : 'text-slate-500'
                  }`}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{item.label}</div>
                  <div
                    className={`truncate text-[11px] ${
                      isActive ? 'text-emerald-700' : 'text-slate-500'
                    }`}
                  >
                    {item.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-slate-200 p-4 text-xs text-slate-500">
        <div className="font-medium text-slate-700">Coordinator: Ate Maria</div>
        <div className="mt-0.5">Cebu Barangay Microgrid District</div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Left Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] bg-white shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="font-display font-semibold text-slate-900 lg:hidden">
                GreenLoop
              </span>
              <span aria-hidden="true" className="text-slate-300 lg:hidden">
                /
              </span>
              <span className="truncate font-medium text-slate-700">{currentNav.label}</span>
            </div>
          </div>

          <div className="hidden shrink-0 items-center gap-2 text-xs text-slate-500 sm:flex">
            <span>UN SDG 11</span>
            <span aria-hidden="true">·</span>
            <span>USC SDG 19</span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          {statusBanner && (
            <div
              role="status"
              className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800"
            >
              <span>{statusBanner}</span>
              <button
                type="button"
                onClick={() => setStatusBanner(null)}
                aria-label="Dismiss notification"
                className="text-emerald-700 hover:text-emerald-950"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <DashboardView
              points={points}
              vehicles={vehicles}
              routePlan={routePlan}
              microgrid={microgrid}
              dispatchPlan={dispatchPlan}
              onReloadSampleData={handleReloadSampleData}
              onNavigate={navigateTo}
            />
          )}

          {activeTab === 'points' && (
            <CollectionPointsView
              depot={depot}
              points={points}
              onUpdateDepot={handleUpdateDepot}
              onAddPoint={handleAddPoint}
              onUpdatePoint={handleUpdatePoint}
              onDeletePoint={handleDeletePoint}
            />
          )}

          {activeTab === 'fleet' && (
            <FleetView
              vehicles={vehicles}
              onAddVehicle={handleAddVehicle}
              onUpdateVehicle={handleUpdateVehicle}
              onDeleteVehicle={handleDeleteVehicle}
            />
          )}

          {activeTab === 'routes' && (
            <RoutePlannerView
              depot={depot}
              points={points}
              vehicles={vehicles}
              routePlan={routePlan}
              onSetRoutePlan={setRoutePlan}
              onSyncEnergyToMicrogrid={handleSyncEnergyToMicrogrid}
            />
          )}

          {activeTab === 'microgrid' && (
            <MicrogridPlannerView
              config={microgrid}
              syncedEnergyKwh={syncedEnergyKwh}
              dispatchPlan={dispatchPlan}
              onUpdateConfig={(next) => {
                setMicrogrid(next);
                setDispatchPlan(null);
              }}
              onSetDispatchPlan={setDispatchPlan}
            />
          )}

          {activeTab === 'explainer' && (
            <ExplainerView routePlan={routePlan} dispatchPlan={dispatchPlan} />
          )}
        </main>
      </div>
    </div>
  );
}
