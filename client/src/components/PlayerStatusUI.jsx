import { STATUS_COLORS, getPlayerStatus } from "../game/playerStatus.js";

// Placeholder until Aditya adds health/maxHealth to Player state.
const PLACEHOLDER_HEALTH = 100;
const PLACEHOLDER_MAX_HEALTH = 100;

export default function PlayerStatusUI({
  phase,
  scene,
  disasterState,
  isCovered = false,
  hasNearbyFire = false,
  holdingExtinguisher = false,
  health = PLACEHOLDER_HEALTH,
  maxHealth = PLACEHOLDER_MAX_HEALTH,
}) {
  const { level, label } = getPlayerStatus({
    phase,
    disasterState,
    isCovered,
    hasNearbyFire,
  });

  const isPlaceholderHealth =
    health === PLACEHOLDER_HEALTH && maxHealth === PLACEHOLDER_MAX_HEALTH;
  const safeMax = Math.max(1, maxHealth);
  const clampedHealth = Math.max(0, Math.min(safeMax, health));
  const healthPercent = Math.round((clampedHealth / safeMax) * 100);

  return (
    <div
      className={`player-status-hud is-${level}`}
      role="status"
      aria-label="Player status"
    >
      <div className="player-status-header">
        <span className="player-status-title">PLAYER STATUS</span>
        <span className="player-status-pill">
          <span
            className="player-status-dot"
            style={{ background: STATUS_COLORS[level] }}
          />
          {label}
        </span>
      </div>

      <div className="player-health-row">
        <span className="player-health-label">
          Health
          {isPlaceholderHealth && (
            <span
              className="player-placeholder-tag"
              title="Placeholder until Aditya wires player health"
            >
              DEMO
            </span>
          )}
        </span>
        <span className="player-health-value">
          {clampedHealth}/{safeMax}
        </span>
      </div>

      <div
        className="player-health-track"
        role="progressbar"
        aria-label="Player health (placeholder)"
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={clampedHealth}
      >
        <span
          className="player-health-fill"
          style={{ width: `${healthPercent}%` }}
        />
      </div>

      {scene === "classroom" && (isCovered || holdingExtinguisher) && (
        <div className="player-status-badges">
          {isCovered && (
            <span className="player-badge is-covered">COVERED</span>
          )}
          {holdingExtinguisher && (
            <span className="player-badge is-gear">EXTINGUISHER</span>
          )}
        </div>
      )}
    </div>
  );
}
