export type NavTab =
  | 'Overview'
  | 'Emergency SOS'
  | 'AI Assistant'
  | 'Live Disaster Map'
  | 'Smart Routes'
  | 'Drone Rescue'
  | 'Food Distribution'
  | 'Medical Assistance'
  | 'Safe Haven Shelters'
  | 'NGO Network'
  | 'Vehicle Tracking'
  | 'Inventory Management'
  | 'AI Agent Activity'
  | 'Reports and Analytics';

export type UserRole =
  | 'Relief Coordinator'
  | 'Drone Safety Supervisor'
  | 'NGO Responder'
  | 'Medical Officer'
  | 'Volunteer Relay'
  | 'Affected Citizen';

export type CityName = 'Hyderabad' | 'Vijayawada' | 'Warangal' | 'Chennai';

export type SupplyType = 'food' | 'water' | 'shelter' | 'medicine' | 'rescue';

export type SOSPriority = 'CRITICAL' | 'URGENT' | 'HIGH' | 'STANDARD';

export type SOSStatus =
  | 'OFFLINE_SAVED'
  | 'RELAYED'
  | 'PENDING_REVIEW'
  | 'RESPONDER_ACCEPTED'
  | 'DISPATCHED'
  | 'DELIVERED';

export interface SOSRequest {
  id: string;
  title: string;
  callerName: string;
  city: CityName;
  area: string;
  lat: number;
  lng: number;
  peopleCount: number;
  childrenCount: number;
  elderlyCount: number;
  immediateDanger: boolean;
  medicalEmergency: boolean;
  hasAccessibilityNeed: boolean;
  suppliesRequested: SupplyType[];
  priority: SOSPriority;
  priorityScore: number;
  priorityExplanation: string[];
  status: SOSStatus;
  communicationStatus: string;
  offlineQueued: boolean;
  relayedBy?: string;
  assignedNgoId?: string;
  assignedVehicleId?: string;
  assignedDroneId?: string;
  assignedShelterId?: string;
  hoursWaiting: number;
  createdAt: string;
  updatedAt: string;
  notes: string;
}

export interface Hospital {
  id: string;
  name: string;
  city: CityName;
  lat: number;
  lng: number;
  availableBeds: number;
  icuBeds: number;
  emergencyReady: boolean;
  coldChainStorage: boolean;
  contact: string;
}

export interface Warehouse {
  id: string;
  name: string;
  city: CityName;
  lat: number;
  lng: number;
  foodPackets: number;
  waterLiters: number;
  medicalKits: number;
  shelterKits: number;
}

export interface NGO {
  id: string;
  name: string;
  city: CityName;
  lat: number;
  lng: number;
  specialty: string;
  activeTeams: number;
  availableResponders: number;
  contact: string;
  assignedSosIds: string[];
}

export interface Volunteer {
  id: string;
  name: string;
  city: CityName;
  lat: number;
  lng: number;
  distanceLabel: string;
  status: 'AVAILABLE' | 'RELAYING' | 'ON_MISSION';
  hasMeshRelay: boolean;
  phone: string;
}

export interface RoadHazard {
  id: string;
  title: string;
  city: CityName;
  lat: number;
  lng: number;
  radiusMeters: number;
  severity: 'BLOCKED' | 'FLOODED' | 'UNVERIFIED';
  verified: boolean;
  reportedBy: string;
  updatedAt: string;
  description: string;
}

export interface Vehicle {
  id: string;
  callSign: string;
  driverName: string;
  vehicleType: '4x4 Rescue Truck' | 'Medical Ambulance' | 'Heavy Supply Lorry' | 'Amphibious Boat Carrier';
  city: CityName;
  lat: number;
  lng: number;
  waypoints: [number, number][];
  waypointIndex: number;
  suppliesCarrying: string;
  destination: string;
  etaMinutes: number;
  status: 'EN_ROUTE' | 'LOADING' | 'ON_SITE';
  assignedSosId?: string;
}

export interface DroneUnit {
  id: string;
  name: string;
  model: string;
  city: CityName;
  lat: number;
  lng: number;
  batteryPct: number;
  maxPayloadKg: number;
  coldChainCapable: boolean;
  commsStatus: 'CONNECTED' | 'MESH_LINK' | 'STANDBY';
  status: 'AVAILABLE' | 'PREFLIGHT_REVIEW' | 'IN_FLIGHT' | 'CHARGING';
  completedDeliveries: number;
  capability: 'FOOD_MEDICAL_DELIVERY' | 'HEAVY_LIGHTWEIGHT_DROP' | 'AERIAL_ASSESSMENT';
}

export interface DroneMission {
  id: string;
  sosId: string;
  droneId: string;
  missionType: 'FOOD_DELIVERY' | 'MEDICAL_DELIVERY' | 'DISASTER_ASSESSMENT';
  cargoDescription: string;
  cargoWeightKg: number;
  coldChainRequired: boolean;
  coldChainTempC?: number;
  landingZoneLabel: string;
  weatherClear: boolean;
  inventoryVerified: boolean;
  mapLandingVerified: boolean;
  supervisorValidated: boolean;
  humanOperatorApproved: boolean;
  approvedBy?: string;
  workflowStep: number; // 1..10
  status: 'AWAITING_HUMAN_APPROVAL' | 'APPROVED_DISPATCHED' | 'IN_FLIGHT' | 'DELIVERED' | 'REJECTED_UNSUITABLE';
  notes: string;
  createdAt: string;
}

export interface AerialAssessment {
  id: string;
  droneId: string;
  area: string;
  city: CityName;
  lat: number;
  lng: number;
  aiSummary: string;
  isolatedCountEstimate: number;
  suggestedHandoffZone: string;
  verificationStatus: 'UNVERIFIED_AI_OBSERVATION' | 'RESPONDER_VERIFIED';
  verifiedBy?: string;
  capturedAt: string;
}

export interface Shelter {
  id: string;
  name: string;
  category:
    | 'Government Relief Camp'
    | 'NGO Shelter'
    | 'Community Hall'
    | 'Designated School'
    | 'Verified Temporary Accommodation'
    | 'Medical Assistance Camp';
  city: CityName;
  lat: number;
  lng: number;
  totalCapacity: number;
  availableBeds: number;
  foodAvailable: boolean;
  drinkingWater: boolean;
  medicalAssistance: boolean;
  elderlyDisabledAccessible: boolean;
  contact: string;
  ngoOperator: string;
  lastVerifiedUpdate: string;
  verified: boolean;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: 'Food' | 'Water' | 'Medical' | 'Shelter' | 'Hygiene';
  quantity: number;
  unit: string;
  unitWeightKg: number;
  droneEligible: boolean;
  coldChainRequired: boolean;
  transportMode: 'DRONE_OR_GROUND' | 'GROUND_ONLY';
  warehouseId: string;
}

export interface RouteOption {
  category: 'PREFERRED_VERIFIED' | 'ALTERNATIVE' | 'HUMAN_REVIEW_REQUIRED';
  label: string;
  verificationStatus: 'VERIFIED' | 'BLOCKED' | 'UNVERIFIED';
  source: 'OSRM' | 'DEMO';
  distanceKm: number;
  etaMinutes: number;
  roadCondition: string;
  hazardWarnings: string[];
  coordinates: [number, number][];
}

export interface RouteBundle {
  sosId: string;
  sosTitle: string;
  warehouseId: string;
  warehouseName: string;
  vehicleAssigned: string;
  shortestBlockedRoute: RouteOption;
  safeVerifiedRoute: RouteOption;
  humanReviewRoute: RouteOption;
  computedAt: string;
}

export type AgentName =
  | 'Humanitarian Assistant Agent'
  | 'Smart Mapping Agent'
  | 'Route Optimization Agent'
  | 'Drone Coordination Agent'
  | 'Shelter Matching Agent'
  | 'Medical Coordination Agent'
  | 'Resource Distribution Agent'
  | 'Safety Supervisor Agent'
  | 'NGO Coordination Agent'
  | 'Weather & Hazard Agent';

export interface AgentLogEntry {
  id: string;
  agent: AgentName;
  action: string;
  detail: string;
  relatedSosId?: string;
  requiresHumanApproval?: boolean;
  humanApprovedBy?: string;
  severity: 'INFO' | 'ACTION' | 'WARNING' | 'APPROVAL';
  timestamp: string;
}

export type SupportedLanguage = 'en' | 'te' | 'hi' | 'ms';

export interface AssistantMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  language: SupportedLanguage;
  timestamp: string;
  extractedRecord?: {
    requestId: string;
    priority: SOSPriority;
    peopleCount: number;
    supplies: SupplyType[];
    locationStatus: string;
    communicationStatus: string;
    trackingStatus: string;
    recommendedNgo: string;
    recommendedHospital: string;
    recommendedShelter: string;
    safetyGuidance: string[];
  };
}
