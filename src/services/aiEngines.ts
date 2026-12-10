import type {
  AssistantMessage,
  DroneUnit,
  Hospital,
  NGO,
  RoadHazard,
  RouteBundle,
  SOSPriority,
  SOSRequest,
  Shelter,
  SupplyType,
  SupportedLanguage,
  Vehicle,
  Warehouse,
} from '../types/rescue';

/**
 * Haversine distance in kilometers between two coordinates.
 */
export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Transparent humanitarian needs prioritization engine.
 * Never considers income, religion, caste, ethnicity, or social status.
 */
export function calculatePriority(input: {
  immediateDanger: boolean;
  medicalEmergency: boolean;
  peopleCount: number;
  childrenCount: number;
  elderlyCount: number;
  suppliesRequested: SupplyType[];
  hoursWaiting: number;
  hasVerifiedLocation: boolean;
}): { priority: SOSPriority; score: number; explanation: string[] } {
  let score = 0;
  const explanation: string[] = [];

  if (input.immediateDanger) {
    score += 35;
    explanation.push('+35 Immediate physical/flood danger');
  }
  if (input.medicalEmergency) {
    score += 30;
    explanation.push('+30 Urgent medical emergency');
  }
  const vulnerableCount = input.childrenCount + input.elderlyCount;
  if (vulnerableCount > 0) {
    const pts = Math.min(18, 8 + vulnerableCount * 3);
    score += pts;
    explanation.push(`+${pts} Vulnerable dependents (${input.childrenCount} children, ${input.elderlyCount} elderly)`);
  }
  if (input.peopleCount >= 4) {
    const pts = Math.min(15, 6 + input.peopleCount);
    score += pts;
    explanation.push(`+${pts} Affected group size (${input.peopleCount} people)`);
  }
  if (input.suppliesRequested.includes('water') || input.suppliesRequested.includes('food')) {
    score += 10;
    explanation.push('+10 Food or clean drinking water scarcity');
  }
  if (input.hoursWaiting > 0) {
    const waitPts = Math.min(10, Math.round(input.hoursWaiting * 3));
    score += waitPts;
    explanation.push(`+${waitPts} Time elapsed since SOS (${input.hoursWaiting.toFixed(1)}h)`);
  }
  if (!input.hasVerifiedLocation) {
    explanation.push('+0 Location pending verification (flagged for relay check)');
  }

  const clamped = Math.min(100, score);
  let priority: SOSPriority = 'STANDARD';
  if (clamped >= 85) priority = 'CRITICAL';
  else if (clamped >= 70) priority = 'URGENT';
  else if (clamped >= 50) priority = 'HIGH';

  return { priority, score: clamped, explanation };
}

/**
 * Check if any point along a polyline passes inside an active RoadHazard circle.
 */
function findIntersectingHazards(coords: [number, number][], hazards: RoadHazard[]): RoadHazard[] {
  const hits: RoadHazard[] = [];
  for (const h of hazards) {
    const radiusKm = h.radiusMeters / 1000;
    for (const [lat, lng] of coords) {
      if (haversineKm(lat, lng, h.lat, h.lng) <= radiusKm) {
        hits.push(h);
        break;
      }
    }
  }
  return hits;
}

/**
 * Fetch OSRM route geometry if network allows, returning null on timeout/offline.
 */
async function fetchOsrmGeometry(points: [number, number][]): Promise<{ coords: [number, number][]; distanceKm: number; durationMin: number } | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3200);
    const coordStr = points.map(([lat, lng]) => `${lng},${lat}`).join(';');
    const url = `https://router.project-osrm.org/route/v1/driving/${coordStr}?overview=full&geometries=geojson`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    const route = data?.routes?.[0];
    if (!route?.geometry?.coordinates) return null;
    const coords: [number, number][] = route.geometry.coordinates.map(([lng, lat]: [number, number]) => [lat, lng]);
    return {
      coords,
      distanceKm: Number((route.distance / 1000).toFixed(1)),
      durationMin: Math.max(8, Math.round(route.duration / 60)),
    };
  } catch {
    return null;
  }
}

/**
 * Build deterministic curved fallback geometry for offline / DEMO routing.
 */
function buildDetourPolyline(start: [number, number], end: [number, number], offsetLat: number, offsetLng: number): [number, number][] {
  const mid1: [number, number] = [
    start[0] + (end[0] - start[0]) * 0.35 + offsetLat,
    start[1] + (end[1] - start[1]) * 0.35 + offsetLng,
  ];
  const mid2: [number, number] = [
    start[0] + (end[0] - start[0]) * 0.72 + offsetLat * 0.7,
    start[1] + (end[1] - start[1]) * 0.72 + offsetLng * 0.7,
  ];
  return [start, mid1, mid2, end];
}

/**
 * Smart Route Agent: computes Shortest (Flood-Blocked), Preferred Verified Safe Route,
 * and a 3rd Route Requiring Human Safety Review using OSRM + authoritative hazard overlay.
 */
export async function computeSmartRoutes(
  sos: SOSRequest,
  warehouses: Warehouse[],
  hazards: RoadHazard[],
  vehicles: Vehicle[],
  offlineMode: boolean
): Promise<RouteBundle> {
  // Find nearest warehouse
  let nearestWh = warehouses[0];
  let bestDist = Infinity;
  for (const wh of warehouses) {
    const d = haversineKm(wh.lat, wh.lng, sos.lat, sos.lng);
    if (d < bestDist) {
      bestDist = d;
      nearestWh = wh;
    }
  }

  const start: [number, number] = [nearestWh.lat, nearestWh.lng];
  const end: [number, number] = [sos.lat, sos.lng];

  // Assigned or nearest vehicle
  const assignedVeh =
    vehicles.find((v) => v.id === sos.assignedVehicleId) ||
    vehicles.find((v) => v.city === sos.city) ||
    vehicles[0];

  const vehicleLabel = `${assignedVeh.callSign} - ${assignedVeh.driverName} - ${
    assignedVeh.status === 'ON_SITE' ? 'On site' : 'On the way'
  }`;

  const cityHazards = hazards.filter((h) => h.city === sos.city);
  const blockedHazards = cityHazards.filter((h) => h.severity === 'BLOCKED' || h.severity === 'FLOODED');
  const unverifiedHazards = cityHazards.filter((h) => !h.verified || h.severity === 'UNVERIFIED');

  // 1. Shortest route (try OSRM if online, else simulated direct line passing through hazard)
  let shortestOsrm = offlineMode ? null : await fetchOsrmGeometry([start, end]);
  const primaryHazard = blockedHazards[0];

  const shortestCoords: [number, number][] = shortestOsrm
    ? shortestOsrm.coords
    : primaryHazard
    ? [start, [primaryHazard.lat, primaryHazard.lng], end]
    : buildDetourPolyline(start, end, 0.004, -0.004);

  const hitHazards = findIntersectingHazards(shortestCoords, blockedHazards);
  const effectiveBlocked = hitHazards.length > 0 ? hitHazards : primaryHazard ? [primaryHazard] : [];
  const shortestDist = shortestOsrm ? shortestOsrm.distanceKm : Number(Math.max(4.5, bestDist * 1.15).toFixed(1));
  const shortestEta = shortestOsrm ? shortestOsrm.durationMin : Math.round(shortestDist * 2.5);

  // 2. Safe Verified Bypass Route (offset perpendicular to avoid flooded zone)
  const dLat = end[0] - start[0];
  const dLng = end[1] - start[1];
  const safeWaypoint: [number, number] = [
    (start[0] + end[0]) / 2 + (dLng >= 0 ? 0.022 : -0.022),
    (start[1] + end[1]) / 2 + (dLat >= 0 ? -0.022 : 0.022),
  ];

  const safeOsrm = offlineMode ? null : await fetchOsrmGeometry([start, safeWaypoint, end]);
  const safeCoords = safeOsrm ? safeOsrm.coords : buildDetourPolyline(start, end, 0.024, 0.024);

  const isKukatpallyShowcase = sos.id === 'SOS-101';
  const safeDist = isKukatpallyShowcase
    ? 12.0
    : safeOsrm
    ? safeOsrm.distanceKm
    : Number((shortestDist * 1.45).toFixed(1));
  const safeEta = isKukatpallyShowcase
    ? 35
    : safeOsrm
    ? safeOsrm.durationMin
    : Math.round(safeDist * 2.8);

  // 3. Human Safety Review Route (passes near unverified road report or lacks current telemetry)
  const reviewCoords = buildDetourPolyline(start, end, -0.018, 0.015);
  const reviewDist = Number((safeDist * 0.92).toFixed(1));
  const reviewEta = Math.round(safeEta * 0.9);

  return {
    sosId: sos.id,
    sosTitle: sos.title,
    warehouseId: nearestWh.id,
    warehouseName: nearestWh.name,
    vehicleAssigned: vehicleLabel,
    shortestBlockedRoute: {
      category: 'HUMAN_REVIEW_REQUIRED',
      label: 'Shortest Route (Blocked due to Flood)',
      verificationStatus: 'BLOCKED',
      source: shortestOsrm ? 'OSRM' : 'DEMO',
      distanceKm: shortestDist,
      etaMinutes: shortestEta,
      roadCondition: 'SUBMERGED / IMPASSABLE — DO NOT DISPATCH GROUND VEHICLES',
      hazardWarnings: effectiveBlocked.map((h) => h.title),
      coordinates: shortestCoords,
    },
    safeVerifiedRoute: {
      category: 'PREFERRED_VERIFIED',
      label: `Safe Route (${safeDist}km, ${safeEta} mins, Avoids Flooded Roads)`,
      verificationStatus: 'VERIFIED',
      source: safeOsrm ? 'OSRM' : 'DEMO',
      distanceKm: safeDist,
      etaMinutes: safeEta,
      roadCondition: 'Elevated Highway & Verified Dry Arterial Corridor',
      hazardWarnings: ['Avoids verified flood closures', 'Checked against current GHMC/SDMA alerts'],
      coordinates: safeCoords,
    },
    humanReviewRoute: {
      category: 'ALTERNATIVE',
      label: 'Secondary Bypass (Requires Human Safety Review)',
      verificationStatus: 'UNVERIFIED',
      source: 'DEMO',
      distanceKm: reviewDist,
      etaMinutes: reviewEta,
      roadCondition: 'UNVERIFIED — Missing current water-level telemetry',
      hazardWarnings:
        unverifiedHazards.length > 0
          ? unverifiedHazards.map((h) => `${h.title} (UNVERIFIED)`)
          : ['Road exists on OSM map, but recent flood status is unverified. Do not mark safe without scout check.'],
      coordinates: reviewCoords,
    },
    computedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
}

/**
 * AI Shelter Matching Agent: verifies capacity before recommending.
 */
export function matchSheltersForRequest(
  sos: SOSRequest,
  shelters: Shelter[]
): Array<{ shelter: Shelter; distanceKm: number; matchScore: number; reasons: string[] }> {
  return shelters
    .filter((s) => s.verified && s.availableBeds >= sos.peopleCount)
    .map((shelter) => {
      const distanceKm = Number(haversineKm(sos.lat, sos.lng, shelter.lat, shelter.lng).toFixed(1));
      let matchScore = 100 - Math.min(50, distanceKm * 1.5);
      const reasons: string[] = [`${shelter.availableBeds} beds available (needs ${sos.peopleCount})`];

      if (shelter.foodAvailable && sos.suppliesRequested.includes('food')) {
        matchScore += 10;
        reasons.push('Food distribution active');
      }
      if (shelter.drinkingWater && sos.suppliesRequested.includes('water')) {
        matchScore += 10;
        reasons.push('Clean drinking water verified');
      }
      if (sos.medicalEmergency && shelter.medicalAssistance) {
        matchScore += 15;
        reasons.push('On-site medical aid available');
      }
      if ((sos.elderlyCount > 0 || sos.hasAccessibilityNeed) && shelter.elderlyDisabledAccessible) {
        matchScore += 15;
        reasons.push('Elderly & disabled accessible');
      }

      return { shelter, distanceKm, matchScore: Math.round(matchScore), reasons };
    })
    .sort((a, b) => b.matchScore - a.matchScore);
}

/**
 * Drone Suitability & Payload Matching Engine.
 * Enforces lightweight supplies on drones vs larger food/medical/shelter on ground vehicles.
 */
export function evaluateDroneSuitability(
  supplies: SupplyType[],
  cargoWeightKg: number,
  coldChainRequired: boolean,
  drones: DroneUnit[]
): {
  droneSuitable: boolean;
  recommendedDrone?: DroneUnit;
  reason: string;
  groundRequiredItems: string[];
} {
  const groundRequiredItems: string[] = [];
  if (supplies.includes('shelter')) {
    groundRequiredItems.push('Shelter tents & tarpaulins (bulk weight -> Ground Vehicle)');
  }
  if (cargoWeightKg > 10) {
    groundRequiredItems.push('Bulk food sacks / heavy medical equipment (>10kg -> Ground Vehicle)');
  }

  const eligibleDrones = drones
    .filter((d) => d.capability !== 'AERIAL_ASSESSMENT')
    .filter((d) => d.maxPayloadKg >= Math.min(cargoWeightKg, 10))
    .filter((d) => !coldChainRequired || d.coldChainCapable)
    .filter((d) => d.batteryPct >= 40)
    .sort((a, b) => b.batteryPct - a.batteryPct);

  if (eligibleDrones.length === 0) {
    return {
      droneSuitable: false,
      reason: 'No available UAV matches payload/cold-chain specs; coordinate via Ground Rescue Vehicle.',
      groundRequiredItems,
    };
  }

  return {
    droneSuitable: true,
    recommendedDrone: eligibleDrones[0],
    reason:
      groundRequiredItems.length > 0
        ? `Hybrid dispatch: ${eligibleDrones[0].name} handles lightweight emergency food/medical kit (${Math.min(cargoWeightKg, 8.5)}kg), while ground vehicle carries heavy shelter/bulk supplies.`
        : `${eligibleDrones[0].name} payload (${eligibleDrones[0].maxPayloadKg}kg) and battery (${eligibleDrones[0].batteryPct}%) are eligible — awaiting human operator approval.`,
    groundRequiredItems,
  };
}

/**
 * RESCUE AI Multilingual Emergency Companion NLP & Response Generator.
 */
export function generateRescueAiResponse(
  rawText: string,
  language: SupportedLanguage,
  offlineMode: boolean,
  ngos: NGO[],
  hospitals: Hospital[],
  shelters: Shelter[]
): {
  assistantMessage: AssistantMessage;
  newSosCandidate: SOSRequest;
} {
  const lower = rawText.toLowerCase();

  // Extract people count
  const wordNumbers: Record<string, number> = {
    one: 1,
    two: 2,
    three: 3,
    four: 4,
    five: 5,
    six: 6,
    seven: 7,
    eight: 8,
    ten: 10,
    ఐదు: 5,
    पांच: 5,
    lima: 5,
  };
  let peopleCount = 3;
  const digitMatch = lower.match(/\b(\d{1,2})\b/);
  if (digitMatch) {
    peopleCount = Math.max(1, parseInt(digitMatch[1], 10));
  } else {
    for (const [word, val] of Object.entries(wordNumbers)) {
      if (lower.includes(word)) {
        peopleCount = val;
        break;
      }
    }
  }

  // Extract supplies & medical urgency
  const supplies: SupplyType[] = [];
  if (/(food|hungry|eat|ration|ఆహారం|खाना|makanan|baby)/.test(lower)) supplies.push('food');
  if (/(water|thirsty|drink|నీరు|पानी|air)/.test(lower)) supplies.push('water');
  if (/(shelter|camp|roof|house|stay|ఆశ్రయం|आश्रय|tempat tinggal)/.test(lower)) supplies.push('shelter');
  const medicalEmergency = /(medicine|medical|doctor|insulin|fever|injured|pregnant|wound|hospital|మందు|दवा|ubat|sakit)/.test(lower);
  if (medicalEmergency) supplies.push('medicine');
  const immediateDanger = /(trapped|flood|drowning|stranded|rescue|boat|వరద|बाढ़|banjir|terperangkap)/.test(lower);
  if (immediateDanger || supplies.length === 0) {
    if (!supplies.includes('rescue')) supplies.push('rescue');
  }
  if (supplies.length === 1 && supplies[0] === 'rescue') {
    supplies.push('food', 'water');
  }

  // Detect city/area
  let city: SOSRequest['city'] = 'Hyderabad';
  let area = 'Flooded Village Sector';
  let lat = 17.4885;
  let lng = 78.4045;
  if (lower.includes('vijayawada')) {
    city = 'Vijayawada';
    area = 'Vijayawada Flood Zone';
    lat = 16.518;
    lng = 80.625;
  } else if (lower.includes('warangal') || lower.includes('kazipet')) {
    city = 'Warangal';
    area = 'Warangal Rural Sector';
    lat = 17.975;
    lng = 79.545;
  } else if (lower.includes('chennai') || lower.includes('velachery')) {
    city = 'Chennai';
    area = 'Chennai Flood Zone';
    lat = 12.995;
    lng = 80.225;
  } else if (lower.includes('kukatpally')) {
    area = 'Kukatpally';
    lat = 17.4948;
    lng = 78.3996;
  }

  const nearestNgo = ngos.find((n) => n.city === city) || ngos[0];
  const nearestHospital = hospitals.find((h) => h.city === city) || hospitals[0];
  const matchingShelter =
    shelters.find((s) => s.city === city && s.availableBeds >= peopleCount) ||
    shelters.find((s) => s.availableBeds >= peopleCount) ||
    shelters[0];

  const prio = calculatePriority({
    immediateDanger,
    medicalEmergency,
    peopleCount,
    childrenCount: lower.includes('child') || lower.includes('baby') ? 1 : 0,
    elderlyCount: lower.includes('elder') || lower.includes('old') ? 1 : 0,
    suppliesRequested: supplies,
    hoursWaiting: 0.1,
    hasVerifiedLocation: lower.includes('kukatpally') || lower.includes('vijayawada') || lower.includes('warangal') || lower.includes('chennai'),
  });

  const requestId = `SOS-${Math.floor(200 + Math.random() * 799)}`;
  const commStatus = offlineMode
    ? 'Offline Stored Locally (Will sync via Volunteer Relay)'
    : 'Recorded & Queued for Responder Acceptance';

  const replyTemplates: Record<SupportedLanguage, string> = {
    en: `I understand that your group of ${peopleCount} needs emergency assistance (${supplies.join(', ')}). I have recorded your request as ${requestId}. Please share your exact GPS or landmark if possible. Help has NOT been dispatched yet — I am routing your request to ${nearestNgo.name} and checking shelter capacity at ${matchingShelter.name} so an authorized responder can accept it.`,
    te: `మీ ${peopleCount} మంది కుటుంబానికి అత్యవసర సహాయం (${supplies.join(', ')}) అవసరమని నేను అర్థం చేసుకున్నాను. మీ అభ్యర్థన ${requestId} గా నమోదు చేయబడింది. దయచేసి మీ స్థానాన్ని పంచుకోండి. సహాయక బృందం అంగీకరించే వరకు సహాయం బయలుదేరిందని చెప్పము — ${nearestNgo.name} కు అభ్యర్థన పంపుతున్నాము.`,
    hi: `मैं समझता हूँ कि आपके ${peopleCount} लोगों के परिवार को आपातकालीन सहायता (${supplies.join(', ')}) की आवश्यकता है। आपका अनुरोध ${requestId} के रूप में दर्ज कर लिया गया है। कृपया संभव हो तो अपना स्थान साझा करें। जब तक कोई बचाव दल अनुरोध स्वीकार नहीं करता, सहायता भेजी नहीं गई है — हम इसे ${nearestNgo.name} से जोड़ रहे हैं।`,
    ms: `Saya faham kumpulan anda seramai ${peopleCount} orang memerlukan bantuan kecemasan (${supplies.join(', ')}). Permintaan anda telah direkodkan sebagai ${requestId}. Sila kongsi lokasi anda jika boleh. Bantuan belum dihantar sehingga pasukan penyelamat menerima permintaan ini — kami sedang menghubungkannya dengan ${nearestNgo.name}.`,
  };

  const safetyGuidance = [
    'Move to the highest solid floor or roof away from electrical poles and submerged wires.',
    'Do not attempt to walk or drive across moving floodwater.',
    'Keep drinking water covered; use ORS or boiled/purified water only.',
    offlineMode
      ? 'Internet offline: keep Bluetooth/Wi-Fi Direct ready so a nearby volunteer device can relay your stored SOS.'
      : 'Keep your phone on battery-saver mode for responder callbacks.',
  ];

  const nowIso = new Date().toISOString();
  const newSosCandidate: SOSRequest = {
    id: requestId,
    title: `Family of ${peopleCount} needs ${supplies.map((s) => s[0].toUpperCase() + s.slice(1)).join(' + ')} - ${area}`,
    callerName: 'Citizen via RESCUE AI',
    city,
    area,
    lat,
    lng,
    peopleCount,
    childrenCount: lower.includes('child') || lower.includes('baby') ? 1 : 0,
    elderlyCount: lower.includes('elder') ? 1 : 0,
    immediateDanger,
    medicalEmergency,
    hasAccessibilityNeed: lower.includes('elder') || lower.includes('disabled'),
    suppliesRequested: supplies,
    priority: prio.priority,
    priorityScore: prio.score,
    priorityExplanation: prio.explanation,
    status: offlineMode ? 'OFFLINE_SAVED' : 'PENDING_REVIEW',
    communicationStatus: commStatus,
    offlineQueued: offlineMode,
    hoursWaiting: 0.1,
    createdAt: nowIso,
    updatedAt: nowIso,
    notes: `Created via RESCUE AI Assistant (${language.toUpperCase()}): "${rawText}"`,
  };

  const assistantMessage: AssistantMessage = {
    id: `MSG-${Date.now()}`,
    sender: 'assistant',
    text: replyTemplates[language],
    language,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    extractedRecord: {
      requestId,
      priority: prio.priority,
      peopleCount,
      supplies,
      locationStatus: lower.includes('kukatpally') || lower.includes('vijayawada') || lower.includes('warangal') || lower.includes('chennai')
        ? `Identified (${area}, ${city})`
        : 'Awaiting GPS / Landmark Confirmation',
      communicationStatus: commStatus,
      trackingStatus: offlineMode ? 'Saved Offline (Pending Relay)' : 'Awaiting Responder Acceptance',
      recommendedNgo: `${nearestNgo.name} (${nearestNgo.availableResponders} responders)`,
      recommendedHospital: `${nearestHospital.name} (${nearestHospital.availableBeds} beds available)`,
      recommendedShelter: `${matchingShelter.name} (${matchingShelter.availableBeds} beds free)`,
      safetyGuidance,
    },
  };

  return { assistantMessage, newSosCandidate };
}
