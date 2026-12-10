import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  INITIAL_AGENT_LOGS,
  INITIAL_ASSESSMENTS,
  INITIAL_DRONE_MISSIONS,
  INITIAL_DRONES,
  INITIAL_HOSPITALS,
  INITIAL_HAZARDS,
  INITIAL_INVENTORY,
  INITIAL_NGOS,
  INITIAL_SHELTERS,
  INITIAL_SOS_REQUESTS,
  INITIAL_VEHICLES,
  INITIAL_VOLUNTEERS,
  INITIAL_WAREHOUSES,
} from '../data/seedData';
import {
  calculatePriority,
  computeSmartRoutes,
  evaluateDroneSuitability,
  generateRescueAiResponse,
  matchSheltersForRequest,
} from '../services/aiEngines';
import {
  clearOfflineSOSQueue,
  getMapCacheMeta,
  getOfflineSOSQueue,
  saveMapCacheSnapshot,
  saveOfflineSOS,
} from '../services/indexedDb';
import type {
  AerialAssessment,
  AgentLogEntry,
  AgentName,
  AssistantMessage,
  DroneMission,
  DroneUnit,
  Hospital,
  InventoryItem,
  NGO,
  NavTab,
  RoadHazard,
  RouteBundle,
  SOSRequest,
  Shelter,
  SupportedLanguage,
  UserRole,
  Vehicle,
  Volunteer,
  Warehouse,
} from '../types/rescue';

export const DEMO_WORKFLOW_STEPS = [
  { step: 1, title: 'Family Submits Offline SOS', detail: 'Isolated village family (5 people: food, water, insulin, shelter) submits SOS without internet.' },
  { step: 2, title: 'Local IndexedDB Storage', detail: 'RESCUE CHAIN stores the SOS payload locally in IndexedDB with pending relay badge.' },
  { step: 3, title: 'Volunteer Device Relays SOS', detail: 'Volunteer Ravi (500m away) bridges via mesh relay and uploads the queued SOS.' },
  { step: 4, title: 'RESCUE AI Identifies Needs', detail: 'Humanitarian Assistant Agent extracts Food, Water, Cold-Chain Insulin, and Accessible Shelter.' },
  { step: 5, title: 'NGO Coordination Identifies Team', detail: 'NGO Coordination Agent routes request to Seva Foundation (24 responders available).' },
  { step: 6, title: 'Inventory Agent Checks Supplies', detail: 'Inventory Agent confirms Ready-to-Eat Packs, Cold-Chain Insulin Pods, and Shelter Tarps.' },
  { step: 7, title: 'Shelter Agent Matches Camp', detail: 'Safe Haven Agent verifies 64 beds + elderly accessibility at Kukatpally Govt High School.' },
  { step: 8, title: 'Smart Mapping Displays Village', detail: 'Smart Mapping Agent pins the isolated village & overlays verified Kukatpally Nala flood closure.' },
  { step: 9, title: 'Route Agent Computes Safe Corridor', detail: 'Route Optimization Agent rejects flooded shortest path and assigns 12km / 35m safe bypass.' },
  { step: 10, title: 'Drone Agent Checks Aerial Delivery', detail: 'Drone Coordination Agent matches 5.2kg lightweight medical/food kit to RESCUE-UAV-01; keeps heavy tarps on ground.' },
  { step: 11, title: 'Supervisor Requests Authorization', detail: 'Safety Supervisor Agent validates weather/landing zone and requires human operator approval.' },
  { step: 12, title: 'Relief Team Accepts & Launches', detail: 'Human operator approves flight; Seva Foundation & Vehicle AP-09 (Driver Ravi) accept mission.' },
  { step: 13, title: 'Live Delivery Tracked on Map', detail: 'Vehicle AP-09 and RESCUE-UAV-01 progress live across the command map.' },
  { step: 14, title: 'Family Receives Confirmation', detail: 'Lightweight medical/food delivered + family safely checked into Safe Haven shelter.' },
];

interface RescueContextValue {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  userRole: UserRole;
  setUserRole: (role: UserRole) => void;
  sosRequests: SOSRequest[];
  hospitals: Hospital[];
  warehouses: Warehouse[];
  ngos: NGO[];
  volunteers: Volunteer[];
  hazards: RoadHazard[];
  vehicles: Vehicle[];
  drones: DroneUnit[];
  droneMissions: DroneMission[];
  assessments: AerialAssessment[];
  shelters: Shelter[];
  inventory: InventoryItem[];
  agentLogs: AgentLogEntry[];
  assistantMessages: AssistantMessage[];
  offlineMode: boolean;
  toggleOfflineMode: () => Promise<void>;
  offlineQueue: SOSRequest[];
  mapCacheMeta: { savedAt: string; itemCount: number } | null;
  selectedSosId: string | null;
  setSelectedSosId: (id: string | null) => void;
  activeRouteBundle: RouteBundle | null;
  routeLoading: boolean;
  navigationActive: boolean;
  setNavigationActive: (active: boolean) => void;
  computeRoutesForSos: (sosId: string) => Promise<void>;
  submitSosRequest: (payload: {
    callerName: string;
    city: SOSRequest['city'];
    area: string;
    lat: number;
    lng: number;
    peopleCount: number;
    childrenCount: number;
    elderlyCount: number;
    immediateDanger: boolean;
    medicalEmergency: boolean;
    hasAccessibilityNeed: boolean;
    suppliesRequested: SOSRequest['suppliesRequested'];
    notes: string;
  }) => Promise<SOSRequest>;
  relayOfflineQueue: () => Promise<number>;
  acceptSosByNgo: (sosId: string, ngoId: string) => void;
  markSosDelivered: (sosId: string) => void;
  toggleHazardStatus: (hazardId: string) => void;
  addRoadHazard: (hazard: Omit<RoadHazard, 'id' | 'updatedAt'>) => void;
  approveDroneMission: (missionId: string, approverName: string) => void;
  advanceDroneMissionDelivery: (missionId: string) => void;
  createDroneMissionFromSos: (sosId: string, cargoWeightKg: number, coldChain: boolean) => void;
  verifyAerialAssessment: (assessmentId: string, verifier: string) => void;
  assignShelterToSos: (sosId: string, shelterId: string) => void;
  sendAssistantPrompt: (text: string, lang: SupportedLanguage) => Promise<void>;
  logAgentEvent: (entry: Omit<AgentLogEntry, 'id' | 'timestamp'>) => void;
  demoStep: number;
  demoAutoPlaying: boolean;
  setDemoAutoPlaying: (val: boolean) => void;
  runDemoStep: (stepNumber: number) => Promise<void>;
  resetDemoScenario: () => void;
}

const RescueContext = createContext<RescueContextValue | undefined>(undefined);

function nowTime(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export const RescueProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeTab, setActiveTab] = useState<NavTab>('Overview');
  const [userRole, setUserRole] = useState<UserRole>('Relief Coordinator');

  const [sosRequests, setSosRequests] = useState<SOSRequest[]>(INITIAL_SOS_REQUESTS);
  const [hospitals] = useState<Hospital[]>(INITIAL_HOSPITALS);
  const [warehouses] = useState<Warehouse[]>(INITIAL_WAREHOUSES);
  const [ngos, setNgos] = useState<NGO[]>(INITIAL_NGOS);
  const [volunteers] = useState<Volunteer[]>(INITIAL_VOLUNTEERS);
  const [hazards, setHazards] = useState<RoadHazard[]>(INITIAL_HAZARDS);
  const [vehicles, setVehicles] = useState<Vehicle[]>(INITIAL_VEHICLES);
  const [drones, setDrones] = useState<DroneUnit[]>(INITIAL_DRONES);
  const [droneMissions, setDroneMissions] = useState<DroneMission[]>(INITIAL_DRONE_MISSIONS);
  const [assessments, setAssessments] = useState<AerialAssessment[]>(INITIAL_ASSESSMENTS);
  const [shelters, setShelters] = useState<Shelter[]>(INITIAL_SHELTERS);
  const [inventory, setInventory] = useState<InventoryItem[]>(INITIAL_INVENTORY);
  const [agentLogs, setAgentLogs] = useState<AgentLogEntry[]>(INITIAL_AGENT_LOGS);

  const [offlineMode, setOfflineMode] = useState<boolean>(false);
  const [offlineQueue, setOfflineQueue] = useState<SOSRequest[]>([]);
  const [mapCacheMeta, setMapCacheMeta] = useState<{ savedAt: string; itemCount: number } | null>(null);

  const [selectedSosId, setSelectedSosId] = useState<string | null>('SOS-101');
  const [activeRouteBundle, setActiveRouteBundle] = useState<RouteBundle | null>(null);
  const [routeLoading, setRouteLoading] = useState<boolean>(false);
  const [navigationActive, setNavigationActive] = useState<boolean>(false);

  const [demoStep, setDemoStep] = useState<number>(0);
  const [demoAutoPlaying, setDemoAutoPlaying] = useState<boolean>(false);

  const [assistantMessages, setAssistantMessages] = useState<AssistantMessage[]>([
    {
      id: 'MSG-WELCOME',
      sender: 'assistant',
      language: 'en',
      timestamp: '13:40',
      text: 'Hello, I am RESCUE AI – Your Emergency Assistance Companion. Tell me in simple words what happened, how many people need help, and what supplies (food, water, shelter, medicine, rescue) you need. If your internet is off, I will save your request safely for relay.',
    },
  ]);

  const logAgentEvent = useCallback((entry: Omit<AgentLogEntry, 'id' | 'timestamp'>) => {
    setAgentLogs((prev) => [
      {
        ...entry,
        id: `LOG-${Date.now()}-${Math.floor(Math.random() * 999)}`,
        timestamp: nowTime(),
      },
      ...prev,
    ]);
  }, []);

  // Load IndexedDB cache & offline queue on boot
  useEffect(() => {
    getOfflineSOSQueue().then((items) => setOfflineQueue(items));
    getMapCacheMeta().then((meta) => setMapCacheMeta(meta));
  }, []);

  // Live 5-second vehicle movement across Hyderabad, Vijayawada, Warangal, Chennai
  useEffect(() => {
    const timer = setInterval(() => {
      setVehicles((prev) =>
        prev.map((veh) => {
          if (veh.status === 'ON_SITE' || veh.waypoints.length < 2) return veh;
          const nextIdx = (veh.waypointIndex + 1) % veh.waypoints.length;
          const target = veh.waypoints[nextIdx];
          // Smooth interpolation step toward next waypoint
          const lat = Number((veh.lat + (target[0] - veh.lat) * 0.45).toFixed(5));
          const lng = Number((veh.lng + (target[1] - veh.lng) * 0.45).toFixed(5));
          const close = Math.abs(target[0] - lat) < 0.002 && Math.abs(target[1] - lng) < 0.002;
          return {
            ...veh,
            lat,
            lng,
            waypointIndex: close ? nextIdx : veh.waypointIndex,
            etaMinutes: veh.etaMinutes > 2 ? veh.etaMinutes - (Math.random() > 0.6 ? 1 : 0) : veh.etaMinutes,
          };
        })
      );
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const toggleOfflineMode = useCallback(async () => {
    const next = !offlineMode;
    setOfflineMode(next);
    if (next) {
      const savedAt = await saveMapCacheSnapshot({
        sosRequests,
        hospitals,
        ngos,
        volunteers,
        warehouses,
        hazards,
        shelters,
      });
      setMapCacheMeta({
        savedAt,
        itemCount:
          sosRequests.length +
          hospitals.length +
          ngos.length +
          volunteers.length +
          warehouses.length +
          hazards.length +
          shelters.length,
      });
      logAgentEvent({
        agent: 'Smart Mapping Agent',
        action: 'Offline Map Snapshot Saved',
        detail: 'Saved SOS, Hospitals, NGOs, Volunteers, Warehouses, Hazards, and Shelters to IndexedDB.',
        severity: 'INFO',
      });
    }
  }, [offlineMode, sosRequests, hospitals, ngos, volunteers, warehouses, hazards, shelters, logAgentEvent]);

  const computeRoutesForSos = useCallback(
    async (sosId: string) => {
      const target = sosRequests.find((s) => s.id === sosId);
      if (!target) return;
      setSelectedSosId(sosId);
      setRouteLoading(true);
      setNavigationActive(false);
      const bundle = await computeSmartRoutes(target, warehouses, hazards, vehicles, offlineMode);
      setActiveRouteBundle(bundle);
      setRouteLoading(false);
      logAgentEvent({
        agent: 'Route Optimization Agent',
        action: `Smart Route Computed for ${target.id}`,
        detail: `Shortest route flagged ${bundle.shortestBlockedRoute.verificationStatus}. Safe route: ${bundle.safeVerifiedRoute.distanceKm} km (${bundle.safeVerifiedRoute.etaMinutes} mins) [${bundle.safeVerifiedRoute.source}].`,
        relatedSosId: target.id,
        severity: 'ACTION',
      });
    },
    [sosRequests, warehouses, hazards, vehicles, offlineMode, logAgentEvent]
  );

  // Compute initial showcase route for SOS-101 on mount
  useEffect(() => {
    computeRoutesForSos('SOS-101');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submitSosRequest = useCallback(
    async (payload: {
      callerName: string;
      city: SOSRequest['city'];
      area: string;
      lat: number;
      lng: number;
      peopleCount: number;
      childrenCount: number;
      elderlyCount: number;
      immediateDanger: boolean;
      medicalEmergency: boolean;
      hasAccessibilityNeed: boolean;
      suppliesRequested: SOSRequest['suppliesRequested'];
      notes: string;
    }) => {
      const prio = calculatePriority({
        immediateDanger: payload.immediateDanger,
        medicalEmergency: payload.medicalEmergency,
        peopleCount: payload.peopleCount,
        childrenCount: payload.childrenCount,
        elderlyCount: payload.elderlyCount,
        suppliesRequested: payload.suppliesRequested,
        hoursWaiting: 0,
        hasVerifiedLocation: true,
      });

      const id = `SOS-${Math.floor(113 + Math.random() * 880)}`;
      const nowIso = new Date().toISOString();
      const newSos: SOSRequest = {
        id,
        title: `Family of ${payload.peopleCount} needs ${payload.suppliesRequested
          .map((s) => s[0].toUpperCase() + s.slice(1))
          .join(' + ')} - ${payload.area}`,
        callerName: payload.callerName,
        city: payload.city,
        area: payload.area,
        lat: payload.lat,
        lng: payload.lng,
        peopleCount: payload.peopleCount,
        childrenCount: payload.childrenCount,
        elderlyCount: payload.elderlyCount,
        immediateDanger: payload.immediateDanger,
        medicalEmergency: payload.medicalEmergency,
        hasAccessibilityNeed: payload.hasAccessibilityNeed,
        suppliesRequested: payload.suppliesRequested,
        priority: prio.priority,
        priorityScore: prio.score,
        priorityExplanation: prio.explanation,
        status: offlineMode ? 'OFFLINE_SAVED' : 'PENDING_REVIEW',
        communicationStatus: offlineMode
          ? 'Saved Offline in IndexedDB (Pending Volunteer Relay)'
          : 'Online Submitted (Awaiting Responder Acceptance)',
        offlineQueued: offlineMode,
        hoursWaiting: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
        notes: payload.notes,
      };

      if (offlineMode) {
        await saveOfflineSOS(newSos);
        setOfflineQueue((prev) => [newSos, ...prev]);
        logAgentEvent({
          agent: 'Humanitarian Assistant Agent',
          action: `Offline SOS Saved (${id})`,
          detail: 'Stored locally in IndexedDB while offline mode is active; queued for volunteer relay.',
          relatedSosId: id,
          severity: 'WARNING',
        });
      } else {
        setSosRequests((prev) => [newSos, ...prev]);
        logAgentEvent({
          agent: 'Humanitarian Assistant Agent',
          action: `New SOS Prioritized (${id})`,
          detail: `Assigned ${prio.priority} (Score ${prio.score}/100) for ${payload.peopleCount} people in ${payload.area}.`,
          relatedSosId: id,
          severity: 'ACTION',
        });
      }
      return newSos;
    },
    [offlineMode, logAgentEvent]
  );

  const relayOfflineQueue = useCallback(async () => {
    const queued = await getOfflineSOSQueue();
    if (queued.length === 0 && offlineQueue.length === 0) return 0;
    const items = queued.length > 0 ? queued : offlineQueue;
    const relayed: SOSRequest[] = items.map((s) => ({
      ...s,
      offlineQueued: false,
      status: 'RELAYED',
      relayedBy: 'Ravi (Volunteer Mesh Relay)',
      communicationStatus: 'Relayed via Volunteer Device -> Central Network',
      updatedAt: new Date().toISOString(),
    }));
    setSosRequests((prev) => {
      const existingIds = new Set(prev.map((p) => p.id));
      const fresh = relayed.filter((r) => !existingIds.has(r.id));
      return [...fresh, ...prev];
    });
    await clearOfflineSOSQueue();
    setOfflineQueue([]);
    logAgentEvent({
      agent: 'NGO Coordination Agent',
      action: `Relayed ${relayed.length} Offline SOS Request(s)`,
      detail: `Volunteer Ravi synced ${relayed.map((r) => r.id).join(', ')} from IndexedDB to live coordination board.`,
      relatedSosId: relayed[0]?.id,
      severity: 'ACTION',
    });
    return relayed.length;
  }, [offlineQueue, logAgentEvent]);

  const acceptSosByNgo = useCallback(
    (sosId: string, ngoId: string) => {
      const ngo = ngos.find((n) => n.id === ngoId);
      const sos = sosRequests.find((s) => s.id === sosId);
      if (!ngo || !sos) return;

      const veh = vehicles.find((v) => v.city === sos.city) || vehicles[0];
      setSosRequests((prev) =>
        prev.map((s) =>
          s.id === sosId
            ? {
                ...s,
                status: 'RESPONDER_ACCEPTED',
                assignedNgoId: ngoId,
                assignedVehicleId: veh.id,
                communicationStatus: `Accepted by ${ngo.name} (${veh.callSign})`,
                updatedAt: new Date().toISOString(),
              }
            : s
        )
      );
      setNgos((prev) =>
        prev.map((n) =>
          n.id === ngoId && !n.assignedSosIds.includes(sosId)
            ? { ...n, assignedSosIds: [...n.assignedSosIds, sosId], availableResponders: Math.max(1, n.availableResponders - 2) }
            : n
        )
      );
      // Deduct sample supplies from shared inventory
      setInventory((prev) =>
        prev.map((item) =>
          item.id === 'INV-1' ? { ...item, quantity: Math.max(0, item.quantity - sos.peopleCount * 2) } : item
        )
      );
      logAgentEvent({
        agent: 'NGO Coordination Agent',
        action: `${ngo.name} Accepted ${sosId}`,
        detail: `Responder confirmed dispatch of ${veh.callSign} (${veh.driverName}) and allocated supplies from shared inventory.`,
        relatedSosId: sosId,
        severity: 'ACTION',
      });
    },
    [ngos, sosRequests, vehicles, logAgentEvent]
  );

  const markSosDelivered = useCallback(
    (sosId: string) => {
      setSosRequests((prev) =>
        prev.map((s) =>
          s.id === sosId
            ? {
                ...s,
                status: 'DELIVERED',
                communicationStatus: 'Assistance Delivered & Confirmed',
                updatedAt: new Date().toISOString(),
              }
            : s
        )
      );
      logAgentEvent({
        agent: 'Resource Distribution Agent',
        action: `Delivery Confirmed (${sosId})`,
        detail: 'Ground/aerial relief delivery confirmed and family notified.',
        relatedSosId: sosId,
        severity: 'INFO',
      });
    },
    [logAgentEvent]
  );

  const toggleHazardStatus = useCallback(
    (hazardId: string) => {
      setHazards((prev) =>
        prev.map((h) => {
          if (h.id !== hazardId) return h;
          const nextSeverity: RoadHazard['severity'] =
            h.severity === 'BLOCKED' ? 'UNVERIFIED' : h.severity === 'UNVERIFIED' ? 'FLOODED' : 'BLOCKED';
          const nextVerified = nextSeverity !== 'UNVERIFIED';
          return {
            ...h,
            severity: nextSeverity,
            verified: nextVerified,
            updatedAt: 'Just now (Coordinator)',
          };
        })
      );
      logAgentEvent({
        agent: 'Smart Mapping Agent',
        action: `Road Closure Updated (${hazardId})`,
        detail: `Relief Coordinator toggled hazard verification/severity status for ${hazardId}.`,
        severity: 'WARNING',
      });
    },
    [logAgentEvent]
  );

  const addRoadHazard = useCallback(
    (hazard: Omit<RoadHazard, 'id' | 'updatedAt'>) => {
      const id = `HZ-${Math.floor(10 + Math.random() * 89)}`;
      setHazards((prev) => [{ ...hazard, id, updatedAt: 'Just now' }, ...prev]);
      logAgentEvent({
        agent: 'Weather & Hazard Agent',
        action: `New Road Closure Logged (${id})`,
        detail: `${hazard.title} [${hazard.severity}] added by ${hazard.reportedBy}.`,
        severity: 'WARNING',
      });
    },
    [logAgentEvent]
  );

  const approveDroneMission = useCallback(
    (missionId: string, approverName: string) => {
      const mission = droneMissions.find((m) => m.id === missionId);
      if (!mission) return;
      setDroneMissions((prev) =>
        prev.map((m) =>
          m.id === missionId
            ? {
                ...m,
                inventoryVerified: true,
                mapLandingVerified: true,
                supervisorValidated: true,
                humanOperatorApproved: true,
                approvedBy: approverName,
                workflowStep: 9,
                status: 'IN_FLIGHT',
                notes: `Approved by human operator ${approverName}. Dispatched to simulated UAV controller.`,
              }
            : m
        )
      );
      setDrones((prev) => prev.map((d) => (d.id === mission.droneId ? { ...d, status: 'IN_FLIGHT' } : d)));
      logAgentEvent({
        agent: 'Safety Supervisor Agent',
        action: `Human Operator Approved ${missionId}`,
        detail: `${approverName} authorized UAV launch for ${mission.droneId} (${mission.cargoWeightKg}kg). AI did not self-authorize flight.`,
        relatedSosId: mission.sosId,
        requiresHumanApproval: true,
        humanApprovedBy: approverName,
        severity: 'APPROVAL',
      });
    },
    [droneMissions, logAgentEvent]
  );

  const advanceDroneMissionDelivery = useCallback(
    (missionId: string) => {
      const mission = droneMissions.find((m) => m.id === missionId);
      if (!mission) return;
      setDroneMissions((prev) =>
        prev.map((m) =>
          m.id === missionId ? { ...m, workflowStep: 10, status: 'DELIVERED' } : m
        )
      );
      setDrones((prev) =>
        prev.map((d) =>
          d.id === mission.droneId
            ? { ...d, status: 'AVAILABLE', completedDeliveries: d.completedDeliveries + 1, batteryPct: Math.max(25, d.batteryPct - 14) }
            : d
        )
      );
      logAgentEvent({
        agent: 'Drone Coordination Agent',
        action: `Aerial Delivery Confirmed (${missionId})`,
        detail: `${mission.droneId} completed handoff at ${mission.landingZoneLabel}.`,
        relatedSosId: mission.sosId,
        severity: 'INFO',
      });
    },
    [droneMissions, logAgentEvent]
  );

  const createDroneMissionFromSos = useCallback(
    (sosId: string, cargoWeightKg: number, coldChain: boolean) => {
      const sos = sosRequests.find((s) => s.id === sosId);
      if (!sos) return;
      const evalRes = evaluateDroneSuitability(sos.suppliesRequested, cargoWeightKg, coldChain, drones);
      const id = `DM-${Math.floor(503 + Math.random() * 490)}`;
      const drone = evalRes.recommendedDrone || drones[0];

      const newMission: DroneMission = {
        id,
        sosId,
        droneId: drone.id,
        missionType: coldChain || sos.medicalEmergency ? 'MEDICAL_DELIVERY' : 'FOOD_DELIVERY',
        cargoDescription:
          evalRes.groundRequiredItems.length > 0
            ? `Lightweight Food/Med Kit (${Math.min(cargoWeightKg, 8.5)}kg) — Heavy shelter/bulk assigned to Ground Vehicle`
            : `Emergency Food, Water & Medical Kit (${cargoWeightKg}kg)`,
        cargoWeightKg: Math.min(cargoWeightKg, drone.maxPayloadKg),
        coldChainRequired: coldChain,
        coldChainTempC: coldChain ? 4.0 : undefined,
        landingZoneLabel: `${sos.area} Safe Rooftop / Open Pad (Verify Before Flight)`,
        weatherClear: true,
        inventoryVerified: true,
        mapLandingVerified: true,
        supervisorValidated: true,
        humanOperatorApproved: false,
        workflowStep: 8,
        status: evalRes.droneSuitable ? 'AWAITING_HUMAN_APPROVAL' : 'REJECTED_UNSUITABLE',
        notes: evalRes.reason,
        createdAt: new Date().toISOString(),
      };

      setDroneMissions((prev) => [newMission, ...prev]);
      logAgentEvent({
        agent: 'Drone Coordination Agent',
        action: `Mission ${id} Queued for Human Approval`,
        detail: evalRes.reason,
        relatedSosId: sosId,
        requiresHumanApproval: true,
        severity: 'APPROVAL',
      });
    },
    [sosRequests, drones, logAgentEvent]
  );

  const verifyAerialAssessment = useCallback(
    (assessmentId: string, verifier: string) => {
      setAssessments((prev) =>
        prev.map((a) =>
          a.id === assessmentId
            ? { ...a, verificationStatus: 'RESPONDER_VERIFIED', verifiedBy: verifier }
            : a
        )
      );
      logAgentEvent({
        agent: 'Safety Supervisor Agent',
        action: `Aerial Observation Verified (${assessmentId})`,
        detail: `AI assessment reviewed and verified by ${verifier}.`,
        severity: 'APPROVAL',
        humanApprovedBy: verifier,
      });
    },
    [logAgentEvent]
  );

  const assignShelterToSos = useCallback(
    (sosId: string, shelterId: string) => {
      const sos = sosRequests.find((s) => s.id === sosId);
      const shelter = shelters.find((sh) => sh.id === shelterId);
      if (!sos || !shelter || shelter.availableBeds < sos.peopleCount) return;

      setShelters((prev) =>
        prev.map((sh) =>
          sh.id === shelterId
            ? { ...sh, availableBeds: Math.max(0, sh.availableBeds - sos.peopleCount), lastVerifiedUpdate: 'Just now' }
            : sh
        )
      );
      setSosRequests((prev) =>
        prev.map((s) => (s.id === sosId ? { ...s, assignedShelterId: shelterId, updatedAt: new Date().toISOString() } : s))
      );
      logAgentEvent({
        agent: 'Shelter Matching Agent',
        action: `Reserved ${sos.peopleCount} Beds at ${shelter.name}`,
        detail: `Verified capacity check passed (${shelter.availableBeds} -> ${shelter.availableBeds - sos.peopleCount} beds free). Notified ${shelter.ngoOperator}.`,
        relatedSosId: sosId,
        severity: 'ACTION',
      });
    },
    [sosRequests, shelters, logAgentEvent]
  );

  const sendAssistantPrompt = useCallback(
    async (text: string, lang: SupportedLanguage) => {
      const userMsg: AssistantMessage = {
        id: `MSG-U-${Date.now()}`,
        sender: 'user',
        text,
        language: lang,
        timestamp: nowTime(),
      };
      const { assistantMessage, newSosCandidate } = generateRescueAiResponse(
        text,
        lang,
        offlineMode,
        ngos,
        hospitals,
        shelters
      );
      setAssistantMessages((prev) => [...prev, userMsg, assistantMessage]);

      if (offlineMode) {
        await saveOfflineSOS(newSosCandidate);
        setOfflineQueue((prev) => [newSosCandidate, ...prev]);
      } else {
        setSosRequests((prev) => [newSosCandidate, ...prev]);
      }
      logAgentEvent({
        agent: 'Humanitarian Assistant Agent',
        action: `RESCUE AI Logged ${newSosCandidate.id}`,
        detail: `Extracted ${newSosCandidate.peopleCount} people, supplies [${newSosCandidate.suppliesRequested.join(', ')}], priority ${newSosCandidate.priority}.`,
        relatedSosId: newSosCandidate.id,
        severity: 'ACTION',
      });
    },
    [offlineMode, ngos, hospitals, shelters, logAgentEvent]
  );

  // 14-Step Hackathon Flood Emergency Demo Orchestrator
  const runDemoStep = useCallback(
    async (stepNumber: number) => {
      setDemoStep(stepNumber);
      const stepInfo = DEMO_WORKFLOW_STEPS[stepNumber - 1];
      if (!stepInfo) return;

      const agentMap: Record<number, AgentName> = {
        1: 'Humanitarian Assistant Agent',
        2: 'Smart Mapping Agent',
        3: 'NGO Coordination Agent',
        4: 'Humanitarian Assistant Agent',
        5: 'NGO Coordination Agent',
        6: 'Resource Distribution Agent',
        7: 'Shelter Matching Agent',
        8: 'Smart Mapping Agent',
        9: 'Route Optimization Agent',
        10: 'Drone Coordination Agent',
        11: 'Safety Supervisor Agent',
        12: 'Safety Supervisor Agent',
        13: 'Route Optimization Agent',
        14: 'Resource Distribution Agent',
      };

      logAgentEvent({
        agent: agentMap[stepNumber] || 'Humanitarian Assistant Agent',
        action: `Demo Step ${stepNumber}/14: ${stepInfo.title}`,
        detail: stepInfo.detail,
        relatedSosId: 'SOS-101',
        requiresHumanApproval: stepNumber === 11 || stepNumber === 12,
        severity: stepNumber === 11 || stepNumber === 12 ? 'APPROVAL' : 'ACTION',
      });

      if (stepNumber === 1) {
        setOfflineMode(true);
      } else if (stepNumber === 3) {
        setOfflineMode(false);
      } else if (stepNumber === 7) {
        matchSheltersForRequest(sosRequests[0], shelters);
      } else if (stepNumber === 8 || stepNumber === 9) {
        await computeRoutesForSos('SOS-101');
      } else if (stepNumber === 12) {
        const pending = droneMissions.find((m) => m.status === 'AWAITING_HUMAN_APPROVAL');
        if (pending) approveDroneMission(pending.id, 'Supervisor Anil (Demo Operator)');
      } else if (stepNumber === 13) {
        setNavigationActive(true);
      } else if (stepNumber === 14) {
        const inflight = droneMissions.find((m) => m.status === 'IN_FLIGHT');
        if (inflight) advanceDroneMissionDelivery(inflight.id);
      }
    },
    [logAgentEvent, sosRequests, shelters, computeRoutesForSos, droneMissions, approveDroneMission, advanceDroneMissionDelivery]
  );

  const resetDemoScenario = useCallback(() => {
    setDemoAutoPlaying(false);
    setDemoStep(0);
    setOfflineMode(false);
  }, []);

  useEffect(() => {
    if (!demoAutoPlaying) return;
    if (demoStep >= 14) {
      setDemoAutoPlaying(false);
      return;
    }
    const timer = setTimeout(() => {
      runDemoStep(demoStep + 1);
    }, 1800);
    return () => clearTimeout(timer);
  }, [demoAutoPlaying, demoStep, runDemoStep]);

  return (
    <RescueContext.Provider
      value={{
        activeTab,
        setActiveTab,
        userRole,
        setUserRole,
        sosRequests,
        hospitals,
        warehouses,
        ngos,
        volunteers,
        hazards,
        vehicles,
        drones,
        droneMissions,
        assessments,
        shelters,
        inventory,
        agentLogs,
        assistantMessages,
        offlineMode,
        toggleOfflineMode,
        offlineQueue,
        mapCacheMeta,
        selectedSosId,
        setSelectedSosId,
        activeRouteBundle,
        routeLoading,
        navigationActive,
        setNavigationActive,
        computeRoutesForSos,
        submitSosRequest,
        relayOfflineQueue,
        acceptSosByNgo,
        markSosDelivered,
        toggleHazardStatus,
        addRoadHazard,
        approveDroneMission,
        advanceDroneMissionDelivery,
        createDroneMissionFromSos,
        verifyAerialAssessment,
        assignShelterToSos,
        sendAssistantPrompt,
        logAgentEvent,
        demoStep,
        demoAutoPlaying,
        setDemoAutoPlaying,
        runDemoStep,
        resetDemoScenario,
      }}
    >
      {children}
    </RescueContext.Provider>
  );
};

export function useRescue(): RescueContextValue {
  const ctx = useContext(RescueContext);
  if (!ctx) throw new Error('useRescue must be used inside RescueProvider');
  return ctx;
}
