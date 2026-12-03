// Shared player status levels and colors reused by both 3D StatusIndicator and 2D PlayerStatusUI.

export const STATUS_COLORS = Object.freeze({
  safe: "#22c55e",
  warning: "#f59e0b",
  danger: "#ef4444",
  neutral: "#64748b",
});

/**
 * Computes the player's current safety status from real game state.
 */
export function getPlayerStatus({
  phase,
  disasterState,
  isCovered = false,
  hasNearbyFire = false,
}) {
  if (phase !== "playing") {
    return { level: "neutral", label: "STANDBY" };
  }
  if (disasterState === "earthquake" && !isCovered) {
    return { level: "danger", label: "EXPOSED — TAKE COVER" };
  }
  if (hasNearbyFire) {
    return { level: "danger", label: "NEAR FIRE HAZARD" };
  }
  if (disasterState === "earthquake" && isCovered) {
    return { level: "warning", label: "EARTHQUAKE — COVERED" };
  }
  return { level: "safe", label: "SAFE" };
}
