import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import { useRescue } from '../context/RescueContext';
import type { CityName, SupplyType } from '../types/rescue';

export const EmergencySosPanel: React.FC = () => {
  const {
    sosRequests,
    ngos,
    offlineMode,
    offlineQueue,
    submitSosRequest,
    relayOfflineQueue,
    acceptSosByNgo,
    markSosDelivered,
    computeRoutesForSos,
    setActiveTab,
  } = useRescue();

  const [form, setForm] = useState({
    callerName: 'Sita & Family',
    city: 'Hyderabad' as CityName,
    area: 'Kukatpally Sector 4',
    peopleCount: 5,
    childrenCount: 2,
    elderlyCount: 1,
    immediateDanger: true,
    medicalEmergency: true,
    hasAccessibilityNeed: true,
    supplies: ['food', 'water', 'medicine', 'shelter'] as SupplyType[],
    notes: 'Ground floor flooded; need insulin, drinking water, and shelter transfer.',
  });

  const toggleSupply = (s: SupplyType) => {
    setForm((prev) => ({
      ...prev,
      supplies: prev.supplies.includes(s) ? prev.supplies.filter((x) => x !== s) : [...prev.supplies, s],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cityCoords: Record<CityName, [number, number]> = {
      Hyderabad: [17.486, 78.404],
      Vijayawada: [16.519, 80.618],
      Warangal: [17.978, 79.535],
      Chennai: [12.989, 80.219],
    };
    const [lat, lng] = cityCoords[form.city];
    await submitSosRequest({
      callerName: form.callerName,
      city: form.city,
      area: form.area,
      lat,
      lng,
      peopleCount: form.peopleCount,
      childrenCount: form.childrenCount,
      elderlyCount: form.elderlyCount,
      immediateDanger: form.immediateDanger,
      medicalEmergency: form.medicalEmergency,
      hasAccessibilityNeed: form.hasAccessibilityNeed,
      suppliesRequested: form.supplies.length > 0 ? form.supplies : ['food', 'water'],
      notes: form.notes,
    });
  };

  const sortedSos = [...sosRequests].sort((a, b) => b.priorityScore - a.priorityScore);

  return (
    <div className="space-y-6">
      {/* Ethical AI Prioritization Banner */}
      <div className="bg-navy-900 text-white rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-3xl">
          <div className="text-xs font-bold text-sky-300 uppercase flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" /> Transparent Humanitarian Needs Prioritization Engine
          </div>
          <p className="text-xs sm:text-sm text-slate-200">
            Requests are ranked strictly by immediate danger, medical urgency, household size, children/elderly vulnerability, water/food scarcity, and wait time.{' '}
            <strong className="text-white">Income, religion, caste, ethnicity, or social status are never used.</strong> Every score displays its exact explanation.
          </p>
        </div>
        {offlineQueue.length > 0 && (
          <button
            onClick={() => relayOfflineQueue()}
            className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-navy-950 text-xs font-extrabold flex items-center gap-2 shadow"
          >
            <RefreshCw className="w-4 h-4" />
            Volunteer Relay: Sync {offlineQueue.length} Offline SOS
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Submit SOS Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3 h-fit"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-navy-900 text-base flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600" />
              Submit Emergency SOS
            </h3>
            {offlineMode && (
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold flex items-center gap-1">
                <WifiOff className="w-3 h-3" /> Offline Queue
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[11px] font-bold text-slate-600">Name / Family</label>
              <input
                type="text"
                value={form.callerName}
                onChange={(e) => setForm((p) => ({ ...p, callerName: e.target.value }))}
                className="mt-1 w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                required
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600">City</label>
              <select
                value={form.city}
                onChange={(e) => setForm((p) => ({ ...p, city: e.target.value as CityName }))}
                className="mt-1 w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
              >
                <option value="Hyderabad">Hyderabad</option>
                <option value="Vijayawada">Vijayawada</option>
                <option value="Warangal">Warangal</option>
                <option value="Chennai">Chennai</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-600">Village / Locality</label>
            <input
              type="text"
              value={form.area}
              onChange={(e) => setForm((p) => ({ ...p, area: e.target.value }))}
              className="mt-1 w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
              required
            />
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs">
            <label>
              <span className="text-[11px] font-bold text-slate-600">People</span>
              <input
                type="number"
                min={1}
                value={form.peopleCount}
                onChange={(e) => setForm((p) => ({ ...p, peopleCount: Number(e.target.value) }))}
                className="mt-1 w-full border border-slate-300 rounded-lg px-2 py-1"
              />
            </label>
            <label>
              <span className="text-[11px] font-bold text-slate-600">Children</span>
              <input
                type="number"
                min={0}
                value={form.childrenCount}
                onChange={(e) => setForm((p) => ({ ...p, childrenCount: Number(e.target.value) }))}
                className="mt-1 w-full border border-slate-300 rounded-lg px-2 py-1"
              />
            </label>
            <label>
              <span className="text-[11px] font-bold text-slate-600">Elderly</span>
              <input
                type="number"
                min={0}
                value={form.elderlyCount}
                onChange={(e) => setForm((p) => ({ ...p, elderlyCount: Number(e.target.value) }))}
                className="mt-1 w-full border border-slate-300 rounded-lg px-2 py-1"
              />
            </label>
          </div>

          <div className="space-y-1 text-xs">
            <label className="flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={form.immediateDanger}
                onChange={(e) => setForm((p) => ({ ...p, immediateDanger: e.target.checked }))}
              />
              Immediate flood / structural danger
            </label>
            <label className="flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={form.medicalEmergency}
                onChange={(e) => setForm((p) => ({ ...p, medicalEmergency: e.target.checked }))}
              />
              Urgent medical emergency
            </label>
            <label className="flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={form.hasAccessibilityNeed}
                onChange={(e) => setForm((p) => ({ ...p, hasAccessibilityNeed: e.target.checked }))}
              />
              Elderly / disability shelter accessibility needed
            </label>
          </div>

          <div>
            <div className="text-[11px] font-bold text-slate-600 mb-1">Requested Supplies</div>
            <div className="flex flex-wrap gap-1.5">
              {(['food', 'water', 'medicine', 'shelter', 'rescue'] as SupplyType[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleSupply(s)}
                  className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${
                    form.supplies.includes(s)
                      ? 'bg-navy-900 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <textarea
            rows={2}
            value={form.notes}
            onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
            className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
            placeholder="Situation details..."
          />

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold transition"
          >
            {offlineMode ? 'Save SOS Locally (IndexedDB)' : 'Submit & Prioritize SOS'}
          </button>
        </form>

        {/* Prioritized SOS Queue */}
        <div className="lg:col-span-8 space-y-3">
          {offlineQueue.length > 0 && (
            <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 space-y-2">
              <div className="font-extrabold text-amber-900 text-sm flex items-center gap-2">
                <WifiOff className="w-4 h-4" />
                Offline Stored Requests in IndexedDB ({offlineQueue.length})
              </div>
              {offlineQueue.map((q) => (
                <div key={q.id} className="bg-white border border-amber-200 rounded-xl p-3 text-xs flex items-center justify-between">
                  <div>
                    <b>{q.id}</b> • {q.title}
                    <div className="text-slate-500">{q.communicationStatus}</div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-amber-200 text-amber-900 font-bold">QUEUED OFFLINE</span>
                </div>
              ))}
            </div>
          )}

          {sortedSos.map((sos) => (
            <div key={sos.id} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-code font-bold text-navy-900 text-xs">{sos.id}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                        sos.priority === 'CRITICAL'
                          ? 'bg-red-600 text-white'
                          : sos.priority === 'URGENT'
                          ? 'bg-orange-500 text-white'
                          : 'bg-blue-600 text-white'
                      }`}
                    >
                      {sos.priority} • AI Score {sos.priorityScore}/100
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">
                      {sos.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <h4 className="font-extrabold text-navy-900 text-sm mt-1">{sos.title}</h4>
                  <div className="text-xs text-slate-600 mt-0.5">
                    Caller: <b>{sos.callerName}</b> • {sos.peopleCount} people ({sos.childrenCount} children, {sos.elderlyCount} elderly) • {sos.city}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() => {
                      computeRoutesForSos(sos.id);
                      setActiveTab('Live Disaster Map');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold flex items-center gap-1"
                  >
                    <MapPin className="w-3.5 h-3.5" /> Safe Route
                  </button>
                  {sos.status === 'PENDING_REVIEW' || sos.status === 'RELAYED' ? (
                    <button
                      onClick={() => acceptSosByNgo(sos.id, ngos[0].id)}
                      className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold"
                    >
                      Accept as NGO
                    </button>
                  ) : null}
                  {sos.status !== 'DELIVERED' && (
                    <button
                      onClick={() => markSosDelivered(sos.id)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Mark Delivered
                    </button>
                  )}
                </div>
              </div>

              {/* Transparent Priority Explanation */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs">
                <div className="font-bold text-navy-900 mb-1 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  AI Priority Explanation (Transparent Rules)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {sos.priorityExplanation.map((exp) => (
                    <span key={exp} className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[11px] text-slate-700">
                      {exp}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
