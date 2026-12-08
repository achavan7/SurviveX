// Fire propagation logic for SurviveX.
//
// Operates on the shared `hazardsRegistry` (`hazards.js`) and translates server
// `fireEventController` broadcasts (`FIRE_START`, `FIRE_SPREAD`, `FIRE_OUT`,
// `FIRE_CLEARED`) into local hazard updates without duplicating state stores.

import * as THREE from "three";
import { hazardsRegistry } from "./hazards.js";
import { ROOM_BOUNDS } from "../scenes/classroomLayout.js";

export const FIRE_STATES = Object.freeze({
  EXTINGUISHED: "extinguished",
  SMOLDERING: "smoldering",
  ACTIVE: "active",
  SPREADING: "spreading",
});

export const DEFAULT_SPREAD_CONFIG = Object.freeze({
  minDistance: 1.6,
  maxDistance: 3.4,
  minSeparation: 1.5,
  spreadCooldown: 4.0,
  growthRate: 0.08,
  spreadRate: 0.35,
  spreadThreshold: 0.6,
  maxTotalHazards: 8,
  wind: Object.freeze({ x: 0.15, z: -0.1 }),
  bounds: Object.freeze({
    minX: ROOM_BOUNDS.minX + 0.8,
    maxX: ROOM_BOUNDS.maxX - 0.8,
    minZ: ROOM_BOUNDS.minZ + 0.8,
    maxZ: ROOM_BOUNDS.maxZ - 0.8,
  }),
});

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Maps a normalized fire intensity (0-1) to a discrete fire lifecycle state.
 */
export function getFireState(intensity) {
  if (!Number.isFinite(intensity) || intensity <= 0) {
    return FIRE_STATES.EXTINGUISHED;
  }
  if (intensity < 0.35) return FIRE_STATES.SMOLDERING;
  if (intensity < 0.75) return FIRE_STATES.ACTIVE;
  return FIRE_STATES.SPREADING;
}

/**
 * Computes particle emission and visual scaling parameters from fire intensity (0-1).
 */
export function getParticleProfileForIntensity(intensity) {
  if (!Number.isFinite(intensity) || intensity <= 0) {
    return {
      smokeRate: 0,
      emberRate: 0,
      smokeScale: 0,
      smokeOpacity: 0,
      riseSpeed: 0,
      emberSpeed: 0,
      spreadRadius: 0,
    };
  }

  const level = clamp(intensity, 0, 1);
  return {
    smokeRate: 2 + level * 18,
    emberRate: level < 0.2 ? 0 : level * 14,
    smokeScale: 0.18 + level * 0.42,
    smokeOpacity: 0.2 + level * 0.55,
    riseSpeed: 0.7 + level * 1.4,
    emberSpeed: 1.1 + level * 2.0,
    spreadRadius: 0.25 + level * 0.55,
  };
}

/**
 * Computes a 0-1 proximity factor in the XZ plane between two world positions.
 */
export function calculateProximityFactor(sourcePos, targetPos, maxRadius = 6) {
  if (!sourcePos || !targetPos || maxRadius <= 0) return 0;
  const dx = targetPos.x - sourcePos.x;
  const dz = targetPos.z - sourcePos.z;
  const distance = Math.hypot(dx, dz);
  return clamp(1 - distance / maxRadius, 0, 1);
}

/**
 * Computes per-step spread probability from intensity, wind, and deltaTime.
 */
export function calculateSpreadProbability(
  hazard,
  deltaTime,
  {
    spreadRate = DEFAULT_SPREAD_CONFIG.spreadRate,
    spreadThreshold = DEFAULT_SPREAD_CONFIG.spreadThreshold,
    wind = DEFAULT_SPREAD_CONFIG.wind,
  } = {}
) {
  if (!hazard || !hazard.active || deltaTime <= 0) return 0;
  if (hazard.intensity < spreadThreshold) return 0;

  const span = Math.max(0.05, 1 - spreadThreshold);
  const intensityFactor = clamp((hazard.intensity - spreadThreshold) / span, 0.15, 1);
  const windStrength = wind ? Math.hypot(wind.x || 0, wind.z || 0) : 0;
  const windMultiplier = 1 + windStrength * 0.5;

  return clamp(spreadRate * intensityFactor * windMultiplier * deltaTime, 0, 1);
}

/**
 * Clamps a position object to rectangular XZ bounds while preserving Y.
 */
export function clampPositionToBounds(position, bounds) {
  if (!position || !bounds) return position;
  return {
    x: clamp(position.x, bounds.minX, bounds.maxX),
    y: position.y ?? 0,
    z: clamp(position.z, bounds.minZ, bounds.maxZ),
  };
}

/**
 * Checks whether a candidate position lies within bounds and far enough from
 * existing active fires so flames do not stack on top of each other.
 */
export function canSpreadTo(
  position,
  existingHazards = [],
  {
    minSeparation = DEFAULT_SPREAD_CONFIG.minSeparation,
    bounds = DEFAULT_SPREAD_CONFIG.bounds,
  } = {}
) {
  if (!position || !Number.isFinite(position.x) || !Number.isFinite(position.z)) {
    return false;
  }

  if (bounds) {
    if (
      position.x < bounds.minX ||
      position.x > bounds.maxX ||
      position.z < bounds.minZ ||
      position.z > bounds.maxZ
    ) {
      return false;
    }
  }

  const minSepSq = minSeparation * minSeparation;
  for (const hazard of existingHazards) {
    if (!hazard?.active || !hazard.position) continue;
    const dx = position.x - hazard.position.x;
    const dz = position.z - hazard.position.z;
    if (dx * dx + dz * dz < minSepSq) {
      return false;
    }
  }

  return true;
}

/**
 * Computes a candidate spread position around `origin`, biased by `wind`.
 */
export function computeSpreadPosition(
  origin,
  {
    minDistance = DEFAULT_SPREAD_CONFIG.minDistance,
    maxDistance = DEFAULT_SPREAD_CONFIG.maxDistance,
    wind = DEFAULT_SPREAD_CONFIG.wind,
    bounds = DEFAULT_SPREAD_CONFIG.bounds,
    randomFn = Math.random,
  } = {}
) {
  const angle = randomFn() * Math.PI * 2;
  const distance = minDistance + randomFn() * Math.max(0, maxDistance - minDistance);
  const windX = (wind?.x || 0) * distance * 0.6;
  const windZ = (wind?.z || 0) * distance * 0.6;

  const candidate = {
    x: origin.x + Math.cos(angle) * distance + windX,
    y: origin.y ?? 0,
    z: origin.z + Math.sin(angle) * distance + windZ,
  };

  return bounds ? clampPositionToBounds(candidate, bounds) : candidate;
}

export class FireSpreadController {
  constructor({
    registry = hazardsRegistry,
    config = {},
    onSpread = null,
    onExtinguish = null,
  } = {}) {
    this.registry = registry;
    this.config = {
      ...DEFAULT_SPREAD_CONFIG,
      ...config,
      wind: { ...DEFAULT_SPREAD_CONFIG.wind, ...(config.wind || {}) },
      bounds:
        config.bounds === null
          ? null
          : { ...DEFAULT_SPREAD_CONFIG.bounds, ...(config.bounds || {}) },
    };
    this.onSpread = onSpread;
    this.onExtinguish = onExtinguish;

    this.metadata = new Map();
    this.elapsed = 0;
    this.totalSpawned = 0;
  }

  ensureMeta(hazard, overrides = {}) {
    let meta = this.metadata.get(hazard.id);
    if (!meta) {
      meta = {
        rootId: overrides.rootId ?? hazard.id,
        parentId: overrides.parentId ?? null,
        depth: overrides.depth ?? 0,
        spreadCount: 0,
        cooldownRemaining: overrides.cooldownRemaining ?? 1.0,
        spreadRate: overrides.spreadRate ?? this.config.spreadRate,
        dampenedUntil: 0,
      };
      this.metadata.set(hazard.id, meta);
    }
    return meta;
  }

  registerHazard(hazard, options = {}) {
    if (!hazard) return null;
    return this.ensureMeta(hazard, options);
  }

  /**
   * Temporarily suppresses fire growth and propagation after extinguisher use.
   */
  dampenHazard(hazardId, durationSeconds = 4.0) {
    const hazard = this.registry.getHazard(hazardId);
    if (!hazard) return false;
    const meta = this.ensureMeta(hazard);
    meta.dampenedUntil = Math.max(meta.dampenedUntil, this.elapsed + durationSeconds);
    return true;
  }

  isDampened(hazardId) {
    const meta = this.metadata.get(hazardId);
    return Boolean(meta && this.elapsed < meta.dampenedUntil);
  }

  /**
   * Advances fire intensity, dampening timers, and propagation by `deltaTime` seconds.
   */
  update(deltaTime, { randomFn = Math.random, onSpawn = null } = {}) {
    if (!Number.isFinite(deltaTime) || deltaTime <= 0) return [];
    const dt = Math.min(deltaTime, 0.1);
    this.elapsed += dt;

    const spawned = [];
    const activeHazards = this.registry.getAllActiveHazards();

    for (const hazard of activeHazards) {
      if (!hazard.active) continue;
      const meta = this.ensureMeta(hazard);
      const dampened = this.elapsed < meta.dampenedUntil;

      if (meta.cooldownRemaining > 0) {
        meta.cooldownRemaining = Math.max(0, meta.cooldownRemaining - dt);
      }

      if (!dampened && hazard.intensity < 1) {
        hazard.intensity = Math.min(1, hazard.intensity + this.config.growthRate * dt);
        hazard.updateSmokeState();
      }

      const maxSpreadZones = hazard.maxSpreadZones ?? 3;
      const totalActive = activeHazards.length + spawned.length;

      if (
        dampened ||
        meta.cooldownRemaining > 0 ||
        meta.spreadCount >= maxSpreadZones ||
        totalActive >= this.config.maxTotalHazards
      ) {
        continue;
      }

      const prob = calculateSpreadProbability(hazard, dt, {
        spreadRate: meta.spreadRate,
        spreadThreshold: this.config.spreadThreshold,
        wind: this.config.wind,
      });

      if (prob <= 0 || randomFn() >= prob) continue;

      const currentPool = [...activeHazards, ...spawned];
      let targetPos = null;
      for (let attempt = 0; attempt < 4; attempt++) {
        const candidate = computeSpreadPosition(hazard.position, {
          minDistance: this.config.minDistance,
          maxDistance: this.config.maxDistance,
          wind: this.config.wind,
          bounds: this.config.bounds,
          randomFn,
        });
        if (
          canSpreadTo(candidate, currentPool, {
            minSeparation: this.config.minSeparation,
            bounds: this.config.bounds,
          })
        ) {
          targetPos = candidate;
          break;
        }
      }

      if (!targetPos) continue;

      const child = this.spawnSpreadChild(hazard, meta, targetPos);
      if (child) {
        spawned.push(child);
        onSpawn?.(child, hazard);
      }
    }

    return spawned;
  }

  spawnSpreadChild(parentHazard, parentMeta, position, explicitId = null) {
    const childId =
      explicitId ?? `${parentMeta.rootId}-spread-${++this.totalSpawned}`;
    if (this.registry.getHazard(childId)) {
      return this.registry.getHazard(childId);
    }

    const childMaxSpread = Math.max(0, (parentHazard.maxSpreadZones ?? 3) - 1);
    const childIntensity = clamp(parentHazard.intensity * 0.65, 0.35, 0.9);
    const child = this.registry.addHazard(
      childId,
      new THREE.Vector3(position.x, position.y ?? 0, position.z),
      {
        maxSpreadZones: childMaxSpread,
        baseIntensity: childIntensity,
      }
    );
    child.intensity = childIntensity;
    child.updateSmokeState();

    parentHazard.isSpread = true;
    parentMeta.spreadCount += 1;
    parentMeta.cooldownRemaining = this.config.spreadCooldown;

    this.ensureMeta(child, {
      rootId: parentMeta.rootId,
      parentId: parentHazard.id,
      depth: parentMeta.depth + 1,
      cooldownRemaining: this.config.spreadCooldown,
      spreadRate: parentMeta.spreadRate * 0.85,
    });

    this.onSpread?.(child, parentHazard);
    return child;
  }

  /**
   * Synchronizes local hazards with server `fireEventController` / `disasterServer` events.
   */
  handleServerEvent(event) {
    if (!event || !event.type) return null;

    switch (event.type) {
      case "FIRE_START": {
        if (!event.fireId || !event.position) return null;
        let hazard = this.registry.getHazard(event.fireId);
        if (!hazard) {
          hazard = this.registry.addHazard(
            event.fireId,
            new THREE.Vector3(
              event.position.x,
              event.position.y ?? 0,
              event.position.z
            ),
            {
              baseIntensity: event.intensity ?? 0.7,
              maxSpreadZones: 3,
            }
          );
        }
        hazard.active = true;
        hazard.intensity = clamp(event.intensity ?? 0.7, 0.1, 1);
        hazard.updateSmokeState();
        this.ensureMeta(hazard, { rootId: event.fireId });
        return hazard;
      }

      case "FIRE_SPREAD": {
        if (!event.fireId || !event.newPosition) return null;
        const parent = this.registry.getHazard(event.fireId);
        if (!parent || !parent.active) return null;

        const parentMeta = this.ensureMeta(parent);
        const activeHazards = this.registry.getAllActiveHazards();
        if (activeHazards.length >= this.config.maxTotalHazards) return null;

        const clamped = this.config.bounds
          ? clampPositionToBounds(
              {
                x: event.newPosition.x,
                y: parent.position.y ?? 0,
                z: event.newPosition.z,
              },
              this.config.bounds
            )
          : {
              x: event.newPosition.x,
              y: parent.position.y ?? 0,
              z: event.newPosition.z,
            };

        if (
          !canSpreadTo(clamped, activeHazards, {
            minSeparation: this.config.minSeparation * 0.75,
            bounds: this.config.bounds,
          })
        ) {
          return null;
        }

        return this.spawnSpreadChild(parent, parentMeta, clamped);
      }

      case "FIRE_OUT":
      case "fireExtinguished": {
        if (!event.fireId) return null;
        const hazard = this.registry.getHazard(event.fireId);
        if (hazard && hazard.active) {
          hazard.extinguish(999);
          this.onExtinguish?.(event.fireId);
        }
        return hazard ?? null;
      }

      case "FIRE_CLEARED": {
        if (!event.fireId) return null;
        for (const [id, meta] of this.metadata.entries()) {
          if (id === event.fireId || meta.rootId === event.fireId) {
            const hazard = this.registry.getHazard(id);
            if (hazard && hazard.active) {
              hazard.extinguish(999);
            }
          }
        }
        this.onExtinguish?.(event.fireId);
        return null;
      }

      default:
        return null;
    }
  }

  getSnapshot() {
    const active = this.registry.getAllActiveHazards();
    let maxIntensity = 0;
    for (const hazard of active) {
      if (hazard.intensity > maxIntensity) maxIntensity = hazard.intensity;
    }
    return {
      activeCount: active.length,
      maxIntensity,
      state: getFireState(maxIntensity),
      totalSpreadCount: this.totalSpawned,
    };
  }

  reset({ clearSpreadChildren = false } = {}) {
    if (clearSpreadChildren) {
      for (const [id, meta] of this.metadata.entries()) {
        if (meta.parentId) {
          this.registry.removeHazard(id);
        }
      }
    }
    this.metadata.clear();
    this.elapsed = 0;
    this.totalSpawned = 0;
  }
}

export const fireSpreadController = new FireSpreadController({
  registry: hazardsRegistry,
});
