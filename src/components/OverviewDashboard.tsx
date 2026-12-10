import React, { useState } from 'react';
import {
  Activity,
  ArrowRight,
  Bot,
  CheckCircle2,
  MapPin,
  MessageSquare,
  Plane,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Truck,
  WifiOff,
} from 'lucide-react';
import { DEMO_WORKFLOW_STEPS, useRescue } from '../context/RescueContext';
import { SmartDisasterMap } from './SmartDisasterMap';

export const OverviewDashboard: React.FC = () => {
  const {
    sosRequests,
    hospitals,
    ngos,
    volunteers,
    drones,
    shelters,
    vehicles,
    offlineQueue,
    setActiveTab,
    demoStep,
    demoAutoPlaying,
    setDemoAutoPlaying,
    runDemoStep,
    resetDemoScenario,
  } = useRescue();

  const [showFullMapInOverview, setShowFullMapInOverview] = useState(true);

  const totalBedsFree = shelters.reduce((a, s) => a + s.availableBeds, 0);
  const availableDrones = drones.filter((d) => d.status === 'AVAILABLE' || d.status === 'IN_FLIGHT').length;
  const criticalCount = sosRequests.filter((s) => s.priority === 'CRITICAL').length;

  return (
    <div className="space-y-6">
      {/* Hero Landing Section */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 text-white shadow-xl border border-navy-700">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 sm:p-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-600/20 border border-red-400/40 text-red-200 text-xs font-bold tracking-wide">
              <Sparkles className="w-3.5 h-3.5 text-red-400" />
              RESCUE CHAIN – When Networks Fail, Humanity Connects.
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              FROM THE SKY TO THE GROUND, HELP FINDS A WAY.
            </h1>
            <p className="text-slate-200 text-sm sm:text-base max-w-2xl leading-relaxed">
              AI-powered drones, intelligent mapping and humanitarian networks working together to deliver food, medical support and shelter when communities need them most. Lightweight emergency kits fly via human-approved UAVs while heavy food, medical equipment and shelter materials move via verified ground corridors.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                onClick={() => setActiveTab('Live Disaster Map')}
                className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold flex items-center gap-2 shadow-lg transition"
              >
                <MapPin className="w-4 h-4" />
                Open Full-Screen Disaster Map
              </button>
              <button
                onClick={() => setActiveTab('AI Assistant')}
                className="px-4 py-2.5 rounded-xl bg-white text-navy-900 hover:bg-slate-100 text-sm font-bold flex items-center gap-2 transition"
              >
                <MessageSquare className="w-4 h-4 text-navy-800" />
                Talk to RESCUE AI
              </button>
              <button
                onClick={() => {
                  runDemoStep(1);
                  setDemoAutoPlaying(true);
                }}
                className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-sm font-extrabold flex items-center gap-2 transition"
              >
                <Play className="w-4 h-4" />
                Play 14-Step Flood Demo
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative rounded-2xl overflow-hidden border border-white/15 shadow-2xl bg-navy-950">
              <img
                src="/images/hero-rescue-ops.jpg"
                alt="Humanitarian drone and ground rescue truck flood operation"
                className="w-full h-60 sm:h-72 object-cover"
              />
              <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-navy-950 via-navy-950/80 to-transparent p-4 flex items-center justify-between text-xs">
                <span className="font-semibold text-sky-200">Dual-Mode Aerial + Ground Relief</span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-bold">
                  Human-Supervised UAV
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 3 Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 px-6 sm:px-8 pb-7">
          <button
            onClick={() => setActiveTab('Drone Rescue')}
            className="text-left bg-white/10 hover:bg-white/15 border border-white/15 rounded-xl p-4 transition group"
          >
            <div className="flex items-center justify-between">
              <span className="p-2 rounded-lg bg-sky-500/20 text-sky-300">
                <Plane className="w-5 h-5" />
              </span>
              <ArrowRight className="w-4 h-4 text-slate-300 group-hover:translate-x-1 transition" />
            </div>
            <div className="mt-3 font-extrabold text-sm tracking-wide">1. SMART DRONE DELIVERY</div>
            <p className="text-xs text-slate-200 mt-1">
              Bringing essential lightweight food & cold-chain medical supplies to hard-to-reach communities under human supervision.
            </p>
          </button>

          <button
            onClick={() => setActiveTab('Smart Routes')}
            className="text-left bg-white/10 hover:bg-white/15 border border-white/15 rounded-xl p-4 transition group"
          >
            <div className="flex items-center justify-between">
              <span className="p-2 rounded-lg bg-emerald-500/20 text-emerald-300">
                <Truck className="w-5 h-5" />
              </span>
              <ArrowRight className="w-4 h-4 text-slate-300 group-hover:translate-x-1 transition" />
            </div>
            <div className="mt-3 font-extrabold text-sm tracking-wide">2. INTELLIGENT SAFE ROUTES</div>
            <p className="text-xs text-slate-200 mt-1">
              Helping rescue teams find accessible delivery routes using OSRM + verified flood closures, flagging unverified roads.
            </p>
          </button>

          <button
            onClick={() => setActiveTab('Safe Haven Shelters')}
            className="text-left bg-white/10 hover:bg-white/15 border border-white/15 rounded-xl p-4 transition group"
          >
            <div className="flex items-center justify-between">
              <span className="p-2 rounded-lg bg-amber-500/20 text-amber-300">
                <ShieldCheck className="w-5 h-5" />
              </span>
              <ArrowRight className="w-4 h-4 text-slate-300 group-hover:translate-x-1 transition" />
            </div>
            <div className="mt-3 font-extrabold text-sm tracking-wide">3. AI SHELTER MATCHING</div>
            <p className="text-xs text-slate-200 mt-1">
              Connecting affected families with verified emergency accommodation after confirming real-time bed & accessibility capacity.
            </p>
          </button>
        </div>
      </section>

      {/* Command KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        {[
          { label: 'Active SOS', value: sosRequests.length, sub: `${criticalCount} Critical`, color: 'border-l-red-600' },
          { label: 'Hospitals Ready', value: hospitals.length, sub: `${hospitals.reduce((a, h) => a + h.availableBeds, 0)} Beds Free`, color: 'border-l-blue-600' },
          { label: 'NGO Partners', value: ngos.length, sub: `${volunteers.length} Volunteers`, color: 'border-l-purple-600' },
          { label: 'Vehicles Live', value: vehicles.length, sub: '5s GPS Telemetry', color: 'border-l-navy-900' },
          { label: 'Rescue Drones', value: drones.length, sub: `${availableDrones} Ready/Active`, color: 'border-l-sky-600' },
          { label: 'Safe Haven Beds', value: totalBedsFree, sub: `${offlineQueue.length} Offline Queued`, color: 'border-l-emerald-600' },
        ].map((kpi) => (
          <div key={kpi.label} className={`bg-white border border-slate-200 border-l-4 ${kpi.color} rounded-xl p-3.5 shadow-sm`}>
            <div className="text-[11px] font-bold uppercase text-slate-500">{kpi.label}</div>
            <div className="text-2xl font-extrabold text-navy-900 mt-0.5">{kpi.value}</div>
            <div className="text-[11px] text-slate-600 font-medium">{kpi.sub}</div>
          </div>
        ))}
      </div>

      {/* 14-Step Hackathon Flood Emergency Demonstration Panel */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-extrabold text-navy-900 flex items-center gap-2">
              <Activity className="w-4 h-4 text-red-600" />
              Live Hackathon Flood Demo: Isolated Village (Family of 5 + Medical Emergency)
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Step through or auto-play the end-to-end 14-step disaster coordination workflow across offline SOS, Volunteer Relay, RESCUE AI, Safe Routes, Drone Approval, and Safe Haven Shelter.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setDemoAutoPlaying(!demoAutoPlaying)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
                demoAutoPlaying ? 'bg-amber-500 text-slate-950' : 'bg-navy-900 text-white hover:bg-navy-800'
              }`}
            >
              <Play className="w-3.5 h-3.5" />
              {demoAutoPlaying ? 'Pause Auto-Demo' : demoStep === 0 ? 'Start Auto-Demo' : 'Resume Auto-Demo'}
            </button>
            <button
              onClick={resetDemoScenario}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50 flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2">
          {DEMO_WORKFLOW_STEPS.map((s) => {
            const done = demoStep >= s.step;
            const current = demoStep === s.step;
            return (
              <button
                key={s.step}
                onClick={() => runDemoStep(s.step)}
                title={s.detail}
                className={`text-left p-2.5 rounded-xl border text-xs transition ${
                  current
                    ? 'bg-navy-900 text-white border-navy-900 ring-2 ring-red-400'
                    : done
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                    : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between font-bold">
                  <span>Step {s.step}</span>
                  {done && <CheckCircle2 className={`w-3.5 h-3.5 ${current ? 'text-emerald-300' : 'text-emerald-600'}`} />}
                </div>
                <div className="font-semibold mt-1 leading-snug">{s.title}</div>
              </button>
            );
          })}
        </div>

        {demoStep > 0 && (
          <div className="mt-3 p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs text-navy-900 flex flex-wrap items-center justify-between gap-2">
            <div>
              <strong>Active Demo Step {demoStep}/14:</strong> {DEMO_WORKFLOW_STEPS[demoStep - 1]?.detail}
            </div>
            <div className="flex items-center gap-2 font-bold">
              {demoStep <= 2 && (
                <span className="flex items-center gap-1 text-amber-700">
                  <WifiOff className="w-3.5 h-3.5" /> Offline Mode Active
                </span>
              )}
              <button
                onClick={() => setActiveTab('AI Agent Activity')}
                className="text-navy-800 underline flex items-center gap-1"
              >
                <Bot className="w-3.5 h-3.5" /> Inspect Agent Audit Log
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Embedded Live Command Map Preview */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-navy-900">Live Disaster Response Command Map</h2>
          <button
            onClick={() => setShowFullMapInOverview((v) => !v)}
            className="text-xs font-semibold text-navy-800 hover:underline"
          >
            {showFullMapInOverview ? 'Collapse Map Preview' : 'Expand Map Preview'}
          </button>
        </div>
        {showFullMapInOverview && <SmartDisasterMap compact />}
      </section>
    </div>
  );
};
