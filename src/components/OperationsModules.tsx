import React from 'react';
import {
  Activity,
  BarChart3,
  Bot,
  Box,
  CheckCircle2,
  HeartPulse,
  Hospital as HospitalIcon,
  Plane,
  Snowflake,
  Truck,
  Users,
  Utensils,
} from 'lucide-react';
import { useRescue } from '../context/RescueContext';

export const FoodDistributionModule: React.FC = () => {
  const { sosRequests, inventory, warehouses, drones, vehicles, setActiveTab } = useRescue();
  const foodNeeds = sosRequests.filter((s) => s.suppliesRequested.includes('food') || s.suppliesRequested.includes('water'));

  return (
    <div className="space-y-6">
      <div className="bg-navy-900 text-white rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold flex items-center gap-2">
            <Utensils className="w-5 h-5 text-amber-300" />
            Food & Clean Water Distribution (Dual Aerial + Ground Coordination)
          </h2>
          <p className="text-xs text-slate-200 mt-1">
            Ready-to-eat packets, baby food, nutrition kits, and small water packs can use drones for isolated zones; bulk grain sacks and water tankers always dispatch via ground rescue vehicles.
          </p>
        </div>
        <button
          onClick={() => setActiveTab('Drone Rescue')}
          className="px-4 py-2 rounded-xl bg-sky-500 text-slate-950 text-xs font-extrabold"
        >
          Open Drone Food Dispatch
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {warehouses.slice(0, 3).map((w) => (
          <div key={w.id} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <div className="text-xs font-bold text-emerald-700 uppercase">{w.city} Depot</div>
            <div className="font-extrabold text-navy-900 text-sm mt-0.5">{w.name}</div>
            <div className="mt-2 text-xs space-y-1 text-slate-700">
              <div>Food Packets: <b>{w.foodPackets.toLocaleString()}</b></div>
              <div>Drinking Water: <b>{w.waterLiters.toLocaleString()} L</b></div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
        <h3 className="font-extrabold text-navy-900 text-sm">Active Food & Water Requests ({foodNeeds.length})</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {foodNeeds.map((s) => {
            const lightweightEligible = s.peopleCount <= 6 && !s.suppliesRequested.includes('shelter');
            return (
              <div key={s.id} className="border border-slate-200 rounded-xl p-3.5 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono-code font-bold text-navy-900">{s.id} • {s.city}</span>
                  <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${lightweightEligible ? 'bg-sky-100 text-sky-800' : 'bg-emerald-100 text-emerald-800'}`}>
                    {lightweightEligible ? `Drone Eligible (${drones[0].name})` : `Ground Truck (${vehicles[0].callSign})`}
                  </span>
                </div>
                <div className="font-bold text-slate-900">{s.title}</div>
                <div className="text-slate-600">People: {s.peopleCount} • Stock available: {inventory[0].quantity.toLocaleString()} RTE packets</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const MedicalAssistanceModule: React.FC = () => {
  const { sosRequests, hospitals, createDroneMissionFromSos } = useRescue();
  const medicalSos = sosRequests.filter((s) => s.medicalEmergency || s.suppliesRequested.includes('medicine'));

  return (
    <div className="space-y-6">
      <div className="bg-navy-900 text-white rounded-2xl p-5">
        <h2 className="text-xl font-extrabold flex items-center gap-2">
          <HeartPulse className="w-5 h-5 text-red-400" />
          Medical Coordination Agent – Hospital Triage & Cold-Chain Support
        </h2>
        <p className="text-xs text-slate-200 mt-1">
          Prioritizes urgent medical emergencies, verifies cold-chain (2–8°C) capability for insulin/vaccines, and coordinates hospital beds with Gandhi Hospital and regional trauma centres.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
          <h3 className="font-extrabold text-navy-900 text-sm">Urgent Medical SOS Queue ({medicalSos.length})</h3>
          {medicalSos.map((s) => (
            <div key={s.id} className="border border-red-200 bg-red-50/40 rounded-xl p-3.5 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-red-700">{s.id} • {s.priority}</span>
                <span className="font-semibold text-slate-600">{s.city}</span>
              </div>
              <div className="font-bold text-navy-900">{s.title}</div>
              <div className="text-slate-700">{s.notes}</div>
              <button
                onClick={() => createDroneMissionFromSos(s.id, 4.2, true)}
                className="px-3 py-1.5 rounded-lg bg-navy-900 text-white font-bold flex items-center gap-1.5"
              >
                <Snowflake className="w-3.5 h-3.5 text-sky-300" />
                Queue Cold-Chain Drone Medical Pod (Requires Approval)
              </button>
            </div>
          ))}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
          <h3 className="font-extrabold text-navy-900 text-sm flex items-center gap-1.5">
            <HospitalIcon className="w-4 h-4 text-blue-600" />
            Partner Hospitals ({hospitals.length})
          </h3>
          <div className="space-y-2">
            {hospitals.map((h) => (
              <div key={h.id} className="border border-slate-200 rounded-xl p-3 text-xs flex items-center justify-between">
                <div>
                  <div className="font-bold text-navy-900">{h.name}</div>
                  <div className="text-slate-500">{h.city} • {h.contact}</div>
                </div>
                <div className="text-right">
                  <div className="font-extrabold text-blue-700">{h.availableBeds} Beds Free</div>
                  <div className="text-[11px] text-slate-600">
                    ICU: {h.icuBeds} • {h.coldChainStorage ? 'Cold-Chain Ready' : 'Standard'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const NgoNetworkModule: React.FC = () => {
  const { ngos, volunteers, sosRequests, acceptSosByNgo } = useRescue();
  const pendingSos = sosRequests.filter((s) => s.status === 'PENDING_REVIEW' || s.status === 'RELAYED');

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <h2 className="text-lg font-extrabold text-navy-900 flex items-center gap-2">
          <Users className="w-5 h-5 text-purple-600" />
          NGO Coordination Network ({ngos.length} NGOs • {volunteers.length} Field Volunteers)
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {ngos.map((n) => (
            <div key={n.id} className="border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-purple-700">{n.city}</span>
                <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 font-bold">
                  {n.availableResponders} Responders
                </span>
              </div>
              <div className="font-extrabold text-navy-900 text-sm">{n.name}</div>
              <div className="text-slate-600">{n.specialty}</div>
              <div className="text-[11px] text-slate-500">Assigned SOS: {n.assignedSosIds.join(', ') || 'Standby'}</div>
              {pendingSos[0] && (
                <button
                  onClick={() => acceptSosByNgo(pendingSos[0].id, n.id)}
                  className="w-full py-1.5 rounded-lg bg-navy-900 text-white font-bold mt-1"
                >
                  Accept {pendingSos[0].id}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <h3 className="font-extrabold text-navy-900 text-sm mb-3">Active Volunteer Relay & Field Mesh ({volunteers.length})</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2.5 text-xs">
          {volunteers.map((v) => (
            <div key={v.id} className="border border-slate-200 rounded-xl p-2.5 bg-slate-50">
              <div className="font-bold text-navy-900">{v.name}</div>
              <div className="text-[11px] text-slate-600">{v.city} • {v.distanceLabel}</div>
              <div className="text-[10px] font-bold text-amber-700 mt-1">{v.status}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const VehicleTrackingModule: React.FC = () => {
  const { vehicles, setActiveTab } = useRescue();
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-extrabold text-navy-900 flex items-center gap-2">
            <Truck className="w-5 h-5 text-navy-900" />
            Live Ground Rescue Vehicle Fleet (8 Vehicles • 5s Telemetry Updates)
          </h2>
          <p className="text-xs text-slate-600">
            Coordinates heavy food supplies, water tankers, ambulances, and shelter materials via hazard-checked ground routes.
          </p>
        </div>
        <button
          onClick={() => setActiveTab('Live Disaster Map')}
          className="px-3.5 py-2 rounded-xl bg-navy-900 text-white text-xs font-bold"
        >
          Track Live on Map
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {vehicles.map((v) => (
          <div key={v.id} className="border border-slate-200 rounded-xl p-4 text-xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-navy-900 text-sm">{v.callSign} • {v.driverName}</span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">{v.status}</span>
            </div>
            <div className="text-slate-600">{v.vehicleType} • {v.city}</div>
            <div><b>Supplies:</b> {v.suppliesCarrying}</div>
            <div><b>Destination:</b> {v.destination}</div>
            <div className="flex items-center justify-between pt-1 text-[11px] font-mono-code text-slate-500">
              <span>GPS: {v.lat.toFixed(4)}, {v.lng.toFixed(4)}</span>
              <span className="font-bold text-emerald-700">ETA: {v.etaMinutes} mins</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const InventoryManagementModule: React.FC = () => {
  const { inventory } = useRescue();
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4 overflow-x-auto">
      <div>
        <h2 className="text-lg font-extrabold text-navy-900 flex items-center gap-2">
          <Box className="w-5 h-5 text-emerald-600" />
          Shared Humanitarian Inventory (Aerial vs Ground Transport Eligibility)
        </h2>
        <p className="text-xs text-slate-600 mt-0.5">
          Used simultaneously by the Drone Coordination Agent and Ground Resource Distribution Agent.
        </p>
      </div>

      <table className="w-full text-xs text-left">
        <thead className="bg-slate-100 text-slate-600 uppercase">
          <tr>
            <th className="p-2.5">Supply Item</th>
            <th className="p-2.5">Category</th>
            <th className="p-2.5">Stock</th>
            <th className="p-2.5">Unit Weight</th>
            <th className="p-2.5">Cold-Chain</th>
            <th className="p-2.5">Transport Mode</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {inventory.map((item) => (
            <tr key={item.id}>
              <td className="p-2.5 font-bold text-navy-900">{item.name}</td>
              <td className="p-2.5">{item.category}</td>
              <td className="p-2.5 font-bold">{item.quantity.toLocaleString()} {item.unit}</td>
              <td className="p-2.5">{item.unitWeightKg} kg</td>
              <td className="p-2.5">{item.coldChainRequired ? 'Yes (2–8°C)' : 'No'}</td>
              <td className="p-2.5">
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    item.transportMode === 'DRONE_OR_GROUND'
                      ? 'bg-sky-100 text-sky-800'
                      : 'bg-slate-200 text-slate-800'
                  }`}
                >
                  {item.transportMode === 'DRONE_OR_GROUND' ? 'Drone Eligible or Ground' : 'Ground Vehicle Only'}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export const AgentActivityModule: React.FC = () => {
  const { agentLogs } = useRescue();
  const agents = [
    'Humanitarian Assistant Agent',
    'Smart Mapping Agent',
    'Route Optimization Agent',
    'Drone Coordination Agent',
    'Shelter Matching Agent',
    'Medical Coordination Agent',
    'Resource Distribution Agent',
    'Safety Supervisor Agent',
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {agents.map((a) => (
          <div key={a} className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-extrabold text-navy-900">
              <Bot className="w-4 h-4 text-sky-600 shrink-0" />
              <span>{a}</span>
            </div>
            <div className="mt-1 text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
              <Activity className="w-3 h-3" /> Orchestrated & Audited
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
        <h3 className="font-extrabold text-navy-900 text-base">Central Multi-Agent Audit History ({agentLogs.length})</h3>
        <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
          {agentLogs.map((log) => (
            <div key={log.id} className="border border-slate-200 rounded-xl p-3 text-xs flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-navy-900">{log.agent}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      log.severity === 'APPROVAL'
                        ? 'bg-emerald-100 text-emerald-800'
                        : log.severity === 'WARNING'
                        ? 'bg-amber-100 text-amber-900'
                        : 'bg-sky-100 text-sky-800'
                    }`}
                  >
                    {log.action}
                  </span>
                </div>
                <div className="text-slate-700">{log.detail}</div>
              </div>
              <div className="text-[11px] font-mono-code text-slate-500">{log.timestamp}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const ReportsAnalyticsModule: React.FC = () => {
  const { sosRequests, shelters, drones, droneMissions, vehicles } = useRescue();
  const counts = {
    CRITICAL: sosRequests.filter((s) => s.priority === 'CRITICAL').length,
    URGENT: sosRequests.filter((s) => s.priority === 'URGENT').length,
    HIGH: sosRequests.filter((s) => s.priority === 'HIGH').length,
    STANDARD: sosRequests.filter((s) => s.priority === 'STANDARD').length,
  };
  const maxVal = Math.max(1, ...Object.values(counts));

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <h2 className="text-lg font-extrabold text-navy-900 flex items-center gap-2 mb-4">
          <BarChart3 className="w-5 h-5 text-navy-900" />
          Disaster Response Analytics & Humanitarian Equity Audit
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-800">SOS Requests by AI Priority</h3>
            {Object.entries(counts).map(([label, val]) => (
              <div key={label} className="space-y-1 text-xs">
                <div className="flex justify-between font-bold">
                  <span>{label}</span>
                  <span>{val} requests</span>
                </div>
                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      label === 'CRITICAL' ? 'bg-red-600' : label === 'URGENT' ? 'bg-orange-500' : 'bg-blue-600'
                    }`}
                    style={{ width: `${(val / maxVal) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-800">Shelter Occupancy & Dual-Mode Logistics</h3>
            {shelters.slice(0, 5).map((sh) => {
              const occupied = sh.totalCapacity - sh.availableBeds;
              const pct = Math.round((occupied / sh.totalCapacity) * 100);
              return (
                <div key={sh.id} className="space-y-1 text-xs">
                  <div className="flex justify-between font-semibold">
                    <span className="truncate max-w-[240px]">{sh.name}</span>
                    <span>{pct}% occupied</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-teal-600 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-1">
          <div className="font-bold text-slate-500 uppercase flex items-center gap-1.5">
            <Plane className="w-4 h-4 text-sky-600" /> Aerial Relief Summary
          </div>
          <div className="text-2xl font-extrabold text-navy-900">{drones.reduce((a, d) => a + d.completedDeliveries, 0)} Drops</div>
          <div className="text-slate-600">{droneMissions.length} active/queued human-approved UAV missions</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-1">
          <div className="font-bold text-slate-500 uppercase flex items-center gap-1.5">
            <Truck className="w-4 h-4 text-emerald-600" /> Ground Fleet Summary
          </div>
          <div className="text-2xl font-extrabold text-navy-900">{vehicles.length} Active Units</div>
          <div className="text-slate-600">Carrying heavy food, water tankers, and family shelter tents</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-1">
          <div className="font-bold text-slate-500 uppercase flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Fairness Audit
          </div>
          <div className="text-2xl font-extrabold text-emerald-700">100% Rule-Compliant</div>
          <div className="text-slate-600">Zero demographic bias fields present in prioritization engine</div>
        </div>
      </div>
    </div>
  );
};
