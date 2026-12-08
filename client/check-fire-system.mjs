// Fire Hazard System verification checks.
//
//   node check-fire-system.mjs
//
// Run from the client/ directory.

import assert from "node:assert/strict";
import * as THREE from "three";
import { HazardsRegistry } from "./src/game/hazards.js";
import {
  FIRE_STATES,
  FireSpreadController,
  calculateProximityFactor,
  calculateSpreadProbability,
  canSpreadTo,
  computeSpreadPosition,
  getFireState,
  getParticleProfileForIntensity,
} from "./src/game/fireSpread.js";
import { computeSmokeVisibility } from "./src/game/smokeVisibility.js";
import { normalizeDisasterAlert } from "./src/game/disasterAdapter.js";
import { resolveActionPrompt } from "./src/game/actionPrompts.js";
import { EMERGENCY_PROPS, ROOM_BOUNDS } from "./src/scenes/classroomLayout.js";
import { multiplayerClient } from "./src/services/multiplayer.js";

let checks = 0;
function check(name, condition, detail = "") {
  checks++;
  assert.ok(condition, `${name}${detail ? ` — ${detail}` : ""}`);
}

// ---------------------------------------------------------------------------
// 1. Fire states & proximity math
// ---------------------------------------------------------------------------
check("intensity 0 is extinguished", getFireState(0) === FIRE_STATES.EXTINGUISHED);
check("intensity 0.2 is smoldering", getFireState(0.2) === FIRE_STATES.SMOLDERING);
check("intensity 0.5 is active", getFireState(0.5) === FIRE_STATES.ACTIVE);
check("intensity 0.85 is spreading", getFireState(0.85) === FIRE_STATES.SPREADING);

check(
  "proximity factor is 1 at zero distance",
  calculateProximityFactor({ x: 2, z: 3 }, { x: 2, z: 3 }, 6) === 1
);
check(
  "proximity factor is 0 beyond maxRadius",
  calculateProximityFactor({ x: 0, z: 0 }, { x: 10, z: 0 }, 6) === 0
);

// ---------------------------------------------------------------------------
// 2. Spread bounds, separation, and probability
// ---------------------------------------------------------------------------
const bounds = { minX: -8, maxX: 8, minZ: -8, maxZ: 27 };
const origin = { x: 6, y: 0, z: 15 };
const windPos = computeSpreadPosition(origin, {
  minDistance: 2,
  maxDistance: 2,
  wind: { x: 1, z: 0 },
  bounds,
  randomFn: () => 0.5,
});
check("spread position stays within X bounds", windPos.x >= bounds.minX && windPos.x <= bounds.maxX);
check("spread position stays within Z bounds", windPos.z >= bounds.minZ && windPos.z <= bounds.maxZ);

const registry = new HazardsRegistry();
const root = registry.addHazard("fire-root", new THREE.Vector3(2, 0, 14), {
  maxSpreadZones: 2,
  baseIntensity: 0.9,
});
root.intensity = 0.9;

check(
  "canSpreadTo rejects overlapping positions",
  !canSpreadTo({ x: 2.3, z: 14.2 }, registry.getAllActiveHazards(), { minSeparation: 1.5, bounds })
);
check(
  "canSpreadTo accepts sufficiently separated in-bounds positions",
  canSpreadTo({ x: 4.5, z: 14.2 }, registry.getAllActiveHazards(), { minSeparation: 1.5, bounds })
);

root.intensity = 0.2;
check(
  "smoldering fire below threshold has 0 spread probability",
  calculateSpreadProbability(root, 0.1) === 0
);
root.intensity = 0.9;
check(
  "spreading fire above threshold has positive spread probability",
  calculateSpreadProbability(root, 0.1) > 0
);

// ---------------------------------------------------------------------------
// 3. FireSpreadController propagation, dampening, and server event sync
// ---------------------------------------------------------------------------
const spreadEvents = [];
const controller = new FireSpreadController({
  registry,
  config: { spreadCooldown: 0.05, spreadRate: 20, bounds },
  onSpread: (child, parent) => spreadEvents.push({ child: child.id, parent: parent.id }),
});

controller.registerHazard(root, { cooldownRemaining: 0 });
controller.dampenHazard("fire-root", 1.0);
const whileDampened = controller.update(0.1, { randomFn: () => 0.01 });
check("dampened fire does not spread", whileDampened.length === 0);

// Advance past dampening window (1.0s)
for (let i = 0; i < 12; i++) {
  controller.update(0.1, { randomFn: () => 0.01 });
}
check("undampened fire spreads to new hazard zones", spreadEvents.length >= 1);
check("root marked as spread", root.isSpread === true);
check("registry contains spread child", registry.getAllActiveHazards().length >= 2);

// Server events: FIRE_START, FIRE_SPREAD, FIRE_OUT, FIRE_CLEARED
controller.handleServerEvent({
  type: "FIRE_START",
  fireId: "server-fire-1",
  position: { x: -2, y: 0, z: 12 },
  intensity: 0.75,
});
const serverFire = registry.getHazard("server-fire-1");
check("FIRE_START registers fire in shared registry", Boolean(serverFire && serverFire.active));

const serverSpread = controller.handleServerEvent({
  type: "FIRE_SPREAD",
  fireId: "server-fire-1",
  newPosition: { x: -4, z: 13 },
});
check("FIRE_SPREAD spawns child fire from server position", Boolean(serverSpread && serverSpread.active));

controller.handleServerEvent({ type: "FIRE_CLEARED", fireId: "server-fire-1" });
check("FIRE_CLEARED extinguishes root server fire", !serverFire.active);
check("FIRE_CLEARED extinguishes child spread fire", !serverSpread.active);

// ---------------------------------------------------------------------------
// 4. ParticleSystem intensity integration profile
// ---------------------------------------------------------------------------
const offProfile = getParticleProfileForIntensity(0);
const lowProfile = getParticleProfileForIntensity(0.15);
const midProfile = getParticleProfileForIntensity(0.55);
const highProfile = getParticleProfileForIntensity(0.95);

check("extinguished fire emits zero smoke & embers", offProfile.smokeRate === 0 && offProfile.emberRate === 0);
check("smoldering fire emits smoke without heavy embers", lowProfile.smokeRate > 0 && lowProfile.emberRate === 0);
check("active fire emits embers and faster smoke", midProfile.emberRate > 0 && midProfile.smokeRate > lowProfile.smokeRate);
check(
  "spreading fire scales smoke rate, scale, and ember speed up",
  highProfile.smokeRate > midProfile.smokeRate &&
    highProfile.smokeScale > midProfile.smokeScale &&
    highProfile.emberSpeed > midProfile.emberSpeed
);

// ---------------------------------------------------------------------------
// 5. Classroom fire placement, trigger zone, and smoke visibility integration
// ---------------------------------------------------------------------------
const extinguisher = EMERGENCY_PROPS.find((p) => p.type === "fire-extinguisher");
check("classroom extinguisher exists", Boolean(extinguisher));
const hallwayFirePos = { x: 6.5, y: 0, z: 15 };
const distToExtinguisher = Math.hypot(
  extinguisher.position[0] - hallwayFirePos.x,
  extinguisher.position[2] - hallwayFirePos.z
);
check(
  "hallway fire sits inside room bounds and within extinguisher interaction range (2.5m)",
  hallwayFirePos.x >= ROOM_BOUNDS.minX &&
    hallwayFirePos.x <= ROOM_BOUNDS.maxX &&
    hallwayFirePos.z >= ROOM_BOUNDS.minZ &&
    hallwayFirePos.z <= ROOM_BOUNDS.maxZ &&
    distToExtinguisher <= 2.5
);

const visRegistry = new HazardsRegistry();
const visFire = visRegistry.addHazard("fire-hallway", new THREE.Vector3(6.5, 0, 15));
visFire.intensity = 0.8;
const nearVis = computeSmokeVisibility(
  { x: 6.5, z: 15 },
  visRegistry.getAllActiveHazards()
);
visFire.extinguish(999);
const clearedVis = computeSmokeVisibility(
  { x: 6.5, z: 15 },
  visRegistry.getAllActiveHazards()
);
check("active fire reduces smoke visibility near hallway", nearVis < 30);
check("extinguishing fire restores 100% visibility", clearedVis === 100);

// ---------------------------------------------------------------------------
// 6. Multiplayer client disaster event subscription
// ---------------------------------------------------------------------------
const receivedEvents = [];
const unsub = multiplayerClient.onDisasterEvent((ev) => receivedEvents.push(ev));
multiplayerClient.emitDisasterEvent({
  messageType: "disasterEvent",
  type: "FIRE_START",
  fireId: "mp-fire-1",
  position: { x: 4, y: 0, z: 14 },
  intensity: 0.7,
});
check("multiplayerClient notifies subscribers of disasterEvent", receivedEvents.length === 1);
unsub();
multiplayerClient.emitDisasterEvent({
  messageType: "disasterEvent",
  type: "FIRE_OUT",
  fireId: "mp-fire-1",
});
check("unsubscribe stops further disasterEvent notifications", receivedEvents.length === 1);

// ---------------------------------------------------------------------------
// 7. Integration with disasterAdapter & actionPrompts on origin/main
// ---------------------------------------------------------------------------
const fireAlertFromServer = normalizeDisasterAlert({
  messageType: "disasterStart",
  type: "fire",
  startTime: 1000,
  duration: 30000,
});
check(
  "disasterStart fire payload normalizes to an active EmergencyAlert with countdown",
  fireAlertFromServer?.active &&
    fireAlertFromServer.type === "fire" &&
    fireAlertFromServer.endsAt === 31000
);

const fireStartAlert = normalizeDisasterAlert(receivedEvents[0]);
check(
  "FIRE_START disasterEvent normalizes to a fire EmergencyAlert",
  fireStartAlert?.active && fireStartAlert.type === "fire"
);

const promptNearExtinguisher = resolveActionPrompt({
  phase: "playing",
  scene: "classroom",
  playerPos: { x: 7.5, y: 0, z: 15 },
  activeHazards: [
    {
      id: "fire-hallway",
      active: true,
      intensity: 0.8,
      position: new THREE.Vector3(6.5, 0, 15),
    },
  ],
  emergencyProps: EMERGENCY_PROPS,
  activeProp: extinguisher,
  extinguisherAmmo: 100,
});
check(
  "holding extinguisher near hallway fire shows Extinguish Fire [F] prompt",
  promptNearExtinguisher.actionPrompt?.text === "Extinguish Fire" &&
    promptNearExtinguisher.actionPrompt?.keyLabel === "F"
);

console.log(`✓ Fire system checks passed (${checks} checks)`);
