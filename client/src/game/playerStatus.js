// Shared player status levels and colors reused by both 3D StatusIndicator and 2D PlayerStatusUI.

export const STATUS_COLORS = Object.freeze({
  safe: "#22c55e",
  warning: "#f59e0b",
  danger: "#ef4444",
  neutral: "#64748b",
});

// Contract expected from Aditya's Player state once implemented.
export const DEFAULT_HEALTH = 100;
export const DEFAULT_MAX_HEALTH = 100;

/**
 * Maps current health/maxHealth to a severity tier for the health bar.
 */
export function getHealthLevel(health, maxHealth = DEFAULT_MAX_HEALTH) {
  const safeMax = Math.max(1, maxHealth);
  const ratio = Math.max(0, Math.min(1, health / safeMax));
  if (ratio > 0.5) return "healthy";
  if (ratio > 0.25) return "caution";
  return "critical";
}

/**
 * Computes the player's current safety status from real game state.
 */
export function getPlayerStatus({
  phase,
  disasterState,
  isCovered = false,
  hasNearbyFire = false,
  health = DEFAULT_HEALTH,
  maxHealth = DEFAULT_MAX_HEALTH,
  injuries = [],
}) {
  if (phase !== "playing") {
    return { level: "neutral", label: "STANDBY" };
  }
  const healthLevel = getHealthLevel(health, maxHealth);
  if (healthLevel === "critical") {
    return { level: "danger", label: "CRITICAL HEALTH" };
  }
  if (disasterState === "earthquake" && !isCovered) {
    return { level: "danger", label: "EXPOSED — TAKE COVER" };
  }
  if (hasNearbyFire) {
    return { level: "danger", label: "NEAR FIRE HAZARD" };
  }
  if (injuries.length > 0 || healthLevel === "caution") {
    return { level: "warning", label: "INJURED — SEEK SAFETY" };
  }
  if (disasterState === "earthquake" && isCovered) {
    return { level: "warning", label: "EARTHQUAKE — COVERED" };
  }
  return { level: "safe", label: "SAFE" };
}
