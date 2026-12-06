// Building damage system for Coastal District — M7 Disaster-Ready City Architecture.
// Tracks per-structural-part damage state for all catalogued buildings.
// Integrates with the existing hazardsRegistry and provides visual feedback.

import { CITY_BUILDINGS } from "./buildingCatalog.js";
import { hazardsRegistry } from "../game/hazards.js";

// Damage state per structural part: 0 = none, 1 = minor, 2 = major, 3 = destroyed
const DAMAGE_NONE = 0;
const DAMAGE_MINOR = 1;
const DAMAGE_MAJOR = 2;
const DAMAGE_DESTROYED = 3;

// Damage multipliers per part type (not used in this milestone; kept for future use)


// Damage tracking per building
const buildingDamage = new Map();

// Initialize damage tracking for all catalogued buildings
function initializeDamage() {
  for (const building of CITY_BUILDINGS) {
    const damage = {};
    if (building.structuralParts) {
      for (const part of building.structuralParts) {
        damage[part] = DAMAGE_NONE;
      }
    }
    buildingDamage.set(building.id, damage);
  }
}

// Get damage state for a building's structural part
function getDamage(buildingId, part) {
  const damage = buildingDamage.get(buildingId);
  return damage ? damage[part] : DAMAGE_NONE;
}

// Set damage state for a building's structural part
function setDamage(buildingId, part, state) {
  const damage = buildingDamage.get(buildingId);
  if (!damage) return false;

  // Clamp to valid range
  const clamped = Math.max(DAMAGE_NONE, Math.min(DAMAGE_DESTROYED, state));
  if (clamped !== damage[part]) {
    damage[part] = clamped;
    // Notify hazards registry
    hazardsRegistry.emitDamage?.(buildingId, part, clamped);
    return true;
  }
  return false;
}

// Apply earthquake damage to a building
function applyEarthquakeDamage(buildingId, intensity = 1.0) {
  const damage = buildingDamage.get(buildingId);
  if (!damage) return false;

  // Shake intensity determines which parts are affected
  const affectedParts = [];

  if (intensity >= 0.8) {
    // High intensity: affect foundation, walls, roof
    if (damage.foundation !== DAMAGE_DESTROYED) affectedParts.push("foundation");
    if (damage.walls !== DAMAGE_DESTROYED) affectedParts.push("walls");
    if (damage.roof !== DAMAGE_DESTROYED) affectedParts.push("roof");
  }

  if (intensity >= 0.5) {
    // Medium intensity: affect windows, door, signage
    if (damage.windows !== DAMAGE_DESTROYED) affectedParts.push("windows");
    if (damage.door !== DAMAGE_DESTROYED) affectedParts.push("door");
    if (damage.signage !== DAMAGE_DESTROYED) affectedParts.push("signage");
  }

  if (intensity >= 0.3) {
    // Low intensity: affect minor parts
    if (damage.equipment !== DAMAGE_DESTROYED) affectedParts.push("equipment");
    if (damage.containers !== DAMAGE_DESTROYED) affectedParts.push("containers");
  }

  // Apply damage to each affected part
  let anyDamageApplied = false;
  for (const part of affectedParts) {
    const current = damage[part];
    const newState = Math.min(DAMAGE_DESTROYED, current + Math.floor(intensity * 2));
    if (setDamage(buildingId, part, newState)) {
      anyDamageApplied = true;
    }
  }

  return anyDamageApplied;
}

// Apply fire damage to a building
function applyFireDamage(buildingId, intensity = 1.0) {
  const damage = buildingDamage.get(buildingId);
  if (!damage) return false;

  // Fire primarily affects: walls, roof, windows, door
  const fireAffected = ["walls", "roof", "windows", "door"];

  let anyDamageApplied = false;
  for (const part of fireAffected) {
    if (!damage[part]) continue;
    const current = damage[part];
    const newState = Math.min(DAMAGE_DESTROYED, current + Math.floor(intensity));
    if (setDamage(buildingId, part, newState)) {
      anyDamageApplied = true;
    }
  }

  return anyDamageApplied;
}

// Get total damage percentage for a building
function getTotalDamagePercentage(buildingId) {
  const damage = buildingDamage.get(buildingId);
  if (!damage || !damage.total) return 0;

  return damage.total / (damage.count * DAMAGE_DESTROYED) * 100;
}

// Reset all building damage (for new session)
function resetAllDamage() {
  buildingDamage.clear();
  initializeDamage();
  hazardsRegistry.particleSystem.reset();
}

// Subscribe to damage change events
function onDamageChange() {
  // Register a one-time hook; the hazardsRegistry will call this
  // when damage changes (via emitDamage). We'll wire this in App.jsx.
  return () => {};
}

// Initialize on module load
initializeDamage();

export {
  DAMAGE_NONE,
  DAMAGE_MINOR,
  DAMAGE_MAJOR,
  DAMAGE_DESTROYED,
  getDamage,
  setDamage,
  applyEarthquakeDamage,
  applyFireDamage,
  getTotalDamagePercentage,
  resetAllDamage,
  onDamageChange,
};