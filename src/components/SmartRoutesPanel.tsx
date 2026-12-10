import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  MapPin,
  Plus,
  Route as RouteIcon,
  ShieldAlert,
  Truck,
} from 'lucide-react';
import { useRescue } from '../context/RescueContext';
import type { CityName } from '../types/rescue';

export const SmartRoutesPanel: React.FC = () => {
  const {
    sosRequests,
    hazards,
    activeRouteBundle,
    routeLoading,
    computeRoutesForSos,
    toggleHazardStatus,
    addRoadHazard,
    setActiveTab,
  } = useRescue();

  const [newHazard, setNewHazard] = useState({
    title: 'LB Nagar Ring Road Dip - Flood Warning',
    city: 'Hyderabad' as CityName,
    description: 'Knee-deep standing water; avoid low-clearance vans.',
    verified: true,
  });

  const handleAddHazard = (e: React.FormEvent) => {
    e.preventDefault();
    const coords: Record<CityName, [number, number]> = {
      Hyderabad: [17.3457, 78.5522],
      Vijayawada: [16.512, 80.642],
      Warangal: [17.981, 79.565],
      Chennai: [13.01, 80.231],
    };
    const [lat, lng] = coords[newHazard.city];
    addRoadHazard({
      title: newHazard.title,
      city: newHazard.city,
      lat,
      lng,
      radiusMeters: 750,
      severity: newHazard.verified ? 'BLOCKED' : 'UNVERIFIED',
      verified: newHazard.verified,
      reportedBy: 'Relief Coordinator Console',
      description: newHazard.description,
    });
    setNewHazard((p) => ({ ...p, title: '' }));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-navy-900 text-white rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-3xl">
          <div className="text-xs font-bold text-emerald-300 uppercase flex items-center gap-1.5">
            <RouteIcon className="w-4 h-4" /> Smart Route Agent (OSRM + Authoritative Hazard Overlay)
          </div>
          <h2 className="text-xl font-extrabold">Verified Ground Route Recommendation & Road Closure Control</h2>
          <p className="text-xs text-slate-200">
            Never labels a route safe solely because it exists on OpenStreetMap. Routes lacking current flood telemetry are flagged <strong>UNVERIFIED</strong> for human safety review.
          </p>
        </div>
        <button
          onClick={() => setActiveTab('Live Disaster Map')}
          className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1.5"
        >
          <MapPin className="w-4 h-4" /> View Routes on Live Map
        </button>
      </div>

      {/* SOS Selector & Active 3-Category Route Analysis */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-extrabold text-navy-900 text-base">Compute Routes for Active SOS</h3>
          <div className="flex items-center gap-2">
            <select
              value={activeRouteBundle?.sosId || 'SOS-101'}
              onChange={(e) => computeRoutesForSos(e.target.value)}
              className="border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-navy-900"
            >
              {sosRequests.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.id} – {s.title}
                </option>
              ))}
            </select>
            {routeLoading && <span className="text-xs font-bold text-blue-600">Routing...</span>}
          </div>
        </div>

        {activeRouteBundle && (
          <div className="space-y-4">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs flex flex-wrap items-center justify-between gap-2">
              <div>
                <b>Origin Warehouse:</b> {activeRouteBundle.warehouseName} → <b>Destination:</b> {activeRouteBundle.sosTitle}
              </div>
              <div className="flex items-center gap-2 font-bold text-navy-900">
                <Truck className="w-4 h-4" />
                {activeRouteBundle.vehicleAssigned}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Preferred Verified */}
              <div className="border-2 border-emerald-500 rounded-xl p-4 bg-emerald-50/50 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-emerald-900">1. PREFERRED VERIFIED ROUTE</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold">
                    {activeRouteBundle.safeVerifiedRoute.verificationStatus}
                  </span>
                </div>
                <div className="text-lg font-extrabold text-navy-900">
                  {activeRouteBundle.safeVerifiedRoute.distanceKm} km • {activeRouteBundle.safeVerifiedRoute.etaMinutes} mins
                </div>
                <div className="text-xs text-slate-700">{activeRouteBundle.safeVerifiedRoute.roadCondition}</div>
                <div className="text-[11px] text-emerald-800 flex items-center gap-1 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Source: {activeRouteBundle.safeVerifiedRoute.source} • Avoids Flooded Roads
                </div>
              </div>

              {/* Alternative / Shortest Blocked */}
              <div className="border border-red-300 rounded-xl p-4 bg-red-50/50 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-red-900">2. SHORTEST / ALTERNATIVE</span>
                  <span className="px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-bold">
                    {activeRouteBundle.shortestBlockedRoute.verificationStatus}
                  </span>
                </div>
                <div className="text-lg font-extrabold text-slate-900">
                  {activeRouteBundle.shortestBlockedRoute.distanceKm} km • {activeRouteBundle.shortestBlockedRoute.etaMinutes} mins
                </div>
                <div className="text-xs text-red-800 font-semibold">
                  {activeRouteBundle.shortestBlockedRoute.roadCondition}
                </div>
                <div className="text-[11px] text-red-700 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  {activeRouteBundle.shortestBlockedRoute.hazardWarnings[0] || 'Flood closure'}
                </div>
              </div>

              {/* Human Review Required */}
              <div className="border border-amber-300 rounded-xl p-4 bg-amber-50/50 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-amber-900">3. HUMAN SAFETY REVIEW</span>
                  <span className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px] font-bold">
                    UNVERIFIED
                  </span>
                </div>
                <div className="text-lg font-extrabold text-slate-900">
                  {activeRouteBundle.humanReviewRoute.distanceKm} km • {activeRouteBundle.humanReviewRoute.etaMinutes} mins
                </div>
                <div className="text-xs text-amber-900">{activeRouteBundle.humanReviewRoute.roadCondition}</div>
                <div className="text-[11px] text-amber-800 flex items-start gap-1">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{activeRouteBundle.humanReviewRoute.hazardWarnings[0]}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Coordinator Road Closure Manager */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleAddHazard} className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3 h-fit">
          <h3 className="font-extrabold text-navy-900 text-sm flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-red-600" />
            Coordinator: Log Road Closure / Flood Warning
          </h3>
          <input
            type="text"
            value={newHazard.title}
            onChange={(e) => setNewHazard((p) => ({ ...p, title: e.target.value }))}
            placeholder="Road / Bridge Name"
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
            required
          />
          <select
            value={newHazard.city}
            onChange={(e) => setNewHazard((p) => ({ ...p, city: e.target.value as CityName }))}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
          >
            <option value="Hyderabad">Hyderabad</option>
            <option value="Vijayawada">Vijayawada</option>
            <option value="Warangal">Warangal</option>
            <option value="Chennai">Chennai</option>
          </select>
          <textarea
            rows={2}
            value={newHazard.description}
            onChange={(e) => setNewHazard((p) => ({ ...p, description: e.target.value }))}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
            placeholder="Hazard description..."
          />
          <label className="flex items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={newHazard.verified}
              onChange={(e) => setNewHazard((p) => ({ ...p, verified: e.target.checked }))}
            />
            Verified by field authority
          </label>
          <button type="submit" className="w-full py-2 rounded-xl bg-navy-900 text-white text-xs font-bold">
            Publish Road Closure to Map & Route Agent
          </button>
        </form>

        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
          <h3 className="font-extrabold text-navy-900 text-sm">Active Road Closures & Flood Warnings ({hazards.length})</h3>
          <div className="space-y-2">
            {hazards.map((hz) => (
              <div key={hz.id} className="border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-code font-bold text-navy-900">{hz.id}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        hz.severity === 'BLOCKED'
                          ? 'bg-red-700 text-white'
                          : hz.severity === 'FLOODED'
                          ? 'bg-orange-500 text-white'
                          : 'bg-amber-200 text-amber-950'
                      }`}
                    >
                      {hz.severity}
                    </span>
                    <span className="text-slate-500">{hz.city} • {hz.updatedAt}</span>
                  </div>
                  <div className="font-bold text-slate-900 mt-0.5">{hz.title}</div>
                  <div className="text-slate-600">{hz.description}</div>
                </div>
                <button
                  onClick={() => toggleHazardStatus(hz.id)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 font-bold text-navy-900"
                >
                  Cycle Status
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
