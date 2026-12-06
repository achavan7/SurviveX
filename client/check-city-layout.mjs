#!/usr/bin/env node
// Milestone 1 layout coherence check — pure data, no browser/WebGL.
//
// Run:
//   cd client && node check-city-layout.mjs
//
// The check is intentionally conservative: it verifies the plan is
// geographically coherent against terrain.js/roads.js, not that the whole city
// has been built. Planned roads are checked by sampling their waypoints.

import assert from "node:assert/strict";

import {
  DISTRICTS,
  LANDMARKS,
  ROAD_PLAN,
  ALL_PLANNED_ROADS,
  EVACUATION_ROUTES,
  EMERGENCY_RESPONSE_ROUTES,
  getDistrictAt,
  isInDistrict,
} from "./src/scenes/CoastalDistrict/cityLayout.js";
import {
  ALL_ROADS,
  BRIDGES,
  EXISTING_ROADS,
  PLANNED_ROADS,
  isOnAnyRoad,
  isOnBridgeDeck,
} from "./src/scenes/CoastalDistrict/roads.js";
import { isWalkable } from "./src/scenes/CoastalDistrict/coastalBounds.js";
import { getTerrainHeight } from "./src/scenes/CoastalDistrict/terrain.js";

let checks = 0;
function ok(name, cond) {
  checks += 1;
  assert.ok(cond, name);
  console.log(`ok  ${name}`);
}

function rectArea(b) {
  return (b.maxX - b.minX) * (b.maxZ - b.minZ);
}

function rectsOverlap(a, b) {
  return a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;
}

function samplePolyline(points, step = 8) {
  const samples = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const a = points[i];
    const b = points[i + 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const length = Math.hypot(dx, dz) || 1;
    const count = Math.max(1, Math.ceil(length / step));
    for (let j = 0; j <= count; j += 1) {
      const t = j / count;
      samples.push({ x: a.x + dx * t, z: a.z + dz * t });
    }
  }
  return samples;
}

// 1. Seven districts exist, IDs are unique, and every district is populated.
ok("has 7 districts", DISTRICTS.length === 7);
const ids = DISTRICTS.map((d) => d.id);
ok("district ids are unique", new Set(ids).size === ids.length);
for (const district of DISTRICTS) {
  ok(
    `${district.id} has at least one landmark`,
    LANDMARKS.some((landmark) => landmark.districtId === district.id)
  );
}
const landmarkIds = LANDMARKS.map((landmark) => landmark.id);
ok("landmark ids are unique", new Set(landmarkIds).size === landmarkIds.length);

// 2. Rectangle districts do not overlap; river corridor may cross them.
const rects = DISTRICTS.filter((d) => d.shape === "rectangle");
for (let i = 0; i < rects.length; i += 1) {
  for (let j = i + 1; j < rects.length; j += 1) {
    ok(
      `rectangles do not overlap: ${rects[i].id}/${rects[j].id}`,
      !rectsOverlap(rects[i].bounds, rects[j].bounds)
    );
  }
}
ok(
  "district rectangles cover meaningful area (>120k m^2)",
  rects.reduce((sum, d) => sum + rectArea(d.bounds), 0) > 120000
);

// 3. Existing landmarks sit in the right district and on sane terrain.
for (const landmark of LANDMARKS.filter((l) => l.status === "existing")) {
  const district = getDistrictAt(landmark.position.x, landmark.position.z);
  ok(
    `existing landmark ${landmark.id} maps to ${landmark.districtId}`,
    district?.id === landmark.districtId
  );
  if (landmark.kind !== "water") {
    const h = getTerrainHeight(landmark.position.x, landmark.position.z);
    ok(`existing landmark ${landmark.id} is not deep underwater`, h > -5);
  }
}

// 4. Planned landmarks are inside their own district bounds (not every
//    geographic crossing) and on walkable/buildable terrain.
for (const landmark of LANDMARKS.filter((l) => l.status === "planned")) {
  const target = DISTRICTS.find((d) => d.id === landmark.districtId);
  ok(
    `planned landmark ${landmark.id} is inside ${landmark.districtId}`,
    Boolean(target) && isInDistrict(target, landmark.position.x, landmark.position.z)
  );
  const h = getTerrainHeight(landmark.position.x, landmark.position.z);
  ok(
    `planned landmark ${landmark.id} is on land or low hill (${h.toFixed(1)}m)`,
    h > 0 && h < 100
  );
}

// 5. The original road network is preserved, the planned network is live, and
//    bridges are still on bridges.
ok("original road network is present", EXISTING_ROADS.length === 14);
ok("two bridges exist", BRIDGES.length === 2);
ok(
  "original network totals 16 surfaces",
  EXISTING_ROADS.length + BRIDGES.length === 16
);
ok("planned road network is present", PLANNED_ROADS.length === 10);
ok(
  "all planned roads are in the rendered network",
  PLANNED_ROADS.every((road) => ALL_ROADS.includes(road))
);
for (const bridge of BRIDGES) {
  const mid = {
    x: (bridge.start.x + bridge.end.x) / 2,
    z: (bridge.start.z + bridge.end.z) / 2,
  };
  ok(`${bridge.name} midpoint is on bridge deck`, isOnBridgeDeck(mid.x, mid.z));
}

// 6. Planned roads have waypoints, are walkable (bridge decks allowed), reach
//    every district they claim to connect, and stay mostly inside the city.
//    Connector roads may cross the small deliberate gaps between districts.
for (const road of ALL_PLANNED_ROADS) {
  ok(`${road.id} has >=2 waypoints`, Array.isArray(road.waypoints) && road.waypoints.length >= 2);
  const samples = samplePolyline(road.waypoints, 10);
  const mappedDistricts = new Set(
    samples.map((p) => getDistrictAt(p.x, p.z)?.id).filter(Boolean)
  );
  const offGround = samples.filter(
    (p) => !isWalkable(p.x, p.z) && !isOnBridgeDeck(p.x, p.z, 3)
  );
  ok(`${road.id} avoids water and impassable ground`, offGround.length === 0);
  ok(
    `${road.id} is mostly inside mapped districts`,
    mappedDistricts.size > 0 &&
      samples.filter((p) => getDistrictAt(p.x, p.z)).length / samples.length >= 0.5
  );
  for (const districtId of road.connects) {
    ok(`${road.id} reaches ${districtId}`, mappedDistricts.has(districtId));
  }
}

// 7. Evacuation routes reach the shelter and stay on the existing walkable
//    road/bridge network. The final off-road step onto the shelter pad is
//    checked separately by the endpoint assertion.
for (const route of EVACUATION_ROUTES) {
  ok(`${route.id} has waypoints`, route.waypoints.length >= 3);
  ok(
    `${route.id} starts in ${route.from}`,
    getDistrictAt(route.waypoints[0].x, route.waypoints[0].z)?.id === route.from
  );
  const last = route.waypoints[route.waypoints.length - 1];
  ok(`${route.id} ends at shelter`, Math.hypot(last.x + 290, last.z - 290) < 5);
  let offRoute = 0;
  for (const p of samplePolyline(route.waypoints.slice(0, -1), 12)) {
    const walkable = isWalkable(p.x, p.z) || isOnBridgeDeck(p.x, p.z, 3);
    const onRoad = isOnAnyRoad(p.x, p.z) || isOnBridgeDeck(p.x, p.z, 3);
    if (!walkable || !onRoad) offRoute += 1;
  }
  ok(`${route.id} remains on walkable road/bridge`, offRoute === 0);
}

// 8. Emergency response routes link the right service district to the incident
//    district and stay on the expanded road/bridge network.
for (const route of EMERGENCY_RESPONSE_ROUTES) {
  ok(`${route.id} has waypoints`, route.waypoints.length >= 3);
  ok(
    `${route.id} starts in ${route.from}`,
    getDistrictAt(route.waypoints[0].x, route.waypoints[0].z)?.id === route.from
  );
  const last = route.waypoints[route.waypoints.length - 1];
  ok(
    `${route.id} ends in ${route.to}`,
    getDistrictAt(last.x, last.z)?.id === route.to
  );
  let offRoute = 0;
  for (const p of samplePolyline(route.waypoints, 12)) {
    const walkable = isWalkable(p.x, p.z) || isOnBridgeDeck(p.x, p.z, 3);
    const onRoad = isOnAnyRoad(p.x, p.z) || isOnBridgeDeck(p.x, p.z, 3);
    if (!walkable || !onRoad) offRoute += 1;
  }
  ok(`${route.id} remains on walkable road/bridge`, offRoute === 0);
}

// 9. Road plan exposes existing + planned groups.
ok("road plan has primary group", Array.isArray(ROAD_PLAN.primary));
ok("road plan has bridges", Array.isArray(ROAD_PLAN.bridges));
ok(
  "planned roads are listed",
  ROAD_PLAN.secondary.length + ROAD_PLAN.residential.filter((r) => r.status === "planned").length > 0
);
const plannedRoadIds = ALL_PLANNED_ROADS.map((road) => road.id);
ok("planned road ids are unique", new Set(plannedRoadIds).size === plannedRoadIds.length);
const routeIds = [...EVACUATION_ROUTES, ...EMERGENCY_RESPONSE_ROUTES].map((route) => route.id);
ok("route ids are unique", new Set(routeIds).size === routeIds.length);

console.log(`\nCITY LAYOUT OK — ${checks} checks passed`);
