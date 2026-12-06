// Coastal District 001 — central city layout configuration.
// Milestones 1–2: city master layout and live road integration.
//
// This file is the *planning* layer. It does not render anything and it does
// not replace terrain.js / roads.js / coastalBounds.js. Those modules remain
// the single source of truth for geography, road geometry and walkability.
//
// Everything here is derived from those modules wherever possible:
//   - district bounds are plain rectangles except the river corridor, which
//     follows RIVER.PATH directly;
//   - existing landmarks/roads reference the constants that already define
//     them instead of repeating coordinates;
//   - only genuinely new (planned) features carry literal coordinates, and
//     they live here rather than being scattered across scene components.
//
// Coordinate convention (inherited from terrain.js):
//   +X east, -X west, +Z north/inland, -Z south toward the Arabian Sea.

import {
  WORLD_SIZE,
  WORLD_BOUNDS,
  RIVER,
  HARBOR,
  HILLS,
  TOWN_CENTER,
  EVACUATION_SHELTER,
  distanceToPolyline,
  getTerrainHeight,
} from "./terrain.js";
import {
  BEACH_SERVICE_ROAD,
  EXISTING_ROADS,
  BRIDGES,
  COMMERCIAL_LOOP,
  EAST_DISTRICT,
  EAST_RIVERFRONT_ROAD,
  EMERGENCY_ACCESS_ROAD,
  EMERGENCY_LINK_ROAD,
  HARBOUR_QUAY,
  HARBOUR_ROAD,
  HIGHWAY_BRIDGE,
  HILL_ACCESS_ROAD,
  HILLSIDE_SPUR,
  HILL_WALKING_TRAIL,
  MARKET_STREET,
  RIVERFRONT_PATH,
  TOWN_SPINE,
  TOWN_SQUARE_PATHS,
  WEST_RIVERFRONT_ROAD,
} from "./roads.js";
import { WALKABLE_BOUNDS } from "./coastalBounds.js";

// ---------------------------------------------------------------------------
// Districts
// ---------------------------------------------------------------------------

// Rectangles are deliberately adjacent or separated by small gaps; they do
// not overlap. The river district is a corridor around RIVER.PATH, so it is
// described by that path rather than by a box. Where the corridor crosses a
// rectangle (a bridge, a quay, a pumping station), the river district owns the
// water/bridge infrastructure and the rectangle owns the buildings behind it.
export const DISTRICTS = Object.freeze([
  {
    id: "D01",
    number: 1,
    name: "Beachfront",
    shape: "rectangle",
    bounds: { minX: -350, maxX: 150, minZ: -300, maxZ: -160 },
    color: "#e3c98f",
    exposure: ["tsunami", "storm-surge", "coastal-flood"],
    description:
      "Arabian Sea, sand, promenade, shacks, hotels and the coastal highway access points.",
  },
  {
    id: "D02",
    number: 2,
    name: "Residential Area",
    shape: "rectangle",
    bounds: { minX: -150, maxX: 80, minZ: 100, maxZ: 300 },
    color: "#b6d39a",
    exposure: ["structural-damage", "blocked-streets"],
    description: "Houses, apartments, narrow streets and neighbourhood shops.",
  },
  {
    id: "D03",
    number: 3,
    name: "Commercial Area",
    shape: "rectangle",
    bounds: { minX: -90, maxX: 150, minZ: -160, maxZ: 100 },
    color: "#e8a76f",
    exposure: ["crowd-evacuation", "fire", "road-congestion"],
    description: "Town square, market street, shops, bank, offices and bus stops.",
  },
  {
    id: "D04",
    number: 4,
    name: "Fishing Harbour",
    shape: "rectangle",
    bounds: { minX: 225, maxX: 360, minZ: -300, maxZ: 60 },
    color: "#7fa9c4",
    exposure: ["tsunami", "storm-surge", "flood"],
    description: "Basin, quay, docks, boats, fish market, warehouses and lighthouse.",
  },
  {
    id: "D05",
    number: 5,
    name: "Emergency Services",
    shape: "rectangle",
    bounds: { minX: -340, maxX: -160, minZ: -150, maxZ: 90 },
    color: "#ef7f6e",
    exposure: ["must-remain-accessible"],
    description:
      "Hospital, ambulance bay, fire station, police station and response centre.",
  },
  {
    id: "D06",
    number: 6,
    name: "Hills & Evacuation",
    shape: "rectangle",
    bounds: { minX: -350, maxX: -150, minZ: 100, maxZ: 400 },
    color: "#82a866",
    exposure: ["landslide", "restricted-access"],
    description:
      "Elevated green hills, forest, viewpoints, communication tower and the tsunami-safe shelter.",
  },
  {
    id: "D07",
    number: 7,
    name: "River & Infrastructure",
    shape: "corridor",
    corridor: { path: RIVER.PATH, halfWidth: 45 },
    color: "#5fa7ae",
    exposure: ["river-flood", "bridge-damage", "drainage-overflow"],
    description:
      "River, estuary, banks, bridges, pumping station, drainage, power and riverfront paths.",
  },
]);

export const DISTRICT_IDS = Object.freeze(DISTRICTS.map((district) => district.id));

export function getDistrictById(id) {
  return DISTRICTS.find((district) => district.id === id) ?? null;
}

function isInsideRectangle(bounds, x, z) {
  return (
    x >= bounds.minX && x <= bounds.maxX && z >= bounds.minZ && z <= bounds.maxZ
  );
}

function isInsideCorridor(corridor, x, z) {
  return distanceToPolyline(x, z, corridor.path).distance <= corridor.halfWidth;
}

/** True when a point belongs to a district (shared edges count for both). */
export function isInDistrict(district, x, z) {
  if (!district) return false;
  return district.shape === "corridor"
    ? isInsideCorridor(district.corridor, x, z)
    : isInsideRectangle(district.bounds, x, z);
}

/**
 * District at a world position. The river corridor is checked first so water
 * and bridges are always classified as District 07 where they cross a box.
 */
export function getDistrictAt(x, z) {
  const river = DISTRICTS.find((district) => district.shape === "corridor");
  if (river && isInDistrict(river, x, z)) return river;
  return DISTRICTS.find((district) => isInDistrict(district, x, z)) ?? null;
}

// ---------------------------------------------------------------------------
// Landmarks
// ---------------------------------------------------------------------------
//
// `status: "existing"` entries point at features already in the scene.
// `status: "planned"` entries are Milestone 1 placements whose coordinates were
// refined in Milestone 3 so their building footprints clear the live roads and
// water. Footprints themselves live in buildingCatalog.js.

const bridgeMidpoint = (bridge) => ({
  x: (bridge.start.x + bridge.end.x) / 2,
  z: (bridge.start.z + bridge.end.z) / 2,
});

// The shelter route still ends at the original evacuation anchor. The building
// sits just north of it so a 20 m x 14 m footprint does not cover the hill road.
const shelterBuildingPosition = {
  x: EVACUATION_SHELTER.LOCATION.x,
  z: EVACUATION_SHELTER.LOCATION.z + 10,
};

export const LANDMARKS = Object.freeze([
  // --- Existing anchors (no duplicated coordinates) -----------------------
  { id: "coastal-promenade", name: "Beachfront Promenade", districtId: "D01", position: { x: -150, z: -248 }, kind: "promenade", status: "existing" },
  { id: "hotel-cluster", name: "Beachfront Hotels", districtId: "D01", position: { x: -170, z: -226 }, kind: "hotel", status: "existing" },
  { id: "town-square", name: "Town Square", districtId: "D03", position: { x: TOWN_CENTER.CENTER.x, z: TOWN_CENTER.CENTER.z }, kind: "square", status: "existing" },
  { id: "harbour-quay", name: "Fishing Harbour Quay", districtId: "D04", position: { x: HARBOUR_QUAY.x, z: HARBOUR_QUAY.z }, kind: "quay", status: "existing" },
  { id: "harbour-basin", name: "Harbour Basin", districtId: "D04", position: { x: HARBOR.CENTER.x, z: HARBOR.CENTER.z }, kind: "water", status: "existing" },
  { id: "residential-streets", name: "Residential Streets", districtId: "D02", position: { x: -30, z: 200 }, kind: "neighbourhood", status: "existing" },
  { id: "evacuation-shelter", name: "Hill Evacuation Shelter", districtId: "D06", position: shelterBuildingPosition, kind: "shelter", status: "existing" },
  { id: "hill-centre", name: "Hill Summit", districtId: "D06", position: { x: HILLS.CENTER.x, z: HILLS.CENTER.z }, kind: "terrain", status: "existing" },
  { id: "highway-bridge", name: "Highway River Bridge", districtId: "D07", position: bridgeMidpoint(BRIDGES[0]), kind: "bridge", status: "existing" },
  { id: "market-bridge", name: "Market River Bridge", districtId: "D07", position: bridgeMidpoint(BRIDGES[1]), kind: "bridge", status: "existing" },

  // --- District 01: Beachfront -------------------------------------------
  { id: "lifeguard-west", name: "Lifeguard Tower West", districtId: "D01", position: { x: -260, z: -264 }, kind: "lifeguard-tower", status: "planned" },
  { id: "lifeguard-east", name: "Lifeguard Tower East", districtId: "D01", position: { x: -40, z: -264 }, kind: "lifeguard-tower", status: "planned" },
  { id: "beach-restaurant", name: "Beach Restaurant", districtId: "D01", position: { x: -190, z: -235 }, kind: "restaurant", status: "planned" },
  { id: "beach-cafe", name: "Beach Café", districtId: "D01", position: { x: 60, z: -232 }, kind: "cafe", status: "planned" },
  { id: "beach-parking", name: "Beach Parking", districtId: "D01", position: { x: -300, z: -214 }, kind: "parking", status: "planned" },

  // --- District 02: Residential ------------------------------------------
  { id: "community-water", name: "Public Water Point", districtId: "D02", position: { x: -20, z: 180 }, kind: "water-point", status: "planned" },
  { id: "neighbourhood-shop", name: "Neighbourhood Shop", districtId: "D02", position: { x: -100, z: 120 }, kind: "shop", status: "planned" },
  { id: "apartment-block", name: "Apartment Block", districtId: "D02", position: { x: 40, z: 240 }, kind: "apartment", status: "planned" },

  // --- District 03: Commercial -------------------------------------------
  { id: "market-hall", name: "Main Market Hall", districtId: "D03", position: { x: -40, z: 20 }, kind: "market", status: "planned" },
  { id: "grocery", name: "Grocery Store", districtId: "D03", position: { x: 40, z: 40 }, kind: "shop", status: "planned" },
  { id: "pharmacy", name: "Pharmacy", districtId: "D03", position: { x: 60, z: -40 }, kind: "pharmacy", status: "planned" },
  { id: "bank-atm", name: "Bank & ATM", districtId: "D03", position: { x: -42, z: -70 }, kind: "bank", status: "planned" },
  { id: "commercial-cafe", name: "Town Café", districtId: "D03", position: { x: 30, z: 52 }, kind: "cafe", status: "planned" },
  { id: "bus-stop", name: "Town Bus Stop", districtId: "D03", position: { x: 10, z: -150 }, kind: "bus-stop", status: "planned" },
  { id: "commercial-parking", name: "Market Parking", districtId: "D03", position: { x: 40, z: -95 }, kind: "parking", status: "planned" },
  { id: "office-block", name: "Office Block", districtId: "D03", position: { x: 100, z: 20 }, kind: "office", status: "planned" },

  // --- District 04: Fishing Harbour --------------------------------------
  { id: "harbour-office", name: "Harbour Office", districtId: "D04", position: { x: 273, z: -196 }, kind: "office", status: "planned" },
  { id: "warehouse-a", name: "Fish Warehouse A", districtId: "D04", position: { x: 300, z: -150 }, kind: "warehouse", status: "planned" },
  { id: "warehouse-b", name: "Fish Warehouse B", districtId: "D04", position: { x: 320, z: -180 }, kind: "warehouse", status: "planned" },
  { id: "lighthouse", name: "Harbour Lighthouse", districtId: "D04", position: { x: 338, z: -238 }, kind: "lighthouse", status: "planned" },
  { id: "container-yard", name: "Container Yard", districtId: "D04", position: { x: 310, z: -120 }, kind: "storage", status: "planned" },
  { id: "harbour-crane", name: "Harbour Crane", districtId: "D04", position: { x: 270, z: -205 }, kind: "crane", status: "planned" },

  // --- District 05: Emergency Services -----------------------------------
  { id: "hospital", name: "District Hospital", districtId: "D05", position: { x: -292, z: -74 }, kind: "hospital", status: "planned" },
  { id: "ambulance-bay", name: "Ambulance Bay", districtId: "D05", position: { x: -272, z: -82 }, kind: "ambulance-bay", status: "planned" },
  { id: "fire-station", name: "Fire Station", districtId: "D05", position: { x: -324, z: -10 }, kind: "fire-station", status: "planned" },
  { id: "police-station", name: "Police Station", districtId: "D05", position: { x: -215, z: -90 }, kind: "police-station", status: "planned" },
  { id: "response-centre", name: "Emergency Response Centre", districtId: "D05", position: { x: -275, z: 40 }, kind: "response-centre", status: "planned" },
  { id: "emergency-parking", name: "Emergency Parking", districtId: "D05", position: { x: -228, z: -118 }, kind: "parking", status: "planned" },

  // --- District 06: Hills & Evacuation -----------------------------------
  { id: "communication-tower", name: "Communication Tower", districtId: "D06", position: { x: -250, z: 330 }, kind: "tower", status: "planned" },
  { id: "viewpoint-west", name: "West Viewpoint", districtId: "D06", position: { x: -320, z: 180 }, kind: "viewpoint", status: "planned" },
  { id: "viewpoint-east", name: "East Viewpoint", districtId: "D06", position: { x: -194, z: 220 }, kind: "viewpoint", status: "planned" },
  { id: "hillside-house-a", name: "Hillside House A", districtId: "D06", position: { x: -180, z: 187 }, kind: "house", status: "planned" },
  { id: "hillside-house-b", name: "Hillside House B", districtId: "D06", position: { x: -243, z: 216 }, kind: "house", status: "planned" },

  // --- District 07: River & Infrastructure -------------------------------
  { id: "pumping-station", name: "Water Pumping Station", districtId: "D07", position: { x: 168, z: 78 }, kind: "pumping-station", status: "planned" },
  { id: "drainage-outfall", name: "Drainage Outfall", districtId: "D07", position: { x: 174, z: -120 }, kind: "drainage", status: "planned" },
  { id: "electrical-substation", name: "Electrical Substation", districtId: "D07", position: { x: 230, z: 60 }, kind: "substation", status: "planned" },
  { id: "river-park-west", name: "West Riverfront Park", districtId: "D07", position: { x: 157, z: 122 }, kind: "park", status: "planned" },
  { id: "river-park-east", name: "East Riverfront Park", districtId: "D07", position: { x: 220, z: -38 }, kind: "park", status: "planned" },
]);

export function getLandmarksByDistrict(districtId) {
  return LANDMARKS.filter((landmark) => landmark.districtId === districtId);
}

// ---------------------------------------------------------------------------
// Road plan
// ---------------------------------------------------------------------------
//
// Existing and planned roads are imported from roads.js; their geometry must
// not be duplicated here. This layer adds only planning metadata (district
// connections and status) around the live road constants.

export const ROAD_PLAN = Object.freeze({
  primary: [
    { id: "coastal-highway", name: "Coastal Highway", status: "existing", connects: ["D01", "D03", "D04"] },
    { id: "town-spine", name: "Town Spine", status: "existing", connects: ["D01", "D03", "D02", "D06"] },
    { id: "market-street", name: "Market Street", status: "existing", connects: ["D03", "D07"] },
    { id: "harbour-access", name: "Harbour Access Road", status: "existing", connects: ["D07", "D04"] },
    { id: "east-district-loop", name: "East District Loop", status: "existing", connects: ["D07", "D04"] },
    { id: "hill-access", name: "Hill Access Road", status: "existing", connects: ["D02", "D06"] },
  ],
  secondary: [
    { ...EMERGENCY_ACCESS_ROAD, status: "planned", connects: ["D05", "D01"] },
    { ...EMERGENCY_LINK_ROAD, status: "planned", connects: ["D05", "D03"] },
    { ...COMMERCIAL_LOOP, status: "planned", connects: ["D03"] },
    { ...BEACH_SERVICE_ROAD, status: "planned", connects: ["D01"] },
    { ...WEST_RIVERFRONT_ROAD, status: "planned", connects: ["D02", "D07", "D03"] },
    { ...EAST_RIVERFRONT_ROAD, status: "planned", connects: ["D07", "D04"] },
  ],
  residential: [
    { id: "maple-street", name: "Maple Street", status: "existing", connects: ["D02"] },
    { id: "oak-street", name: "Oak Street", status: "existing", connects: ["D02"] },
    { id: "palm-street", name: "Palm Street", status: "existing", connects: ["D02"] },
    { id: "church-cross-street", name: "Church Cross Street", status: "existing", connects: ["D02"] },
    { ...HILLSIDE_SPUR, status: "planned", connects: ["D06"] },
  ],
  pedestrian: [
    { id: "beach-promenade", name: "Beachfront Promenade", status: "existing", connects: ["D01"] },
    { id: "beach-access-west", name: "Beach Access West", status: "existing", connects: ["D01"] },
    { id: "beach-access-central", name: "Beach Access Central", status: "existing", connects: ["D01"] },
    { id: "beach-access-east", name: "Beach Access East", status: "existing", connects: ["D01"] },
    { ...TOWN_SQUARE_PATHS, status: "planned", connects: ["D03"] },
    { ...RIVERFRONT_PATH, status: "planned", connects: ["D02", "D07"] },
    { ...HILL_WALKING_TRAIL, status: "planned", connects: ["D06"] },
  ],
  bridges: BRIDGES.map((bridge) => ({
    id: bridge.name.toLowerCase().replace(/\s+/g, "-"),
    name: bridge.name,
    status: "existing",
    connects: ["D03", "D07", "D04"],
  })),
});

export const ALL_PLANNED_ROADS = Object.freeze(
  Object.values(ROAD_PLAN).flat().filter((road) => road.status === "planned")
);

// ---------------------------------------------------------------------------
// Emergency response and evacuation routes
// ---------------------------------------------------------------------------

// Routes reuse the exact waypoints of the live roads they follow. The Milestone
// 2 connectors are now in roads.js, so no new route-only geometry is created
// here.
const shelter = EVACUATION_SHELTER.LOCATION;
const highwayBridgeWest = HIGHWAY_BRIDGE.start;
const highwayBridgeEast = HIGHWAY_BRIDGE.end;

export const EVACUATION_ROUTES = Object.freeze([
  {
    id: "evac-beachfront",
    name: "Beachfront → Hill Shelter",
    from: "D01",
    to: "D06",
    via: ["Beach Access Central", "Coastal Highway", "Town Spine", "Hill Access Road"],
    waypoints: [
      { x: -120, z: -247 },
      { x: -120, z: -180 },
      { x: 0, z: -180 },
      HILL_ACCESS_ROAD.waypoints[0],
      ...HILL_ACCESS_ROAD.waypoints.slice(1),
      shelter,
    ],
  },
  {
    id: "evac-harbour",
    name: "Harbour → Hill Shelter",
    from: "D04",
    to: "D06",
    via: ["Harbour Access Road", "Highway River Bridge", "Coastal Highway", "Town Spine", "Hill Access Road"],
    waypoints: [
      HARBOUR_QUAY,
      HARBOUR_ROAD.waypoints[1],
      highwayBridgeEast,
      highwayBridgeWest,
      { x: 0, z: -180 },
      HILL_ACCESS_ROAD.waypoints[0],
      ...HILL_ACCESS_ROAD.waypoints.slice(1),
      shelter,
    ],
  },
  {
    id: "evac-commercial",
    name: "Town Centre → Hill Shelter",
    from: "D03",
    to: "D06",
    via: ["Town Spine", "Hill Access Road"],
    waypoints: [
      TOWN_CENTER.CENTER,
      TOWN_SPINE.waypoints[3],
      HILL_ACCESS_ROAD.waypoints[0],
      ...HILL_ACCESS_ROAD.waypoints.slice(1),
      shelter,
    ],
  },
]);

export const EMERGENCY_RESPONSE_ROUTES = Object.freeze([
  {
    id: "response-hospital-harbour",
    name: "Hospital → Harbour incident",
    from: "D05",
    to: "D04",
    via: ["Emergency Link Road", "Town Spine", "Market Street", "Market River Bridge", "East District Loop"],
    waypoints: [
      ...EMERGENCY_LINK_ROAD.waypoints,
      { x: 0, z: 0 },
      ...MARKET_STREET.waypoints.slice(1),
      BRIDGES[1].start,
      BRIDGES[1].end,
      EAST_DISTRICT.waypoints[1],
      EAST_DISTRICT.waypoints[2],
      HARBOUR_QUAY,
    ],
  },
  {
    id: "response-fire-station-beach",
    name: "Fire Station → Beachfront incident",
    from: "D05",
    to: "D01",
    via: ["Emergency Access Road", "Coastal Highway", "Beach Access West"],
    waypoints: [
      ...EMERGENCY_ACCESS_ROAD.waypoints,
      { x: -240, z: -180 },
      { x: -240, z: -247 },
    ],
  },
]);

export const ALL_ROUTES = Object.freeze([...EVACUATION_ROUTES, ...EMERGENCY_RESPONSE_ROUTES]);

export function getRoutesFrom(districtId) {
  return ALL_ROUTES.filter((route) => route.from === districtId || route.to === districtId);
}

// ---------------------------------------------------------------------------
// Layout summary (used by the headless coherence check and future minimap)
// ---------------------------------------------------------------------------

export const CITY_LAYOUT = Object.freeze({
  worldSize: WORLD_SIZE,
  worldBounds: WORLD_BOUNDS,
  walkableBounds: WALKABLE_BOUNDS,
  districts: DISTRICTS,
  landmarks: LANDMARKS,
  roadPlan: ROAD_PLAN,
  evacuationRoutes: EVACUATION_ROUTES,
  emergencyResponseRoutes: EMERGENCY_RESPONSE_ROUTES,
  existingRoadNames: EXISTING_ROADS.map((road) => road.name),
  shelter: EVACUATION_SHELTER.LOCATION,
});

export function getTerrainElevation(x, z) {
  return getTerrainHeight(x, z);
}
