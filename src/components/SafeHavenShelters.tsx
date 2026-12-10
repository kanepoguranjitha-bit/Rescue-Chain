import React, { useMemo, useState } from 'react';
import {
  Accessibility,
  BedDouble,
  CheckCircle2,
  Droplets,
  HeartPulse,
  Home,
  Phone,
  ShieldCheck,
  Utensils,
} from 'lucide-react';
import { useRescue } from '../context/RescueContext';
import { matchSheltersForRequest } from '../services/aiEngines';

export const SafeHavenShelters: React.FC = () => {
  const { shelters, sosRequests, assignShelterToSos } = useRescue();
  const [selectedSosId, setSelectedSosId] = useState('SOS-101');
  const [cityFilter, setCityFilter] = useState<string>('ALL');
  const [requireAccessible, setRequireAccessible] = useState(false);

  const activeSos = sosRequests.find((s) => s.id === selectedSosId) || sosRequests[0];

  const aiMatches = useMemo(() => {
    if (!activeSos) return [];
    return matchSheltersForRequest(activeSos, shelters);
  }, [activeSos, shelters]);

  const filteredShelters = shelters.filter((sh) => {
    if (cityFilter !== 'ALL' && sh.city !== cityFilter) return false;
    if (requireAccessible && !sh.elderlyDisabledAccessible) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-navy-900 text-white rounded-2xl p-6 shadow-md grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-8 space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/20 border border-teal-400/40 text-teal-200 text-xs font-bold">
            <Home className="w-3.5 h-3.5" />
            SAFE HAVEN – AI Emergency Shelter Network
          </div>
          <h2 className="text-2xl font-extrabold">Verified Emergency Accommodation & AI Family Matching</h2>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
            Connects displaced families with Government relief camps, NGO shelters, community halls, designated schools, temporary accommodations, and medical camps. Safe Haven never routes families to a shelter without checking current available bed capacity.
          </p>
        </div>
        <div className="lg:col-span-4">
          <img
            src="/images/safe-haven-shelter.svg"
            alt="Safe Haven verified emergency relief shelter camp"
            className="w-full h-44 object-cover rounded-xl border border-white/20 bg-navy-950"
          />
        </div>
      </div>

      {/* AI Shelter Matching Agent Panel */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-extrabold text-navy-900 text-base">AI Shelter Matching Agent</h3>
            <p className="text-xs text-slate-600">
              Select an SOS family request to check real-time bed capacity, accessibility, medical support, and notify the operating NGO.
            </p>
          </div>
          <select
            value={selectedSosId}
            onChange={(e) => setSelectedSosId(e.target.value)}
            className="border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-navy-900"
          >
            {sosRequests.map((s) => (
              <option key={s.id} value={s.id}>
                {s.id}: {s.peopleCount} people • {s.area} ({s.city})
              </option>
            ))}
          </select>
        </div>

        {activeSos && (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs flex flex-wrap items-center justify-between gap-2">
            <div>
              <b>Family Profile ({activeSos.id}):</b> {activeSos.peopleCount} members ({activeSos.childrenCount} children, {activeSos.elderlyCount} elderly) • Medical Need: <b>{activeSos.medicalEmergency ? 'Yes' : 'No'}</b> • Accessibility Need: <b>{activeSos.hasAccessibilityNeed ? 'Yes' : 'No'}</b>
            </div>
            {activeSos.assignedShelterId && (
              <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                Assigned Shelter: {activeSos.assignedShelterId}
              </span>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {aiMatches.slice(0, 3).map(({ shelter, distanceKm, matchScore, reasons }) => (
            <div key={shelter.id} className="border-2 border-teal-500/40 bg-teal-50/40 rounded-xl p-4 flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-teal-800">{shelter.category}</span>
                  <span className="px-2 py-0.5 rounded-full bg-teal-700 text-white font-bold">
                    Match {matchScore}%
                  </span>
                </div>
                <div className="font-extrabold text-navy-900 text-sm mt-1">{shelter.name}</div>
                <div className="text-xs text-slate-600 mt-0.5">
                  {shelter.city} • {distanceKm} km away • Operator: {shelter.ngoOperator}
                </div>
                <ul className="mt-2 space-y-1 text-[11px] text-slate-700">
                  {reasons.map((r) => (
                    <li key={r} className="flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                      {r}
                    </li>
                  ))}
                </ul>
              </div>
              <button
                onClick={() => assignShelterToSos(activeSos.id, shelter.id)}
                className="w-full py-2 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold transition"
              >
                Reserve {activeSos.peopleCount} Beds & Notify {shelter.ngoOperator}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* All Verified Shelters Directory */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-extrabold text-navy-900 text-base">All Relief Camps & Shelters ({filteredShelters.length})</h3>
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-xs font-semibold flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={requireAccessible}
                onChange={(e) => setRequireAccessible(e.target.checked)}
              />
              Elderly & Disabled Accessible Only
            </label>
            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold"
            >
              <option value="ALL">All Cities</option>
              <option value="Hyderabad">Hyderabad</option>
              <option value="Vijayawada">Vijayawada</option>
              <option value="Warangal">Warangal</option>
              <option value="Chennai">Chennai</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredShelters.map((sh) => {
            const full = sh.availableBeds === 0;
            return (
              <div
                key={sh.id}
                className={`rounded-xl border p-4 space-y-2.5 ${
                  full ? 'border-red-200 bg-red-50/40' : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      {sh.category}
                    </span>
                    <h4 className="font-extrabold text-navy-900 text-sm mt-1">{sh.name}</h4>
                    <div className="text-xs text-slate-500">{sh.city} • Updated {sh.lastVerifiedUpdate}</div>
                  </div>
                  <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                </div>

                <div className="flex items-center justify-between bg-slate-50 rounded-lg px-3 py-2 text-xs">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <BedDouble className="w-4 h-4 text-navy-800" />
                    Available Beds
                  </span>
                  <span className={`font-extrabold ${full ? 'text-red-600' : 'text-emerald-700'}`}>
                    {sh.availableBeds} / {sh.totalCapacity} {full ? '(FULL)' : ''}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  <span className={`px-2 py-0.5 rounded-full flex items-center gap-1 ${sh.foodAvailable ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-400'}`}>
                    <Utensils className="w-3 h-3" /> Food
                  </span>
                  <span className={`px-2 py-0.5 rounded-full flex items-center gap-1 ${sh.drinkingWater ? 'bg-sky-100 text-sky-800' : 'bg-slate-100 text-slate-400'}`}>
                    <Droplets className="w-3 h-3" /> Water
                  </span>
                  <span className={`px-2 py-0.5 rounded-full flex items-center gap-1 ${sh.medicalAssistance ? 'bg-red-100 text-red-800' : 'bg-slate-100 text-slate-400'}`}>
                    <HeartPulse className="w-3 h-3" /> Medical
                  </span>
                  <span className={`px-2 py-0.5 rounded-full flex items-center gap-1 ${sh.elderlyDisabledAccessible ? 'bg-purple-100 text-purple-800' : 'bg-slate-100 text-slate-400'}`}>
                    <Accessibility className="w-3 h-3" /> Accessible
                  </span>
                </div>

                <div className="text-[11px] text-slate-600 flex items-center justify-between pt-1 border-t border-slate-100">
                  <span className="flex items-center gap-1">
                    <Phone className="w-3 h-3" /> {sh.contact}
                  </span>
                  <span className="font-semibold">{sh.ngoOperator}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
