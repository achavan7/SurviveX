// Road network for Coastal District 001
// Phase 2: Roads and Town Layout
//
// Every road is a polyline of waypoints so it can bend around terrain and meet
// other roads at a shared point. Roads are rendered in Roads.jsx as ribbons that
// sample the terrain grid, which means they follow the hills instead of
// floating over them.
//
// Network shape (multiple routes between important places):
//
//   Coastal Highway (east-west, z = -180)
//      |-- 3 beach access roads -> Beachfront Promenade (z = -248)
//      |-- Town Spine north (z = -180 -> 260) -> residential + hill road
//      |-- Highway Bridge over the river -> east district -> harbour quay
//
//   Market Street (town square -> Market Bridge -> east district)
//      |-- east loop -> harbour quay            (second route to the harbour)
//
//   Hill Access Road: town -> evacuation shelter on the northwest hill

import {
  HARBOR,
  RIVER,
  getTerrainHeight,
  riverCentreAtZ,
  riverWidthAtZ,
} from "./terrain.js";

const BRIDGE_OVERHANG = 12; // deck extends this far past the channel bank

// Bridges are derived from the river itself, so a road can never end at a river
// bank or cross the water without a deck.
function bridgeSpanAtZ(z) {
  const riverX = riverCentreAtZ(z);
  const halfChannel = riverWidthAtZ(z) / 2;
  return {
    riverX,
    west: { x: riverX - halfChannel - BRIDGE_OVERHANG, z },
    east: { x: riverX + halfChannel + BRIDGE_OVERHANG, z },
    length: halfChannel * 2 + BRIDGE_OVERHANG * 2,
  };
}

const HIGHWAY_BRIDGE_SPAN = bridgeSpanAtZ(-180);
const MARKET_BRIDGE_SPAN = bridgeSpanAtZ(0);

// Walk inwards from the water until the ground is high enough for a quay.
// Keeps the harbour road on land no matter how the basin is tuned later.
function findQuayPoint(minHeight = 1.2) {
  const centre = HARBOR.CENTER;
  const approach = { x: 200, z: -180 };
  const dx = approach.x - centre.x;
  const dz = approach.z - centre.z;
  const length = Math.hypot(dx, dz) || 1;
  const ux = dx / length;
  const uz = dz / length;

  let quay = null;

  for (let distance = 90; distance > 8; distance -= 0.5) {
    const x = centre.x + ux * distance;
    const z = centre.z + uz * distance;
    const height = getTerrainHeight(x, z);

    if (height >= minHeight) {
      quay = { x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10 };
    } else if (quay) {
      // First point inside the basin after the shoreline: stop at the quay.
      break;
    }
  }

  return quay ?? { x: centre.x + ux * 60, z: centre.z + uz * 60 };
}

export const HARBOUR_QUAY = findQuayPoint();

export const COASTAL_HIGHWAY = {
  name: "Coastal Highway",
  waypoints: [
    { x: -330, z: -180 },
    { x: -180, z: -178 },
    { x: 0, z: -180 },
    { x: HIGHWAY_BRIDGE_SPAN.west.x, z: -180 },
  ],
  width: 9,
  sidewalk: true,
  type: "arterial",
};

export const HIGHWAY_BRIDGE = {
  name: "Highway River Bridge",
  start: HIGHWAY_BRIDGE_SPAN.west,
  end: HIGHWAY_BRIDGE_SPAN.east,
  width: 9,
  type: "bridge",
};

export const HARBOUR_ROAD = {
  name: "Harbour Access Road",
  waypoints: [
    HIGHWAY_BRIDGE_SPAN.east,
    { x: 232, z: -196 },
    HARBOUR_QUAY,
  ],
  width: 7,
  type: "collector",
};

export const MARKET_STREET = {
  name: "Market Street",
  waypoints: [
    { x: 0, z: 0 },
    { x: 60, z: 0 },
    { x: MARKET_BRIDGE_SPAN.west.x, z: 0 },
  ],
  width: 7,
  sidewalk: true,
  type: "commercial",
};

export const MARKET_BRIDGE = {
  name: "Market River Bridge",
  start: MARKET_BRIDGE_SPAN.west,
  end: MARKET_BRIDGE_SPAN.east,
  width: 7,
  type: "bridge",
};

export const EAST_DISTRICT = {
  name: "East District Loop",
  waypoints: [
    MARKET_BRIDGE_SPAN.east,
    { x: 285, z: 5 },
    { x: 305, z: -85 },
    { x: 275, z: -165 },
    HARBOUR_QUAY,
  ],
  width: 6,
  type: "collector",
};

export const TOWN_SPINE = {
  name: "Town Spine",
  waypoints: [
    { x: 0, z: -180 },
    { x: 0, z: -90 },
    { x: 0, z: 0 },
    { x: 0, z: 140 },
    { x: 0, z: 260 },
  ],
  width: 8,
  sidewalk: true,
  type: "arterial",
};

export const BEACH_PROMENADE = {
  name: "Beachfront Promenade",
  waypoints: [
    { x: -300, z: -248 },
    { x: -150, z: -246 },
    { x: 0, z: -248 },
    { x: 140, z: -246 },
  ],
  width: 5,
  type: "promenade",
};

export const RESIDENTIAL_STREETS = [
  {
    name: "Maple Street",
    waypoints: [
      { x: -130, z: 140 },
      { x: 0, z: 142 },
      { x: 60, z: 140 },
    ],
    width: 5,
    type: "residential",
  },
  {
    name: "Oak Street",
    waypoints: [
      { x: -130, z: 200 },
      { x: 0, z: 201 },
      { x: 60, z: 200 },
    ],
    width: 5,
    type: "residential",
  },
  {
    name: "Palm Street",
    waypoints: [
      { x: -130, z: 262 },
      { x: 0, z: 260 },
      { x: 60, z: 262 },
    ],
    width: 5,
    type: "residential",
  },
];

// Small connector so the three residential streets are not a dead-end ladder.
export const RESIDENTIAL_CROSS_STREET = {
  name: "Church Cross Street",
  waypoints: [
    { x: 55, z: 110 },
    { x: 55, z: 200 },
    { x: 55, z: 280 },
  ],
  width: 5,
  type: "residential",
};

export const HILL_ACCESS_ROAD = {
  name: "Hill Access Road",
  waypoints: [
    { x: 0, z: 120 },
    { x: -60, z: 148 },
    { x: -130, z: 178 },
    { x: -200, z: 212 },
    { x: -250, z: 250 },
    { x: -285, z: 285 },
  ],
  width: 5,
  type: "hill",
};

export const BEACH_ACCESS_ROADS = [
  {
    name: "Beach Access West",
    waypoints: [
      { x: -240, z: -180 },
      { x: -240, z: -214 },
      { x: -240, z: -247 },
    ],
    width: 4,
    type: "access",
  },
  {
    name: "Beach Access Central",
    waypoints: [
      { x: -120, z: -180 },
      { x: -120, z: -214 },
      { x: -120, z: -247 },
    ],
    width: 4,
    type: "access",
  },
  {
    name: "Beach Access East",
    waypoints: [
      { x: 90, z: -180 },
      { x: 90, z: -214 },
      { x: 90, z: -247 },
    ],
    width: 4,
    type: "access",
  },
];

// ---------------------------------------------------------------------------
// City expansion — Milestone 2
// ---------------------------------------------------------------------------
// These surfaces extend the original network rather than replacing it. Their
// waypoints are the authoritative geometry for the renderer, isOnAnyRoad(), the
// layout check and later collision/route systems. cityLayout.js imports them so
// district/route metadata does not duplicate coordinates.

export const EMERGENCY_ACCESS_ROAD = {
  id: "emergency-access",
  name: "Emergency Access Road",
  waypoints: [
    { x: -310, z: -20 }, // fire station
    { x: -255, z: -60 }, // hospital / ambulance bay
    { x: -260, z: -110 },
    { x: -260, z: -180 }, // coastal highway
  ],
  width: 6,
  type: "emergency",
};

export const EMERGENCY_LINK_ROAD = {
  id: "emergency-link",
  name: "Emergency Link Road",
  waypoints: [
    { x: -255, z: -60 }, // emergency access
    { x: -160, z: -60 },
    { x: -80, z: -60 },
    { x: 0, z: -60 }, // town spine
  ],
  width: 6,
  type: "emergency",
};

export const COMMERCIAL_LOOP = {
  id: "commercial-loop",
  name: "Commercial Loop",
  waypoints: [
    { x: -60, z: -120 },
    { x: 60, z: -120 },
    { x: 120, z: -80 },
    { x: 120, z: 40 },
    { x: 40, z: 70 },
    { x: -60, z: 60 },
    { x: -60, z: -120 },
  ],
  width: 6,
  type: "collector",
  sidewalk: true,
};

export const BEACH_SERVICE_ROAD = {
  id: "beach-service-road",
  name: "Beach Service & Parking Road",
  waypoints: [
    { x: -300, z: -200 },
    { x: -240, z: -200 },
    { x: -120, z: -200 },
    { x: 90, z: -200 },
    { x: 120, z: -200 },
  ],
  width: 5,
  type: "service",
};

export const WEST_RIVERFRONT_ROAD = {
  id: "riverfront-west-road",
  name: "West Riverfront Road",
  waypoints: [
    { x: 60, z: 200 }, // Oak Street
    { x: 80, z: 200 },
    { x: 100, z: 210 },
    { x: 115, z: 190 },
    { x: 145, z: 140 },
    { x: 150, z: 100 },
    { x: 150, z: 40 },
    { x: 150, z: -20 },
    { x: 150, z: -80 },
    { x: 150, z: -140 },
    { x: 145, z: -159 },
  ],
  width: 6,
  type: "collector",
};

export const EAST_RIVERFRONT_ROAD = {
  id: "riverfront-east-road",
  name: "East Riverfront Road",
  waypoints: [
    { x: 235, z: 40 },
    { x: 235, z: -40 },
    { x: 240, z: -120 },
    { x: 250, z: -180 },
    HARBOUR_ROAD.waypoints[1], // real junction with the harbour access road
  ],
  width: 6,
  type: "collector",
};

export const HILLSIDE_SPUR = {
  id: "hillside-spur",
  name: "Hillside House Spur",
  waypoints: [
    { x: -200, z: 212 }, // hill access road
    { x: -180, z: 195 },
    { x: -235, z: 220 },
    { x: -250, z: 250 }, // rejoins hill access road
  ],
  width: 4,
  type: "residential",
};

export const TOWN_SQUARE_PATHS = {
  id: "town-square-paths",
  name: "Town Square Pedestrian Links",
  waypoints: [
    { x: -24, z: 0 },
    { x: 0, z: -24 },
    { x: 24, z: 0 },
    { x: 0, z: 24 },
    { x: -24, z: 0 },
  ],
  width: 3,
  type: "pedestrian",
};

export const RIVERFRONT_PATH = {
  id: "riverfront-path",
  name: "Riverfront Walking Path",
  waypoints: [
    { x: 45, z: 260 }, // D02 approach
    { x: 60, z: 260 }, // Palm Street
    { x: 75, z: 250 },
    { x: 105, z: 210 },
    { x: 130, z: 170 },
    { x: 145, z: 120 },
    { x: 150, z: 60 },
    { x: 155, z: 0 },
    { x: 160, z: -80 },
    { x: 165, z: -150 },
  ],
  width: 3,
  type: "pedestrian",
};

export const HILL_WALKING_TRAIL = {
  id: "hill-walking-trail",
  name: "Hill Walking Trail",
  waypoints: [
    { x: -290, z: 290 }, // shelter
    { x: -250, z: 270 },
    { x: -220, z: 240 },
    { x: -200, z: 220 },
  ],
  width: 3,
  type: "pedestrian",
};

export const PLANNED_ROADS = Object.freeze([
  EMERGENCY_ACCESS_ROAD,
  EMERGENCY_LINK_ROAD,
  COMMERCIAL_LOOP,
  BEACH_SERVICE_ROAD,
  WEST_RIVERFRONT_ROAD,
  EAST_RIVERFRONT_ROAD,
  HILLSIDE_SPUR,
  TOWN_SQUARE_PATHS,
  RIVERFRONT_PATH,
  HILL_WALKING_TRAIL,
]);

export const EXISTING_ROADS = Object.freeze([
  COASTAL_HIGHWAY,
  TOWN_SPINE,
  MARKET_STREET,
  HARBOUR_ROAD,
  EAST_DISTRICT,
  RESIDENTIAL_CROSS_STREET,
  ...RESIDENTIAL_STREETS,
  ...BEACH_ACCESS_ROADS,
  HILL_ACCESS_ROAD,
  BEACH_PROMENADE,
]);

// Every road/pedestrian ribbon, in render order. Bridges render separately.
export const ALL_ROADS = [...EXISTING_ROADS, ...PLANNED_ROADS];

export const RIVER_BRIDGE = HIGHWAY_BRIDGE; // kept for backwards compatibility

export const BRIDGES = [HIGHWAY_BRIDGE, MARKET_BRIDGE];

// ---------------------------------------------------------------------------
// Bridge surfaces
// ---------------------------------------------------------------------------
// The bridge decks are the only place where the player may stand above open
// water, so walkability and ground height have to know about them. These
// helpers are derived from the same bridge data Roads.jsx renders, which means
// the deck the player walks on is exactly the deck that is drawn.

export const BRIDGE_ARCH = 2.4; // metres the deck rises at mid-span

const DECK_MARGIN = 0.45; // keeps the player inside the rails

// Height of the deck at 0..1 along the span (0 = start/west, 1 = end/east).
export function bridgeDeckHeightAt(bridge, t) {
  const startHeight = Math.max(getTerrainHeight(bridge.start.x, bridge.start.z), 0) + 0.4;
  const endHeight = Math.max(getTerrainHeight(bridge.end.x, bridge.end.z), 0) + 0.4;
  return startHeight + (endHeight - startHeight) * t + Math.sin(Math.PI * t) * BRIDGE_ARCH;
}

// Where a world position falls on a bridge deck.
// Returns { t, height } or null when the position is off the deck.
export function getBridgeSurface(bridge, x, z, margin = DECK_MARGIN) {
  const dx = bridge.end.x - bridge.start.x;
  const dz = bridge.end.z - bridge.start.z;
  const lengthSq = dx * dx + dz * dz;
  if (lengthSq === 0) return null;

  const t = ((x - bridge.start.x) * dx + (z - bridge.start.z) * dz) / lengthSq;
  if (t < 0 || t > 1) return null;

  const closestX = bridge.start.x + dx * t;
  const closestZ = bridge.start.z + dz * t;
  if (Math.hypot(x - closestX, z - closestZ) > bridge.width / 2 - margin) return null;

  return { t, height: bridgeDeckHeightAt(bridge, t) };
}

export function isOnBridgeDeck(x, z, margin = DECK_MARGIN) {
  return BRIDGES.some((bridge) => getBridgeSurface(bridge, x, z, margin) !== null);
}

// Deck height at a position, or null when the position is not on a bridge.
export function getBridgeDeckHeight(x, z, margin = DECK_MARGIN) {
  let best = null;

  for (const bridge of BRIDGES) {
    const surface = getBridgeSurface(bridge, x, z, margin);
    if (surface && (best === null || surface.height > best)) best = surface.height;
  }

  return best;
}

// Junction markers. Filled roads deserve a disc/ring so the seam between two
// ribbons does not show through as grass.
export function getRoadIntersections() {
  return [
    { x: 0, z: -180, name: "Highway / Town Spine", radius: 7 },
    { x: -240, z: -180, name: "Highway / West Beach Access", radius: 5 },
    { x: -120, z: -180, name: "Highway / Central Beach Access", radius: 5 },
    { x: 90, z: -180, name: "Highway / East Beach Access", radius: 5 },
    { x: 0, z: 0, name: "Town Square", radius: 16, roundabout: true },
    { x: 0, z: 140, name: "Town Spine / Maple Street", radius: 5 },
    { x: 0, z: 200, name: "Town Spine / Oak Street", radius: 5 },
    { x: 0, z: 260, name: "Town Spine / Palm Street", radius: 5 },
    { x: 0, z: 120, name: "Town Spine / Hill Road", radius: 5 },
    { x: 55, z: 140, name: "Maple / Church Cross", radius: 4 },
    { x: 55, z: 200, name: "Oak / Church Cross", radius: 4 },
    { x: 55, z: 260, name: "Palm / Church Cross", radius: 4 },
    // Milestone 2 junctions.
    { x: -260, z: -180, name: "Emergency Access / Coastal Highway", radius: 4 },
    { x: -255, z: -60, name: "Emergency Services Hub", radius: 5 },
    { x: 0, z: -60, name: "Emergency Link / Town Spine", radius: 4 },
    { x: 0, z: -120, name: "Commercial Loop / Town Spine South", radius: 4 },
    { x: 0, z: 60, name: "Commercial Loop / Town Spine North", radius: 4 },
    { x: 120, z: 0, name: "Commercial Loop / Market Street", radius: 4 },
    { x: -240, z: -200, name: "Beach Service / West Access", radius: 4 },
    { x: -120, z: -200, name: "Beach Service / Central Access", radius: 4 },
    { x: 90, z: -200, name: "Beach Service / East Access", radius: 4 },
    { x: 60, z: 200, name: "West Riverfront / Oak Street", radius: 4 },
    { x: 150, z: 0, name: "West Riverfront / Market Street", radius: 4 },
    { x: 232, z: -196, name: "East Riverfront / Harbour Road", radius: 4 },
    { x: -200, z: 212, name: "Hillside Spur / Hill Access", radius: 4 },
  ];
}

// Check whether a point sits on a road surface (used by Phase 6 collision and
// by the layout tests).
export function isOnRoad(x, z, road, tolerance = 2) {
  const points =
    road.waypoints ?? (road.start && road.end ? [road.start, road.end] : []);

  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const lengthSq = dx * dx + dz * dz;

    if (lengthSq === 0) {
      if (Math.hypot(x - a.x, z - a.z) <= tolerance) return true;
      continue;
    }

    const t = ((x - a.x) * dx + (z - a.z) * dz) / lengthSq;
    const clamped = t < 0 ? 0 : t > 1 ? 1 : t;
    const closestX = a.x + clamped * dx;
    const closestZ = a.z + clamped * dz;

    if (Math.hypot(x - closestX, z - closestZ) <= tolerance) return true;
  }

  return false;
}

export function isOnAnyRoad(x, z) {
  return ALL_ROADS.some((road) => isOnRoad(x, z, road, road.width / 2));
}

export { RIVER };
