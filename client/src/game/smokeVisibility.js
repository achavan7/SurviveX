// Pure visibility calculation based on nearest active fire intensity and distance.

export const DEFAULT_SMOKE_RANGE = 12;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Computes visibility (0-100%) from the nearest active fire hazard's intensity
 * and the player's XZ distance to it.
 */
export function computeSmokeVisibility(
  playerPos,
  hazards,
  maxRange = DEFAULT_SMOKE_RANGE
) {
  if (!playerPos || !Array.isArray(hazards) || hazards.length === 0 || maxRange <= 0) {
    return 100;
  }

  let nearestHazard = null;
  let nearestDistSq = maxRange * maxRange;

  for (const hazard of hazards) {
    if (!hazard || !hazard.active || !(hazard.intensity > 0) || !hazard.position) {
      continue;
    }
    const dx = playerPos.x - hazard.position.x;
    const dz = playerPos.z - hazard.position.z;
    const distSq = dx * dx + dz * dz;
    if (distSq < nearestDistSq) {
      nearestDistSq = distSq;
      nearestHazard = hazard;
    }
  }

  if (!nearestHazard) return 100;

  const distance = Math.sqrt(nearestDistSq);
  const proximity = 1 - distance / maxRange;
  const intensity = clamp(nearestHazard.intensity, 0, 1);
  const visibility = (1 - intensity * proximity) * 100;

  return Math.round(clamp(visibility, 0, 100));
}

/**
 * Maps a 0-100 visibility percentage to a UI severity level.
 */
export function getVisibilityLevel(visibility) {
  if (visibility >= 70) return "good";
  if (visibility >= 35) return "warn";
  return "danger";
}
