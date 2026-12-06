// Collision obstacles for the Coastal District — M6 Collision, Navigation and Movement Support.
//
// Generates axis-aligned bounding boxes for all buildings and large props so the
// CoastalPlayer can resolve movement against them. These are plain data objects
// with { minX, maxX, minZ, maxZ } (and optional padding) so they work with the
// existing resolveObstacle() helper from game/collision.js.

import { CITY_BUILDINGS } from "./buildingCatalog.js";
import { LANDMARKS } from "./cityLayout.js";

// Extra padding around building footprints so the player doesn't clip into walls.
const BUILDING_PADDING = 0.8;
const PLAYER_RADIUS = 0.45;

// Generate obstacle boxes from all building footprints.
export function getBuildingObstacles() {
  const obstacles = [];

  for (const building of CITY_BUILDINGS) {
    const bounds = building.footprintBounds;
    if (!bounds) continue;

    obstacles.push({
      id: building.id,
      type: "building",
      minX: bounds.minX - BUILDING_PADDING,
      maxX: bounds.maxX + BUILDING_PADDING,
      minZ: bounds.minZ - BUILDING_PADDING,
      maxZ: bounds.maxZ + BUILDING_PADDING,
    });
  }

  return obstacles;
}

// Generate obstacle boxes for large M4 environmental props (walls, piers, etc.)
// These are derived from known landmark positions and dimensions.
export function getPropObstacles() {
  const obstacles = [];

  // Residential compound walls (N/S/E/W boundaries around residential zone)
  const residentialWallPadding = 0.5;
  obstacles.push(
    // North wall
    { id: "residential-wall-n", type: "wall", minX: -140 - residentialWallPadding, maxX: -140 + residentialWallPadding, minZ: 100, maxZ: 300 },
    // South wall
    { id: "residential-wall-s", type: "wall", minX: 70 - residentialWallPadding, maxX: 70 + residentialWallPadding, minZ: 100, maxZ: 300 },
    // East wall
    { id: "residential-wall-e", type: "wall", minX: -140, maxX: 70, minZ: 100 - residentialWallPadding, maxZ: 100 + residentialWallPadding },
    // West wall
    { id: "residential-wall-w", type: "wall", minX: -140, maxX: 70, minZ: 300 - residentialWallPadding, maxZ: 300 + residentialWallPadding },
  );

  // Harbour dock pylons (approximate positions along quay)
  const quayX = 250;
  const quayZ = -221;
  for (let i = 0; i < 5; i++) {
    const pylonX = quayX + (i - 2) * 8;
    const pylonZ = quayZ + (i % 2) * 4 - 2;
    obstacles.push({
      id: `harbour-pylon-${i}`,
      type: "prop",
      minX: pylonX - 0.5,
      maxX: pylonX + 0.5,
      minZ: pylonZ - 0.5,
      maxZ: pylonZ + 0.5,
    });
  }

  // Viewpoint railings (plinths at viewpoints)
  const viewpointWest = LANDMARKS.find((l) => l.id === "viewpoint-west");
  if (viewpointWest) {
    const { x, z } = viewpointWest.position;
    obstacles.push({
      id: "viewpoint-west-railing",
      type: "prop",
      minX: x - 5,
      maxX: x + 5,
      minZ: z - 1,
      maxZ: z + 1,
    });
  }

  const viewpointEast = LANDMARKS.find((l) => l.id === "viewpoint-east");
  if (viewpointEast) {
    const { x, z } = viewpointEast.position;
    obstacles.push({
      id: "viewpoint-east-railing",
      type: "prop",
      minX: x - 4,
      maxX: x + 4,
      minZ: z - 1,
      maxZ: z + 1,
    });
  }

  return obstacles;
}

// Combined obstacle list for the coastal district.
export function getCoastalObstacles() {
  return [...getBuildingObstacles(), ...getPropObstacles()];
}

// Check if a position overlaps any obstacle.
export function isInsideObstacle(x, z, obstacle, radius = PLAYER_RADIUS) {
  const closestX = Math.max(obstacle.minX, Math.min(x, obstacle.maxX));
  const closestZ = Math.max(obstacle.minZ, Math.min(z, obstacle.maxZ));
  const dx = x - closestX;
  const dz = z - closestZ;
  return dx * dx + dz * dz < radius * radius;
}

// Check if a position is blocked by any obstacle.
export function isBlocked(x, z, radius = PLAYER_RADIUS) {
  const obstacles = getCoastalObstacles();
  for (const obstacle of obstacles) {
    if (isInsideObstacle(x, z, obstacle, radius)) {
      return true;
    }
  }
  return false;
}