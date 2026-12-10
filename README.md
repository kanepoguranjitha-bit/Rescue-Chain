# RESCUE CHAIN – AI Disaster Response, Smart Maps & Drone Relief

> **"FROM THE SKY TO THE GROUND, HELP FINDS A WAY."**  
> **"RESCUE CHAIN – When Networks Fail, Humanity Connects."**

RESCUE CHAIN is an integrated humanitarian disaster response platform combining AI-powered emergency intake, Leaflet + OpenStreetMap + OSRM smart route optimization, IndexedDB offline resilience, human-supervised relief drone coordination, and Safe Haven shelter matching.

## Core Modules

- **RESCUE AI – Emergency Assistance Companion**: Multilingual intake (English, Telugu, Hindi, Bahasa Melayu) extracting people count, supply needs, priority, nearby NGOs/hospitals/shelters, and verified safety guidance without falsely claiming dispatch before responder acceptance.
- **Smart Disaster Route Map**: Interactive Leaflet + OpenStreetMap command map across Hyderabad, Vijayawada, Warangal, and Chennai with live 5-second vehicle telemetry, OSRM routing + authoritative flood closure overlays (Shortest Blocked vs. Safe Verified vs. Unverified Human Safety Review), and IndexedDB Offline Map Mode.
- **RESCUE DRONE – Aerial Assistance**: Payload-to-weight matching for lightweight emergency food and cold-chain medical pods (`<= 10 kg`) vs. ground vehicle coordination for heavy bulk supplies and shelter materials, with a 10-step human-in-the-loop approval workflow.
- **SAFE HAVEN – AI Emergency Shelter Network**: Verifies real-time available beds, food, drinking water, medical aid, and elderly/disabled accessibility before matching families.
- **Multi-Agent Orchestration & 14-Step Flood Demo**: Shared state, inventory, ethical transparent prioritization, and auditable activity log across 10 specialized agents.

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons
- **Mapping & Routing**: Leaflet, OpenStreetMap, OSRM (`router.project-osrm.org` with deterministic DEMO fallback)
- **Offline Storage**: Browser IndexedDB (`rescue_chain_offline_db`)

## Running Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```
