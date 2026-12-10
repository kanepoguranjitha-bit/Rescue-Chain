import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  AlertTriangle,
  Compass,
  Crosshair,
  DownloadCloud,
  Layers,
  MapPin,
  Navigation,
  RefreshCw,
  Route as RouteIcon,
  Search,
  ShieldAlert,
  Truck,
  WifiOff,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { CITY_CENTERS } from '../data/seedData';
import { useRescue } from '../context/RescueContext';
import { haversineKm } from '../services/aiEngines';

type QuickFilter = 'ALL' | 'SOS' | 'HOSPITALS' | 'NGOS' | 'VOLUNTEERS' | 'WAREHOUSES' | 'VEHICLES';

interface LayerState {
  sos: boolean;
  hospitals: boolean;
  ngos: boolean;
  volunteers: boolean;
  warehouses: boolean;
  vehicles: boolean;
  hazards: boolean;
  shelters: boolean;
  drones: boolean;
}

function makeBadgeIcon(color: string, label: string, pulse = false, size = 28): L.DivIcon {
  const pulseCls = pulse ? 'sos-marker-pulse' : '';
  return L.divIcon({
    className: 'rc-div-icon',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
    html: `<div class="${pulseCls}" style="
      width:${size}px;height:${size}px;border-radius:9999px;
      background:${color};border:2.5px solid #ffffff;
      color:#ffffff;font-weight:800;font-size:11px;
      display:flex;align-items:center;justify-content:center;
      box-shadow:0 3px 8px rgba(10,31,68,0.35);
    ">${label}</div>`,
  });
}

export const SmartDisasterMap: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const {
    sosRequests,
    hospitals,
    ngos,
    volunteers,
    warehouses,
    hazards,
    vehicles,
    shelters,
    drones,
    offlineMode,
    toggleOfflineMode,
    offlineQueue,
    mapCacheMeta,
    relayOfflineQueue,
    submitSosRequest,
    selectedSosId,
    activeRouteBundle,
    routeLoading,
    navigationActive,
    setNavigationActive,
    computeRoutesForSos,
    toggleHazardStatus,
  } = useRescue();

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layersRef = useRef<{
    markers: L.LayerGroup;
    vehicles: L.LayerGroup;
    routes: L.LayerGroup;
    user: L.LayerGroup;
  } | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState<string>('Hyderabad');
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('ALL');
  const [layers, setLayers] = useState<LayerState>({
    sos: true,
    hospitals: true,
    ngos: true,
    volunteers: true,
    warehouses: true,
    vehicles: true,
    hazards: true,
    shelters: true,
    drones: true,
  });

  const [nearestHelpCard, setNearestHelpCard] = useState<{
    userLat: number;
    userLng: number;
    hospital: string;
    ngo: string;
    warehouse: string;
    volunteer: string;
    shelter: string;
  } | null>(null);
  const [showOfflineSosModal, setShowOfflineSosModal] = useState(false);
  const [offlineForm, setOfflineForm] = useState({
    callerName: 'Raju & Family',
    area: 'Kukatpally Isolated Hamlet',
    peopleCount: 5,
    medicalEmergency: true,
  });

  const applyQuickFilter = (qf: QuickFilter) => {
    setQuickFilter(qf);
    if (qf === 'ALL') {
      setLayers({
        sos: true,
        hospitals: true,
        ngos: true,
        volunteers: true,
        warehouses: true,
        vehicles: true,
        hazards: true,
        shelters: true,
        drones: true,
      });
    } else {
      setLayers({
        sos: qf === 'SOS',
        hospitals: qf === 'HOSPITALS',
        ngos: qf === 'NGOS',
        volunteers: qf === 'VOLUNTEERS',
        warehouses: qf === 'WAREHOUSES',
        vehicles: qf === 'VEHICLES',
        hazards: true,
        shelters: false,
        drones: false,
      });
    }
  };

  // Search filtering
  const q = searchQuery.trim().toLowerCase();
  const filteredSos = useMemo(
    () =>
      sosRequests.filter(
        (s) =>
          !q ||
          s.title.toLowerCase().includes(q) ||
          s.city.toLowerCase().includes(q) ||
          s.area.toLowerCase().includes(q)
      ),
    [sosRequests, q]
  );

  // Initialize Leaflet Map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [17.455, 78.435],
      zoom: 12,
      zoomControl: false,
    });

    const OfflineGrid = L.GridLayer.extend({
      createTile: function (coords: L.Coords) {
        const tile = document.createElement('canvas');
        const size = this.getTileSize();
        tile.width = size.x;
        tile.height = size.y;
        const ctx = tile.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(0, 0, size.x, size.y);
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 1;
          ctx.strokeRect(0, 0, size.x, size.y);
          ctx.fillStyle = '#64748b';
          ctx.font = '10px monospace';
          ctx.fillText(`OFFLINE GRID ${coords.z}/${coords.x}/${coords.y}`, 8, 18);
        }
        return tile;
      },
    });
    new (OfflineGrid as unknown as { new (): L.GridLayer })().addTo(map);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors | RESCUE CHAIN Command',
      maxZoom: 19,
    }).addTo(map);

    const markers = L.layerGroup().addTo(map);
    const vehiclesGrp = L.layerGroup().addTo(map);
    const routes = L.layerGroup().addTo(map);
    const user = L.layerGroup().addTo(map);

    mapRef.current = map;
    layersRef.current = { markers, vehicles: vehiclesGrp, routes, user };

    return () => {
      map.remove();
      mapRef.current = null;
      layersRef.current = null;
    };
  }, []);

  // Pan map when user switches city or clicks a search result city
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (q) {
      const matchedCity = Object.keys(CITY_CENTERS).find((c) => c.toLowerCase().includes(q));
      if (matchedCity) {
        const cfg = CITY_CENTERS[matchedCity];
        map.setView([cfg.lat, cfg.lng], cfg.zoom);
        return;
      }
      if (filteredSos[0]) {
        map.setView([filteredSos[0].lat, filteredSos[0].lng], 13);
      }
    }
  }, [q, filteredSos]);

  const handleCitySelect = (city: string) => {
    setSelectedCity(city);
    const cfg = CITY_CENTERS[city];
    if (cfg && mapRef.current) {
      mapRef.current.flyTo([cfg.lat, cfg.lng], cfg.zoom, { duration: 0.8 });
    }
  };

  // Render static/semi-static markers (SOS, Hospitals, Warehouses, NGOs, Volunteers, Hazards, Shelters, Drones)
  useEffect(() => {
    const grp = layersRef.current?.markers;
    if (!grp) return;
    grp.clearLayers();

    if (layers.hazards) {
      hazards.forEach((hz) => {
        if (q && !hz.title.toLowerCase().includes(q) && !hz.city.toLowerCase().includes(q)) return;
        const circleColor = hz.severity === 'UNVERIFIED' ? '#D97706' : '#7F1D1D';
        L.circle([hz.lat, hz.lng], {
          radius: hz.radiusMeters,
          color: circleColor,
          fillColor: circleColor,
          fillOpacity: 0.2,
          weight: 2,
          dashArray: hz.verified ? undefined : '6 4',
        }).addTo(grp);

        const icon = makeBadgeIcon('#7F1D1D', '!', false, 26);
        const marker = L.marker([hz.lat, hz.lng], { icon });
        const popupEl = document.createElement('div');
        popupEl.innerHTML = `
          <div style="padding:12px;font-family:Inter,sans-serif;">
            <div style="font-size:11px;font-weight:700;color:#7F1D1D;text-transform:uppercase;">${
              hz.verified ? 'Verified Road Hazard' : 'Unverified Hazard Report'
            }</div>
            <div style="font-weight:700;font-size:13px;color:#0F172A;margin-top:2px;">${hz.title}</div>
            <div style="font-size:12px;color:#475569;margin-top:4px;">${hz.description}</div>
            <div style="font-size:11px;color:#64748B;margin-top:4px;">Updated: ${hz.updatedAt}</div>
            <button id="hz-btn-${hz.id}" style="margin-top:8px;width:100%;padding:6px 10px;border-radius:6px;background:#0A1F44;color:#fff;font-size:11px;font-weight:600;border:none;cursor:pointer;">
              Toggle Closure / Verification Status
            </button>
          </div>
        `;
        marker.bindPopup(popupEl);
        marker.on('popupopen', () => {
          const btn = document.getElementById(`hz-btn-${hz.id}`);
          if (btn) btn.onclick = () => toggleHazardStatus(hz.id);
        });
        marker.addTo(grp);
      });
    }

    if (layers.warehouses) {
      warehouses.forEach((wh) => {
        if (q && !wh.name.toLowerCase().includes(q) && !wh.city.toLowerCase().includes(q)) return;
        const icon = makeBadgeIcon('#16A34A', 'W', false, 28);
        L.marker([wh.lat, wh.lng], { icon })
          .bindPopup(
            `<div style="padding:12px;font-family:Inter,sans-serif;">
              <div style="font-size:11px;font-weight:700;color:#15803D;">RELIEF CENTRE / WAREHOUSE</div>
              <div style="font-weight:700;font-size:13px;color:#0F172A;margin-top:2px;">${wh.name} - ${wh.foodPackets} Food Packets</div>
              <div style="font-size:12px;color:#334155;margin-top:4px;">Water: ${wh.waterLiters.toLocaleString()}L | Med Kits: ${wh.medicalKits} | Shelter Kits: ${wh.shelterKits}</div>
            </div>`
          )
          .addTo(grp);
      });
    }

    if (layers.hospitals) {
      hospitals.forEach((h) => {
        if (q && !h.name.toLowerCase().includes(q) && !h.city.toLowerCase().includes(q)) return;
        const icon = makeBadgeIcon('#2563EB', 'H+', false, 28);
        L.marker([h.lat, h.lng], { icon })
          .bindPopup(
            `<div style="padding:12px;font-family:Inter,sans-serif;">
              <div style="font-size:11px;font-weight:700;color:#1D4ED8;">HOSPITAL</div>
              <div style="font-weight:700;font-size:13px;color:#0F172A;margin-top:2px;">${h.name} - ${h.availableBeds} Beds Available</div>
              <div style="font-size:12px;color:#334155;margin-top:4px;">ICU Beds: ${h.icuBeds} | Cold-Chain: ${h.coldChainStorage ? 'Yes (2-8°C)' : 'No'}</div>
              <div style="font-size:11px;color:#64748B;margin-top:4px;">Contact: ${h.contact}</div>
            </div>`
          )
          .addTo(grp);
      });
    }

    if (layers.ngos) {
      ngos.forEach((n) => {
        if (q && !n.name.toLowerCase().includes(q) && !n.city.toLowerCase().includes(q)) return;
        const icon = makeBadgeIcon('#7C3AED', 'N', false, 26);
        L.marker([n.lat, n.lng], { icon })
          .bindPopup(
            `<div style="padding:12px;font-family:Inter,sans-serif;">
              <div style="font-size:11px;font-weight:700;color:#6D28D9;">NGO PARTNER</div>
              <div style="font-weight:700;font-size:13px;color:#0F172A;margin-top:2px;">${n.name}</div>
              <div style="font-size:12px;color:#334155;margin-top:4px;">${n.specialty}</div>
              <div style="font-size:11px;color:#475569;margin-top:4px;">Teams: ${n.activeTeams} | Responders: ${n.availableResponders}</div>
            </div>`
          )
          .addTo(grp);
      });
    }

    if (layers.volunteers) {
      volunteers.forEach((v) => {
        if (q && !v.name.toLowerCase().includes(q) && !v.city.toLowerCase().includes(q)) return;
        const icon = makeBadgeIcon('#EAB308', 'V', false, 22);
        L.marker([v.lat, v.lng], { icon })
          .bindPopup(
            `<div style="padding:12px;font-family:Inter,sans-serif;">
              <div style="font-size:11px;font-weight:700;color:#A16207;">VOLUNTEER RESPONDER</div>
              <div style="font-weight:700;font-size:13px;color:#0F172A;margin-top:2px;">${v.name} - ${v.distanceLabel}</div>
              <div style="font-size:12px;color:#334155;margin-top:4px;">Status: ${v.status} | Mesh Relay: ${v.hasMeshRelay ? 'Enabled' : 'Standard'}</div>
            </div>`
          )
          .addTo(grp);
      });
    }

    if (layers.shelters) {
      shelters.forEach((sh) => {
        if (q && !sh.name.toLowerCase().includes(q) && !sh.city.toLowerCase().includes(q)) return;
        const icon = makeBadgeIcon('#0D9488', 'S', false, 25);
        L.marker([sh.lat, sh.lng], { icon })
          .bindPopup(
            `<div style="padding:12px;font-family:Inter,sans-serif;">
              <div style="font-size:11px;font-weight:700;color:#0F766E;">SAFE HAVEN SHELTER</div>
              <div style="font-weight:700;font-size:13px;color:#0F172A;margin-top:2px;">${sh.name}</div>
              <div style="font-size:12px;color:#334155;margin-top:4px;">Available Beds: <b>${sh.availableBeds}/${sh.totalCapacity}</b> | Accessible: ${sh.elderlyDisabledAccessible ? 'Yes' : 'Limited'}</div>
              <div style="font-size:11px;color:#64748B;margin-top:4px;">Updated: ${sh.lastVerifiedUpdate}</div>
            </div>`
          )
          .addTo(grp);
      });
    }

    if (layers.drones) {
      drones.forEach((d) => {
        const icon = makeBadgeIcon('#0284C7', 'UAV', false, 26);
        L.marker([d.lat, d.lng], { icon })
          .bindPopup(
            `<div style="padding:12px;font-family:Inter,sans-serif;">
              <div style="font-size:11px;font-weight:700;color:#0369A1;">RESCUE DRONE</div>
              <div style="font-weight:700;font-size:13px;color:#0F172A;margin-top:2px;">${d.name}</div>
              <div style="font-size:12px;color:#334155;margin-top:4px;">Status: ${d.status} | Battery: ${d.batteryPct}% | Max Payload: ${d.maxPayloadKg}kg</div>
            </div>`
          )
          .addTo(grp);
      });
    }

    if (layers.sos) {
      filteredSos.forEach((sos) => {
        const isCritical = sos.priority === 'CRITICAL';
        const color = isCritical ? '#DC2626' : '#F97316';
        const icon = makeBadgeIcon(color, 'SOS', isCritical, 32);
        const marker = L.marker([sos.lat, sos.lng], { icon });

        const popupEl = document.createElement('div');
        popupEl.innerHTML = `
          <div style="padding:12px;font-family:Inter,sans-serif;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span style="font-size:11px;font-weight:800;color:${color};">${sos.priority} SOS • ${sos.id}</span>
              <span style="font-size:10px;background:#F1F5F9;padding:2px 6px;border-radius:999px;font-weight:700;color:#0A1F44;">Score ${sos.priorityScore}</span>
            </div>
            <div style="font-weight:700;font-size:13px;color:#0F172A;margin-top:4px;">${sos.title}</div>
            <div style="font-size:12px;color:#334155;margin-top:4px;">People: ${sos.peopleCount} | Status: <b>${sos.status.replace(/_/g, ' ')}</b></div>
            <div style="font-size:11px;color:#64748B;margin-top:2px;">${sos.communicationStatus}</div>
            <button id="route-btn-${sos.id}" style="margin-top:10px;width:100%;padding:7px 10px;border-radius:8px;background:#0A1F44;color:#fff;font-size:12px;font-weight:700;border:none;cursor:pointer;">
              Show Safe Route
            </button>
          </div>
        `;
        marker.bindPopup(popupEl);
        marker.on('popupopen', () => {
          const btn = document.getElementById(`route-btn-${sos.id}`);
          if (btn) {
            btn.onclick = () => {
              computeRoutesForSos(sos.id);
            };
          }
        });
        marker.addTo(grp);
      });
    }
  }, [
    layers,
    hazards,
    warehouses,
    hospitals,
    ngos,
    volunteers,
    shelters,
    drones,
    filteredSos,
    q,
    computeRoutesForSos,
    toggleHazardStatus,
  ]);

  // Render live moving vehicles every 5s
  useEffect(() => {
    const grp = layersRef.current?.vehicles;
    if (!grp) return;
    grp.clearLayers();
    if (!layers.vehicles) return;

    vehicles.forEach((v) => {
      const icon = makeBadgeIcon('#0A1F44', 'TRK', false, 28);
      L.marker([v.lat, v.lng], { icon })
        .bindPopup(
          `<div style="padding:12px;font-family:Inter,sans-serif;">
            <div style="font-size:11px;font-weight:700;color:#0A1F44;">LIVE RESCUE VEHICLE • ${v.status}</div>
            <div style="font-weight:700;font-size:13px;color:#0F172A;margin-top:2px;">${v.callSign} (${v.driverName})</div>
            <div style="font-size:12px;color:#334155;margin-top:4px;"><b>Supplies:</b> ${v.suppliesCarrying}</div>
            <div style="font-size:12px;color:#334155;margin-top:2px;"><b>Destination:</b> ${v.destination}</div>
            <div style="font-size:12px;color:#15803D;font-weight:700;margin-top:4px;">Live ETA: ${v.etaMinutes} mins</div>
          </div>`
        )
        .addTo(grp);
    });
  }, [vehicles, layers.vehicles]);

  // Render Smart Route Polylines (Shortest Blocked RED, Safe Verified GREEN/BLUE, Human Review AMBER)
  useEffect(() => {
    const grp = layersRef.current?.routes;
    if (!grp || !activeRouteBundle) return;
    grp.clearLayers();

    // 1. Shortest Route (RED - Blocked due to Flood)
    L.polyline(activeRouteBundle.shortestBlockedRoute.coordinates, {
      color: '#DC2626',
      weight: 4,
      dashArray: '8 8',
      opacity: 0.85,
    })
      .bindPopup(
        `<div style="padding:10px;font-family:Inter,sans-serif;">
          <b style="color:#DC2626;">Shortest Route — FLOOD BLOCKED</b><br/>
          <span>${activeRouteBundle.shortestBlockedRoute.distanceKm} km • ${activeRouteBundle.shortestBlockedRoute.roadCondition}</span>
        </div>`
      )
      .addTo(grp);

    // 3. Human Safety Review Route (AMBER - UNVERIFIED)
    L.polyline(activeRouteBundle.humanReviewRoute.coordinates, {
      color: '#D97706',
      weight: 3,
      dashArray: '3 7',
      opacity: 0.75,
    })
      .bindPopup(
        `<div style="padding:10px;font-family:Inter,sans-serif;">
          <b style="color:#B45309;">UNVERIFIED Route — Human Safety Review Required</b><br/>
          <span>${activeRouteBundle.humanReviewRoute.distanceKm} km • ${activeRouteBundle.humanReviewRoute.etaMinutes} mins</span>
        </div>`
      )
      .addTo(grp);

    // 2. Safe Verified Route (GREEN + BLUE core)
    L.polyline(activeRouteBundle.safeVerifiedRoute.coordinates, {
      color: '#16A34A',
      weight: 7,
      opacity: 0.9,
    })
      .bindPopup(
        `<div style="padding:10px;font-family:Inter,sans-serif;">
          <b style="color:#15803D;">Safe Verified Route (${activeRouteBundle.safeVerifiedRoute.source})</b><br/>
          <span>${activeRouteBundle.safeVerifiedRoute.distanceKm} km • ${activeRouteBundle.safeVerifiedRoute.etaMinutes} mins</span><br/>
          <span>${activeRouteBundle.vehicleAssigned}</span>
        </div>`
      )
      .addTo(grp);

    L.polyline(activeRouteBundle.safeVerifiedRoute.coordinates, {
      color: '#2563EB',
      weight: 2.5,
      opacity: 0.95,
    }).addTo(grp);
  }, [activeRouteBundle]);

  const handleFindNearestHelp = () => {
    const applyCoords = (lat: number, lng: number) => {
      const grp = layersRef.current?.user;
      if (grp && mapRef.current) {
        grp.clearLayers();
        const icon = makeBadgeIcon('#0EA5E9', 'ME', true, 30);
        L.marker([lat, lng], { icon }).bindPopup('<b>Your Current Location</b>').addTo(grp);
        mapRef.current.flyTo([lat, lng], 13, { duration: 0.8 });
      }
      const nearest = <T extends { lat: number; lng: number }>(arr: T[]) =>
        [...arr].sort((a, b) => haversineKm(lat, lng, a.lat, a.lng) - haversineKm(lat, lng, b.lat, b.lng))[0];

      const nh = nearest(hospitals);
      const nn = nearest(ngos);
      const nw = nearest(warehouses);
      const nv = nearest(volunteers);
      const ns = nearest(shelters.filter((s) => s.availableBeds > 0));

      setNearestHelpCard({
        userLat: lat,
        userLng: lng,
        hospital: `${nh.name} (${haversineKm(lat, lng, nh.lat, nh.lng).toFixed(1)} km)`,
        ngo: `${nn.name} (${haversineKm(lat, lng, nn.lat, nn.lng).toFixed(1)} km)`,
        warehouse: `${nw.name} (${haversineKm(lat, lng, nw.lat, nw.lng).toFixed(1)} km)`,
        volunteer: `${nv.name} (${haversineKm(lat, lng, nv.lat, nv.lng).toFixed(1)} km)`,
        shelter: `${ns.name} (${ns.availableBeds} beds)`,
      });
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => applyCoords(pos.coords.latitude, pos.coords.longitude),
        () => applyCoords(17.4948, 78.3996),
        { timeout: 2500 }
      );
    } else {
      applyCoords(17.4948, 78.3996);
    }
  };

  const handleQuickOfflineSos = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitSosRequest({
      callerName: offlineForm.callerName,
      city: 'Hyderabad',
      area: offlineForm.area,
      lat: 17.489,
      lng: 78.392,
      peopleCount: offlineForm.peopleCount,
      childrenCount: 2,
      elderlyCount: 1,
      immediateDanger: true,
      medicalEmergency: offlineForm.medicalEmergency,
      hasAccessibilityNeed: true,
      suppliesRequested: ['food', 'water', 'medicine'],
      notes: 'Submitted in Offline Map Mode -> IndexedDB queue.',
    });
    setShowOfflineSosModal(false);
  };

  return (
    <div className="flex flex-col bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
      {/* Top Stats Bar */}
      <div className="bg-navy-900 text-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 sm:gap-4">
          <span className="font-extrabold tracking-tight text-sm sm:text-base flex items-center gap-2">
            <MapPin className="w-4 h-4 text-red-400" />
            SMART DISASTER ROUTE MAP
          </span>
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="bg-red-600/90 px-2.5 py-1 rounded-full">SOS: {sosRequests.length}</span>
            <span className="bg-blue-600/90 px-2.5 py-1 rounded-full">Hospitals: {hospitals.length}</span>
            <span className="bg-purple-600/90 px-2.5 py-1 rounded-full">NGOs: {ngos.length}</span>
            <span className="bg-amber-500 text-slate-950 px-2.5 py-1 rounded-full">Volunteers: {volunteers.length}</span>
            <span className="bg-emerald-600/90 px-2.5 py-1 rounded-full">Vehicles Live: {vehicles.length}</span>
          </div>
        </div>

        {/* Offline Map Mode Toggle */}
        <div className="flex items-center gap-2">
          {offlineQueue.length > 0 && (
            <button
              onClick={() => relayOfflineQueue()}
              className="px-2.5 py-1 rounded-lg bg-amber-400 text-navy-950 text-xs font-bold hover:bg-amber-300 flex items-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Sync {offlineQueue.length} Pending SOS
            </button>
          )}
          <button
            onClick={() => toggleOfflineMode()}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
              offlineMode
                ? 'bg-red-600 text-white ring-2 ring-red-300'
                : 'bg-navy-800 text-slate-100 hover:bg-navy-700 border border-slate-600'
            }`}
          >
            {offlineMode ? <WifiOff className="w-3.5 h-3.5" /> : <DownloadCloud className="w-3.5 h-3.5" />}
            Offline Map Mode: {offlineMode ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      {/* Offline Banner */}
      {offlineMode && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
          <div className="flex items-center gap-2 font-medium">
            <WifiOff className="w-4 h-4 text-amber-700" />
            <span>
              <strong>Map data saved offline.</strong> SOS requests will be saved and synced later.{' '}
              {mapCacheMeta ? `(IndexedDB snapshot: ${mapCacheMeta.itemCount} records @ ${mapCacheMeta.savedAt})` : ''}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-full bg-amber-200 font-bold">
              Pending Offline SOS: {offlineQueue.length}
            </span>
            <button
              onClick={() => setShowOfflineSosModal(true)}
              className="px-2.5 py-1 rounded bg-red-600 text-white font-semibold hover:bg-red-700"
            >
              + Submit Offline SOS
            </button>
          </div>
        </div>
      )}

      {/* Main Split Command Layout */}
      <div className={`grid grid-cols-1 lg:grid-cols-12 ${compact ? 'min-h-[540px]' : 'min-h-[680px]'}`}>
        {/* Left Side Control Panel */}
        <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-slate-200 bg-white p-4 flex flex-col gap-4 overflow-y-auto max-h-[740px]">
          {/* Search */}
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Search Location / Area</label>
            <div className="relative mt-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Hyderabad, Kukatpally..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-800"
              />
            </div>
          </div>

          {/* Region Buttons */}
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Command Region</div>
            <div className="grid grid-cols-2 gap-1.5">
              {Object.keys(CITY_CENTERS).map((city) => (
                <button
                  key={city}
                  onClick={() => handleCitySelect(city)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition ${
                    selectedCity === city
                      ? 'bg-navy-900 text-white border-navy-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {city}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Location-Based Filters */}
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center gap-1">
              <Layers className="w-3.5 h-3.5" /> Quick Map Filter
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['ALL', 'Show All'],
                  ['SOS', 'SOS Only'],
                  ['HOSPITALS', 'Hospitals'],
                  ['NGOS', 'NGOs'],
                  ['VOLUNTEERS', 'Volunteers'],
                  ['WAREHOUSES', 'Warehouses'],
                  ['VEHICLES', 'Vehicles'],
                ] as [QuickFilter, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => applyQuickFilter(key)}
                  className={`px-2 py-1 rounded-md text-xs font-semibold transition ${
                    quickFilter === key
                      ? 'bg-red-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Layer Checkboxes */}
          <div className="border-t border-slate-100 pt-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">Toggle Layers</div>
            <div className="grid grid-cols-2 gap-y-1.5 gap-x-2 text-xs">
              {[
                { key: 'sos', label: 'SOS Alerts', dot: 'bg-red-600' },
                { key: 'hospitals', label: 'Hospitals', dot: 'bg-blue-600' },
                { key: 'ngos', label: 'NGOs', dot: 'bg-purple-600' },
                { key: 'volunteers', label: 'Volunteers', dot: 'bg-yellow-500' },
                { key: 'warehouses', label: 'Warehouses', dot: 'bg-green-600' },
                { key: 'vehicles', label: 'Vehicles (Live)', dot: 'bg-navy-900' },
                { key: 'hazards', label: 'Flood Hazards', dot: 'bg-red-900' },
                { key: 'shelters', label: 'Shelters', dot: 'bg-teal-600' },
                { key: 'drones', label: 'Rescue Drones', dot: 'bg-sky-600' },
              ].map((item) => (
                <label key={item.key} className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={layers[item.key as keyof LayerState]}
                    onChange={(e) =>
                      setLayers((prev) => ({ ...prev, [item.key]: e.target.checked }))
                    }
                    className="rounded border-slate-300 text-navy-900 focus:ring-navy-800"
                  />
                  <span className={`w-2.5 h-2.5 rounded-full ${item.dot}`} />
                  <span className="text-slate-700 font-medium">{item.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Find Nearest Help Button */}
          <button
            onClick={handleFindNearestHelp}
            className="w-full py-2.5 px-3 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition"
          >
            <Crosshair className="w-4 h-4 text-sky-300" />
            Find Nearest Help To Me
          </button>

          {nearestHelpCard && (
            <div className="bg-sky-50 border border-sky-200 rounded-xl p-3 text-xs space-y-1">
              <div className="font-bold text-navy-900">Nearest Verified Help</div>
              <div><b>Hospital:</b> {nearestHelpCard.hospital}</div>
              <div><b>NGO:</b> {nearestHelpCard.ngo}</div>
              <div><b>Warehouse:</b> {nearestHelpCard.warehouse}</div>
              <div><b>Volunteer:</b> {nearestHelpCard.volunteer}</div>
              <div><b>Shelter:</b> {nearestHelpCard.shelter}</div>
            </div>
          )}

          {/* Quick SOS Picker for Smart Route */}
          <div className="border-t border-slate-100 pt-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Select SOS for Smart Route
            </div>
            <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
              {filteredSos.slice(0, 6).map((s) => (
                <button
                  key={s.id}
                  onClick={() => {
                    computeRoutesForSos(s.id);
                    mapRef.current?.flyTo([s.lat, s.lng], 13, { duration: 0.7 });
                  }}
                  className={`w-full text-left p-2 rounded-lg border text-xs transition ${
                    selectedSosId === s.id
                      ? 'bg-red-50 border-red-400 text-slate-900'
                      : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`font-bold ${s.priority === 'CRITICAL' ? 'text-red-600' : 'text-orange-600'}`}>
                      {s.id} • {s.priority}
                    </span>
                    <span className="text-[10px] text-slate-500">{s.city}</span>
                  </div>
                  <div className="font-medium truncate mt-0.5">{s.title}</div>
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Right Full Map & Floating Route Intelligence Card */}
        <div className="lg:col-span-9 relative flex flex-col">
          <div ref={mapContainerRef} className="w-full h-[520px] lg:h-full min-h-[540px] z-0" />

          {/* Floating Map Zoom + Current Location Controls */}
          <div className="absolute top-4 right-4 z-[400] flex flex-col gap-2">
            <button
              onClick={() => mapRef.current?.zoomIn()}
              title="Zoom In"
              className="w-9 h-9 rounded-lg bg-white border border-slate-300 shadow flex items-center justify-center text-navy-900 hover:bg-slate-50"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={() => mapRef.current?.zoomOut()}
              title="Zoom Out"
              className="w-9 h-9 rounded-lg bg-white border border-slate-300 shadow flex items-center justify-center text-navy-900 hover:bg-slate-50"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              onClick={handleFindNearestHelp}
              title="Current Location"
              className="w-9 h-9 rounded-lg bg-navy-900 border border-navy-900 shadow flex items-center justify-center text-white hover:bg-navy-800"
            >
              <Compass className="w-4 h-4" />
            </button>
          </div>

          {/* Map Legend */}
          <div className="hidden md:flex absolute top-4 left-4 z-[400] bg-white/95 backdrop-blur border border-slate-200 rounded-xl px-3 py-2 shadow text-[11px] flex-wrap items-center gap-3">
            <span className="flex items-center gap-1 font-semibold"><span className="w-2.5 h-2.5 rounded-full bg-red-600" /> Critical SOS</span>
            <span className="flex items-center gap-1 font-semibold"><span className="w-2.5 h-2.5 rounded-full bg-orange-500" /> Urgent</span>
            <span className="flex items-center gap-1 font-semibold"><span className="w-2.5 h-2.5 rounded-full bg-blue-600" /> Hospital</span>
            <span className="flex items-center gap-1 font-semibold"><span className="w-2.5 h-2.5 rounded-full bg-green-600" /> Warehouse</span>
            <span className="flex items-center gap-1 font-semibold"><span className="w-2.5 h-2.5 rounded-full bg-purple-600" /> NGO</span>
            <span className="flex items-center gap-1 font-semibold"><span className="w-2.5 h-2.5 rounded-full bg-yellow-500" /> Volunteer</span>
            <span className="flex items-center gap-1 font-semibold"><span className="w-2.5 h-2.5 rounded-full bg-red-900" /> Flood Blocked</span>
          </div>

          {/* Smart Route Comparison Overlay */}
          {activeRouteBundle && (
            <div className="bg-white/95 backdrop-blur border-t lg:border border-slate-200 lg:rounded-xl lg:shadow-xl lg:absolute lg:bottom-4 lg:left-4 lg:right-4 z-[400] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-2">
                  <RouteIcon className="w-4 h-4 text-navy-900" />
                  <span className="font-bold text-xs sm:text-sm text-navy-900">
                    Smart Route Agent: {activeRouteBundle.warehouseName} → {activeRouteBundle.sosId}
                  </span>
                  {routeLoading && <span className="text-xs text-blue-600 font-semibold">Calculating OSRM...</span>}
                  <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-slate-100 text-slate-700 border border-slate-200">
                    Engine: {activeRouteBundle.safeVerifiedRoute.source === 'OSRM' ? 'OSRM Live' : 'DEMO Simulated Route'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-navy-800 flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-lg">
                    <Truck className="w-3.5 h-3.5" />
                    {activeRouteBundle.vehicleAssigned}
                  </span>
                  <button
                    onClick={() => setNavigationActive(!navigationActive)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                      navigationActive
                        ? 'bg-emerald-600 text-white'
                        : 'bg-navy-900 hover:bg-navy-800 text-white'
                    }`}
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    {navigationActive ? 'Navigation Active (Live)' : 'Start Navigation'}
                  </button>
                </div>
              </div>

              {navigationActive && (
                <div className="mb-2.5 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between">
                  <span>
                    <strong>Turn-by-Turn Active:</strong> Proceed north on elevated bypass corridor avoiding flooded Nala • Next checkpoint in 2.4 km ({activeRouteBundle.safeVerifiedRoute.etaMinutes} mins remaining)
                  </span>
                  <span className="font-bold text-emerald-700">VERIFIED CORRIDOR</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                {/* 1. Shortest Blocked */}
                <div className="rounded-lg border border-red-200 bg-red-50/70 p-2.5">
                  <div className="flex items-center justify-between font-bold text-red-700">
                    <span>1. Shortest Route</span>
                    <span className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[10px]">FLOOD BLOCKED</span>
                  </div>
                  <div className="mt-1 font-semibold text-slate-800">
                    {activeRouteBundle.shortestBlockedRoute.distanceKm} km • {activeRouteBundle.shortestBlockedRoute.etaMinutes} mins (Impassable)
                  </div>
                  <div className="text-[11px] text-red-700 mt-0.5 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3 shrink-0" />
                    <span className="truncate">{activeRouteBundle.shortestBlockedRoute.hazardWarnings[0] || 'Flood closure'}</span>
                  </div>
                </div>

                {/* 2. Preferred Safe Verified Route */}
                <div className="rounded-lg border-2 border-emerald-500 bg-emerald-50/70 p-2.5">
                  <div className="flex items-center justify-between font-bold text-emerald-800">
                    <span>2. Safe Verified Route</span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px]">PREFERRED</span>
                  </div>
                  <div className="mt-1 font-bold text-slate-900">
                    {activeRouteBundle.safeVerifiedRoute.distanceKm} km • {activeRouteBundle.safeVerifiedRoute.etaMinutes} mins • Avoids Flooded Roads
                  </div>
                  <div className="text-[11px] text-emerald-800 mt-0.5 truncate">
                    {activeRouteBundle.safeVerifiedRoute.roadCondition}
                  </div>
                </div>

                {/* 3. Human Safety Review */}
                <div className="rounded-lg border border-amber-300 bg-amber-50/70 p-2.5">
                  <div className="flex items-center justify-between font-bold text-amber-800">
                    <span>3. Secondary Route</span>
                    <span className="px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px]">UNVERIFIED</span>
                  </div>
                  <div className="mt-1 font-semibold text-slate-800">
                    {activeRouteBundle.humanReviewRoute.distanceKm} km • {activeRouteBundle.humanReviewRoute.etaMinutes} mins
                  </div>
                  <div className="text-[11px] text-amber-800 mt-0.5 flex items-center gap-1">
                    <ShieldAlert className="w-3 h-3 shrink-0" />
                    <span className="truncate">Requires Human Safety Review</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Offline SOS Quick Modal */}
      {showOfflineSosModal && (
        <div className="fixed inset-0 z-[1000] bg-slate-900/60 flex items-center justify-center p-4">
          <form onSubmit={handleQuickOfflineSos} className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-3">
            <h3 className="font-bold text-navy-900 text-base">Store Offline SOS in IndexedDB</h3>
            <p className="text-xs text-slate-600">
              No internet required. Saved locally and relayed as soon as a volunteer device connects.
            </p>
            <input
              type="text"
              value={offlineForm.callerName}
              onChange={(e) => setOfflineForm((p) => ({ ...p, callerName: e.target.value }))}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              placeholder="Caller / Family Name"
              required
            />
            <input
              type="text"
              value={offlineForm.area}
              onChange={(e) => setOfflineForm((p) => ({ ...p, area: e.target.value }))}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              placeholder="Village / Area"
              required
            />
            <div className="flex items-center gap-3">
              <label className="text-xs font-semibold text-slate-700">
                People:
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={offlineForm.peopleCount}
                  onChange={(e) => setOfflineForm((p) => ({ ...p, peopleCount: Number(e.target.value) }))}
                  className="ml-2 w-20 border border-slate-300 rounded-lg px-2 py-1 text-sm"
                />
              </label>
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={offlineForm.medicalEmergency}
                  onChange={(e) => setOfflineForm((p) => ({ ...p, medicalEmergency: e.target.checked }))}
                />
                Medical Emergency
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowOfflineSosModal(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300"
              >
                Cancel
              </button>
              <button type="submit" className="px-4 py-1.5 rounded-lg text-xs font-bold bg-red-600 text-white">
                Save SOS Offline
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
