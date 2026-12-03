// Pure prompt resolution for ActionPrompt.jsx — no React state or Three.js allocations.

const FIRE_PROMPT_RANGE = 2.5;
const PROP_PICKUP_RANGE = 1.8; // Matches Player.jsx pickup range
const HELP_PLAYER_RANGE = 2.5;

function readPos(pos) {
  if (!pos) return null;
  if (Array.isArray(pos)) {
    return { x: pos[0] ?? 0, y: pos[1] ?? 0, z: pos[2] ?? 0 };
  }
  return { x: pos.x ?? 0, y: pos.y ?? 0, z: pos.z ?? 0 };
}

function distSqXZ(a, b) {
  const pa = readPos(a);
  const pb = readPos(b);
  if (!pa || !pb) return Infinity;
  const dx = pa.x - pb.x;
  const dz = pa.z - pb.z;
  return dx * dx + dz * dz;
}

/**
 * Compares two actionPrompt objects by value (including coordinates) so
 * React state updates only happen when the visible prompt actually changes.
 */
export function sameActionPrompt(a, b) {
  if (a === b) return true;
  if (!a || !b) return false;
  if (
    a.text !== b.text ||
    a.keyLabel !== b.keyLabel ||
    a.variant !== b.variant ||
    a.color !== b.color
  ) {
    return false;
  }
  const pa = readPos(a.position);
  const pb = readPos(b.position);
  if (!pa || !pb) return pa === pb;
  return pa.x === pb.x && pa.y === pb.y && pa.z === pb.z;
}

/**
 * Picks the highest-priority contextual prompt for the player's current state.
 */
export function resolveActionPrompt({
  phase,
  scene,
  playerPos,
  activeHazards = [],
  emergencyProps = [],
  activeProp = null,
  extinguisherAmmo = 100,
  disasterState = "none",
  isCovered = false,
  nearDeskPos = null,
  remotePlayers = {},
}) {
  if (phase !== "playing" || scene !== "classroom" || !playerPos) {
    return { activeHazard: null, actionPrompt: null };
  }

  let nearestHazard = null;
  let nearestHazardDistSq = FIRE_PROMPT_RANGE * FIRE_PROMPT_RANGE;
  for (const hazard of activeHazards) {
    if (!hazard || !hazard.active || !(hazard.intensity > 0)) continue;
    const dSq = distSqXZ(playerPos, hazard.position);
    if (dSq < nearestHazardDistSq) {
      nearestHazardDistSq = dSq;
      nearestHazard = hazard;
    }
  }

  let nearestProp = null;
  let nearestPropDistSq = PROP_PICKUP_RANGE * PROP_PICKUP_RANGE;
  for (const prop of emergencyProps) {
    if (!prop) continue;
    const dSq = distSqXZ(playerPos, prop.position);
    if (dSq < nearestPropDistSq) {
      nearestPropDistSq = dSq;
      nearestProp = prop;
    }
  }

  const holdingExtinguisher = activeProp?.type === "fire-extinguisher";

  // 1. Earthquake safety: prompt to take cover when near a desk and not yet covered.
  if (disasterState === "earthquake" && !isCovered && nearDeskPos) {
    return {
      activeHazard: nearestHazard,
      actionPrompt: {
        text: "Take Cover",
        keyLabel: "C",
        variant: "cover",
        position: nearDeskPos,
      },
    };
  }

  // 2. Fire & extinguisher interactions.
  if (nearestHazard) {
    if (holdingExtinguisher) {
      if (extinguisherAmmo <= 0) {
        return {
          activeHazard: nearestHazard,
          actionPrompt: {
            text: "Extinguisher empty",
            keyLabel: "",
            variant: "warning",
            position: nearestHazard.position,
          },
        };
      }
      return {
        activeHazard: nearestHazard,
        actionPrompt: {
          text: "Extinguish Fire",
          keyLabel: "F",
          variant: "extinguish",
          position: nearestHazard.position,
        },
      };
    }

    if (nearestProp) {
      return {
        activeHazard: nearestHazard,
        actionPrompt: {
          text: `Pick up ${nearestProp.label || "Item"}`,
          keyLabel: "F",
          variant: "pickup",
          position: nearestProp.position,
        },
      };
    }

    return {
      activeHazard: nearestHazard,
      actionPrompt: {
        text: "Get Fire Extinguisher",
        keyLabel: "",
        variant: "warning",
        position: nearestHazard.position,
      },
    };
  }

  // 3. Item pickup when standing near an unheld emergency prop (no active fire nearby).
  if (nearestProp && activeProp?.id !== nearestProp.id) {
    return {
      activeHazard: null,
      actionPrompt: {
        text: `Pick up ${nearestProp.label || "Item"}`,
        keyLabel: "F",
        variant: "pickup",
        position: nearestProp.position,
      },
    };
  }

  // 4. Help injured remote player (only when real injured/health state is provided by Aditya).
  if (remotePlayers && typeof remotePlayers === "object") {
    let nearestInjured = null;
    let nearestInjuredDistSq = HELP_PLAYER_RANGE * HELP_PLAYER_RANGE;
    for (const remote of Object.values(remotePlayers)) {
      if (!remote?.position) continue;
      const isInjured =
        Boolean(remote.injured) ||
        (typeof remote.health === "number" &&
          remote.health < (remote.maxHealth ?? 100));
      if (!isInjured) continue;

      const dSq = distSqXZ(playerPos, remote.position);
      if (dSq < nearestInjuredDistSq) {
        nearestInjuredDistSq = dSq;
        nearestInjured = remote;
      }
    }

    if (nearestInjured) {
      return {
        activeHazard: null,
        actionPrompt: {
          text: `Help ${nearestInjured.name || "Injured Player"}`,
          keyLabel: "H",
          variant: "help",
          position: nearestInjured.position,
        },
      };
    }
  }

  return { activeHazard: null, actionPrompt: null };
}
