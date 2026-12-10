import React, { useState } from 'react';
import {
  AlertOctagon,
  BatteryCharging,
  CheckCircle2,
  Eye,
  Package,
  Plane,
  Radio,
  ShieldAlert,
  ShieldCheck,
  Snowflake,
  Truck,
  UserCheck,
} from 'lucide-react';
import { useRescue } from '../context/RescueContext';

const WORKFLOW_STEPS_10 = [
  '1. Emergency request received',
  '2. AI evaluates aerial suitability',
  '3. Inventory Agent verifies supply stock',
  '4. Drone Agent checks payload & battery',
  '5. Map Agent checks landing/handoff pad',
  '6. Weather Agent checks wind/rain limits',
  '7. Supervisor Agent validates safety',
  '8. Human operator approves mission',
  '9. Dispatched to UAV system / demo',
  '10. Delivery confirmation recorded',
];

export const DroneRescueDashboard: React.FC = () => {
  const {
    drones,
    droneMissions,
    assessments,
    sosRequests,
    userRole,
    approveDroneMission,
    advanceDroneMissionDelivery,
    createDroneMissionFromSos,
    verifyAerialAssessment,
  } = useRescue();

  const [selectedSos, setSelectedSos] = useState('SOS-104');
  const [cargoKg, setCargoKg] = useState(4.5);
  const [coldChain, setColdChain] = useState(true);

  const availableCount = drones.filter((d) => d.status === 'AVAILABLE').length;
  const activeMissionsCount = droneMissions.filter((m) => m.status === 'IN_FLIGHT' || m.status === 'AWAITING_HUMAN_APPROVAL').length;
  const completedCount = drones.reduce((acc, d) => acc + d.completedDeliveries, 0);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-navy-900 text-white rounded-2xl p-6 shadow-md grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-8 space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/20 border border-sky-400/40 text-sky-200 text-xs font-bold">
            <Plane className="w-3.5 h-3.5" />
            RESCUE DRONE – Intelligent Humanitarian Aerial Assistance
          </div>
          <h2 className="text-2xl font-extrabold">Human-Approved Aerial Relief & Disaster Assessment</h2>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
            Drones deliver suitable lightweight emergency supplies (ready-to-eat food packets, water pouches, baby food, hygiene kits, first-aid, cold-chain insulin) when floodwaters block ground roads. Large food rations, heavy medical equipment, and shelter materials remain coordinated via ground rescue vehicles.
          </p>
          <div className="bg-red-950/60 border border-red-400/40 rounded-xl p-3 text-xs text-red-100 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-red-300 shrink-0 mt-0.5" />
            <span>
              <strong>Safety & Aviation Rule:</strong> AI never pilots drones independently or makes unverified flight-safety decisions. Every flight requires geofencing, weather clearance, and explicit approval from an authorized human operator. (Simulated telemetry shown for hackathon demo.)
            </span>
          </div>
        </div>
        <div className="lg:col-span-4">
          <img
            src="/images/drone-delivery.jpg"
            alt="Rescue drone descending to relief landing pad"
            className="w-full h-48 object-cover rounded-xl border border-white/20 shadow-lg"
          />
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="text-xs font-bold text-slate-500 uppercase">Total Registered Drones</div>
          <div className="text-3xl font-extrabold text-navy-900 mt-1">{drones.length}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="text-xs font-bold text-slate-500 uppercase">Available Drones</div>
          <div className="text-3xl font-extrabold text-emerald-600 mt-1">{availableCount}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="text-xs font-bold text-slate-500 uppercase">Assigned / Pending Missions</div>
          <div className="text-3xl font-extrabold text-amber-600 mt-1">{activeMissionsCount}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="text-xs font-bold text-slate-500 uppercase">Completed Deliveries</div>
          <div className="text-3xl font-extrabold text-sky-600 mt-1">{completedCount}</div>
        </div>
      </div>

      {/* Create Mission / Payload Matching Calculator */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <h3 className="font-extrabold text-navy-900 text-sm mb-3 flex items-center gap-2">
          <Package className="w-4 h-4 text-sky-600" />
          Request New Aerial Delivery Mission (Payload & Ground-Split Evaluator)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <div>
            <label className="text-xs font-bold text-slate-600">Target SOS Request</label>
            <select
              value={selectedSos}
              onChange={(e) => setSelectedSos(e.target.value)}
              className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold"
            >
              {sosRequests.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.id} – {s.area} ({s.city})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600">Supply Payload Weight (kg)</label>
            <input
              type="number"
              step="0.5"
              min={1}
              max={25}
              value={cargoKg}
              onChange={(e) => setCargoKg(Number(e.target.value))}
              className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-bold text-slate-700 py-2">
            <input
              type="checkbox"
              checked={coldChain}
              onChange={(e) => setColdChain(e.target.checked)}
            />
            <Snowflake className="w-4 h-4 text-sky-600" />
            Cold-Chain Medical Pod (2–8°C)
          </label>
          <button
            onClick={() => createDroneMissionFromSos(selectedSos, cargoKg, coldChain)}
            className="px-4 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold transition"
          >
            Evaluate & Queue Mission
          </button>
        </div>
        {cargoKg > 10 && (
          <div className="mt-2.5 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 flex items-center gap-2">
            <Truck className="w-4 h-4 shrink-0" />
            Payload exceeds 10 kg UAV limit: AI splits lightweight priority kit for drone and assigns heavy bulk food/shelter gear to Ground Rescue Vehicle.
          </div>
        )}
      </div>

      {/* Approval-Based Drone Missions (10-Step Workflow) */}
      <div className="space-y-4">
        <h3 className="font-extrabold text-navy-900 text-base">Drone Mission Queue & Human Approval Workflow</h3>
        {droneMissions.map((m) => (
          <div key={m.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono-code font-bold text-navy-900 text-sm">{m.id}</span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 text-xs font-bold text-slate-700">
                    {m.droneId} → {m.sosId}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      m.status === 'DELIVERED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : m.status === 'IN_FLIGHT'
                        ? 'bg-sky-100 text-sky-800'
                        : m.status === 'AWAITING_HUMAN_APPROVAL'
                        ? 'bg-amber-100 text-amber-900'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {m.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <div className="font-bold text-slate-900 mt-1 text-sm">{m.cargoDescription}</div>
                <div className="text-xs text-slate-600 mt-0.5">
                  Weight: <b>{m.cargoWeightKg} kg</b> • Landing Zone: <b>{m.landingZoneLabel}</b>
                  {m.coldChainRequired && (
                    <span className="ml-2 inline-flex items-center gap-1 text-sky-700 font-bold">
                      <Snowflake className="w-3.5 h-3.5" /> Cold-Chain {m.coldChainTempC}°C Active
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {m.status === 'AWAITING_HUMAN_APPROVAL' && (
                  <button
                    onClick={() => approveDroneMission(m.id, `${userRole} (Authorized Operator)`)}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow"
                  >
                    <UserCheck className="w-4 h-4" />
                    Human Operator: Approve & Launch
                  </button>
                )}
                {m.status === 'IN_FLIGHT' && (
                  <button
                    onClick={() => advanceDroneMissionDelivery(m.id)}
                    className="px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                    Confirm Aerial Delivery
                  </button>
                )}
              </div>
            </div>

            {/* 10-Step Pipeline Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-1.5">
              {WORKFLOW_STEPS_10.map((label, idx) => {
                const stepNum = idx + 1;
                const active = m.workflowStep >= stepNum;
                return (
                  <div
                    key={label}
                    className={`p-2 rounded-lg border text-[10px] font-semibold leading-tight ${
                      active
                        ? 'bg-sky-50 border-sky-300 text-navy-900'
                        : 'bg-slate-50 border-slate-200 text-slate-400'
                    }`}
                  >
                    {label}
                  </div>
                );
              })}
            </div>
            <div className="text-xs text-slate-600 bg-slate-50 rounded-lg px-3 py-2">
              <b>Supervisor Note:</b> {m.notes} {m.approvedBy ? `(Approved by: ${m.approvedBy})` : ''}
            </div>
          </div>
        ))}
      </div>

      {/* Fleet Telemetry Table */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm overflow-x-auto">
        <h3 className="font-extrabold text-navy-900 text-sm mb-3">Registered Drone Fleet (Simulated Demo Telemetry)</h3>
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-100 text-slate-600 uppercase">
            <tr>
              <th className="p-2.5">Drone Unit</th>
              <th className="p-2.5">City / Position</th>
              <th className="p-2.5">Capability</th>
              <th className="p-2.5">Payload</th>
              <th className="p-2.5">Battery</th>
              <th className="p-2.5">Comms</th>
              <th className="p-2.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {drones.map((d) => (
              <tr key={d.id}>
                <td className="p-2.5 font-bold text-navy-900">
                  {d.name}
                  <div className="text-[11px] text-slate-500 font-normal">{d.model}</div>
                </td>
                <td className="p-2.5 font-mono-code">
                  {d.city} ({d.lat.toFixed(3)}, {d.lng.toFixed(3)})
                </td>
                <td className="p-2.5">
                  {d.capability.replace(/_/g, ' ')}{' '}
                  {d.coldChainCapable && <span className="text-sky-700 font-bold">• Cold-Chain</span>}
                </td>
                <td className="p-2.5 font-bold">{d.maxPayloadKg} kg</td>
                <td className="p-2.5">
                  <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                    <BatteryCharging className="w-3.5 h-3.5" /> {d.batteryPct}%
                  </span>
                </td>
                <td className="p-2.5">
                  <span className="inline-flex items-center gap-1 text-slate-700">
                    <Radio className="w-3.5 h-3.5 text-sky-600" /> {d.commsStatus}
                  </span>
                </td>
                <td className="p-2.5">
                  <span className="px-2 py-0.5 rounded-full bg-navy-900/10 text-navy-900 font-bold text-[10px]">
                    {d.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Disaster Aerial Assessment (AI Observations Marked Unverified Until Reviewed) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-extrabold text-navy-900 text-base flex items-center gap-2">
            <Eye className="w-4 h-4 text-sky-600" />
            UAV Disaster Assessment & Landing Zone Verification
          </h3>
          <span className="text-xs font-bold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-full">
            AI Observations Labeled UNVERIFIED Until Responder Review
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {assessments.map((a) => (
            <div key={a.id} className="border border-slate-200 rounded-xl overflow-hidden flex flex-col">
              <img src="/images/aerial-assessment.svg" alt={a.area} className="w-full h-44 object-cover" />
              <div className="p-4 space-y-2 text-xs flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-navy-900 text-sm">{a.area}</span>
                    {a.verificationStatus === 'RESPONDER_VERIFIED' ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5" /> VERIFIED
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold flex items-center gap-1">
                        <AlertOctagon className="w-3.5 h-3.5" /> UNVERIFIED AI OBSERVATION
                      </span>
                    )}
                  </div>
                  <p className="text-slate-700 mt-1.5">{a.aiSummary}</p>
                  <div className="mt-2 text-slate-600">
                    <b>Suggested Handoff Pad:</b> {a.suggestedHandoffZone} • <b>Est. Isolated:</b> {a.isolatedCountEstimate} people
                  </div>
                </div>
                {a.verificationStatus === 'UNVERIFIED_AI_OBSERVATION' ? (
                  <button
                    onClick={() => verifyAerialAssessment(a.id, `${userRole} (Human Reviewer)`)}
                    className="mt-2 w-full py-2 rounded-lg bg-navy-900 hover:bg-navy-800 text-white font-bold"
                  >
                    Mark Reviewed & Verified by Human Responder
                  </button>
                ) : (
                  <div className="text-[11px] text-emerald-700 font-semibold">
                    Verified by {a.verifiedBy}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
