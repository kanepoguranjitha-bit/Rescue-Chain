import React, { useState } from 'react';
import {
  Activity,
  AlertCircle,
  BarChart3,
  Bot,
  Box,
  HeartPulse,
  Home,
  LayoutDashboard,
  Map as MapIcon,
  Menu,
  MessageSquare,
  Plane,
  Route as RouteIcon,
  Shield,
  Truck,
  Users,
  Utensils,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { RescueProvider, useRescue } from './context/RescueContext';
import { OverviewDashboard } from './components/OverviewDashboard';
import { EmergencySosPanel } from './components/EmergencySosPanel';
import { RescueAiAssistant } from './components/RescueAiAssistant';
import { SmartDisasterMap } from './components/SmartDisasterMap';
import { SmartRoutesPanel } from './components/SmartRoutesPanel';
import { DroneRescueDashboard } from './components/DroneRescueDashboard';
import { SafeHavenShelters } from './components/SafeHavenShelters';
import {
  AgentActivityModule,
  FoodDistributionModule,
  InventoryManagementModule,
  MedicalAssistanceModule,
  NgoNetworkModule,
  ReportsAnalyticsModule,
  VehicleTrackingModule,
} from './components/OperationsModules';
import type { NavTab, UserRole } from './types/rescue';

const NAV_ITEMS: Array<{ id: NavTab; icon: React.ComponentType<{ className?: string }>; badge?: 'sos' | 'offline' | 'approval' }> = [
  { id: 'Overview', icon: LayoutDashboard },
  { id: 'Emergency SOS', icon: AlertCircle, badge: 'sos' },
  { id: 'AI Assistant', icon: MessageSquare },
  { id: 'Live Disaster Map', icon: MapIcon },
  { id: 'Smart Routes', icon: RouteIcon },
  { id: 'Drone Rescue', icon: Plane, badge: 'approval' },
  { id: 'Food Distribution', icon: Utensils },
  { id: 'Medical Assistance', icon: HeartPulse },
  { id: 'Safe Haven Shelters', icon: Home },
  { id: 'NGO Network', icon: Users },
  { id: 'Vehicle Tracking', icon: Truck },
  { id: 'Inventory Management', icon: Box },
  { id: 'AI Agent Activity', icon: Bot },
  { id: 'Reports and Analytics', icon: BarChart3 },
];

const ROLES: UserRole[] = [
  'Relief Coordinator',
  'Drone Safety Supervisor',
  'NGO Responder',
  'Medical Officer',
  'Volunteer Relay',
  'Affected Citizen',
];

const DashboardShell: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    userRole,
    setUserRole,
    sosRequests,
    droneMissions,
    offlineMode,
    toggleOfflineMode,
    offlineQueue,
  } = useRescue();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const criticalCount = sosRequests.filter((s) => s.priority === 'CRITICAL' && s.status !== 'DELIVERED').length;
  const pendingDroneApprovals = droneMissions.filter((m) => m.status === 'AWAITING_HUMAN_APPROVAL').length;

  const renderContent = () => {
    switch (activeTab) {
      case 'Overview':
        return <OverviewDashboard />;
      case 'Emergency SOS':
        return <EmergencySosPanel />;
      case 'AI Assistant':
        return <RescueAiAssistant />;
      case 'Live Disaster Map':
        return <SmartDisasterMap />;
      case 'Smart Routes':
        return <SmartRoutesPanel />;
      case 'Drone Rescue':
        return <DroneRescueDashboard />;
      case 'Food Distribution':
        return <FoodDistributionModule />;
      case 'Medical Assistance':
        return <MedicalAssistanceModule />;
      case 'Safe Haven Shelters':
        return <SafeHavenShelters />;
      case 'NGO Network':
        return <NgoNetworkModule />;
      case 'Vehicle Tracking':
        return <VehicleTrackingModule />;
      case 'Inventory Management':
        return <InventoryManagementModule />;
      case 'AI Agent Activity':
        return <AgentActivityModule />;
      case 'Reports and Analytics':
        return <ReportsAnalyticsModule />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      {/* Top Command Header */}
      <header className="sticky top-0 z-50 bg-navy-950 text-white border-b border-navy-800 shadow-md">
        <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileNavOpen(!mobileNavOpen)}
              className="lg:hidden p-2 rounded-lg bg-navy-800 text-white"
              aria-label="Toggle Menu"
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div className="w-9 h-9 rounded-xl bg-red-600 flex items-center justify-center shadow">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-extrabold tracking-tight text-base sm:text-lg leading-none">
                RESCUE CHAIN
              </div>
              <div className="text-[11px] text-sky-300 font-medium mt-0.5">
                When Networks Fail, Humanity Connects.
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {/* Shared Role / Auth Switcher */}
            <div className="flex items-center gap-1.5 bg-navy-900 border border-navy-700 rounded-xl px-2.5 py-1.5 text-xs">
              <span className="text-slate-400 font-semibold hidden sm:inline">Role:</span>
              <select
                value={userRole}
                onChange={(e) => setUserRole(e.target.value as UserRole)}
                className="bg-transparent text-white font-bold focus:outline-none cursor-pointer"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r} className="text-slate-900">
                    {r}
                  </option>
                ))}
              </select>
            </div>

            {/* Offline Status Pill */}
            <button
              onClick={() => toggleOfflineMode()}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                offlineMode
                  ? 'bg-amber-400 text-navy-950'
                  : 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/30'
              }`}
            >
              {offlineMode ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
              {offlineMode ? `Offline (${offlineQueue.length} queued)` : 'Network Online'}
            </button>

            <button
              onClick={() => setActiveTab('Live Disaster Map')}
              className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow transition"
            >
              <Activity className="w-3.5 h-3.5" />
              Live Map ({criticalCount} Critical)
            </button>
          </div>
        </div>
      </header>

      {/* Body Layout */}
      <div className="flex-1 flex relative">
        {/* Sidebar Navigation */}
        <aside
          className={`${
            mobileNavOpen ? 'fixed inset-y-0 left-0 z-40 pt-16 block' : 'hidden'
          } lg:block w-64 shrink-0 bg-white border-r border-slate-200 p-3 overflow-y-auto`}
        >
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-3 mb-2">
            Command Modules
          </div>
          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileNavOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition ${
                    active
                      ? 'bg-navy-900 text-white shadow-sm'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 ${active ? 'text-red-400' : 'text-navy-700'}`} />
                    <span>{item.id}</span>
                  </span>
                  {item.badge === 'sos' && criticalCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px]">
                      {criticalCount}
                    </span>
                  )}
                  {item.badge === 'approval' && pendingDroneApprovals > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-navy-950 text-[10px]">
                      {pendingDroneApprovals}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Workspace */}
        <main className="flex-1 p-4 sm:p-6 overflow-x-hidden">
          <div className="max-w-[1440px] mx-auto">{renderContent()}</div>
        </main>
      </div>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 px-6 py-3 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
        <span className="font-bold text-navy-900">
          RESCUE CHAIN – When Networks Fail, Humanity Connects.
        </span>
        <span>
          Integrated Humanitarian AI • Leaflet + OpenStreetMap + OSRM • IndexedDB Offline Sync • Human-Supervised Drone Relief
        </span>
      </footer>
    </div>
  );
};

export default function App() {
  return (
    <RescueProvider>
      <DashboardShell />
    </RescueProvider>
  );
}
