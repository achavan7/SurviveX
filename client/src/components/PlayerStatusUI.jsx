import {
  DEFAULT_HEALTH,
  DEFAULT_MAX_HEALTH,
  STATUS_COLORS,
  getHealthLevel,
  getPlayerStatus,
} from "../game/playerStatus.js";

const EMPTY_INJURIES = [];

export default function PlayerStatusUI({
  phase,
  scene,
  disasterState,
  isCovered = false,
  hasNearbyFire = false,
  holdingExtinguisher = false,
  health,
  maxHealth,
  injuries,
}) {
  const isPlaceholderHealth = health === undefined;
  const isPlaceholderInjuries = injuries === undefined;

  const resolvedMax = Math.max(1, maxHealth ?? DEFAULT_MAX_HEALTH);
  const resolvedHealth = Math.max(
    0,
    Math.min(resolvedMax, health ?? DEFAULT_HEALTH)
  );
  const resolvedInjuries = Array.isArray(injuries) ? injuries : EMPTY_INJURIES;

  const { level, label } = getPlayerStatus({
    phase,
    disasterState,
    isCovered,
    hasNearbyFire,
    health: resolvedHealth,
    maxHealth: resolvedMax,
    injuries: resolvedInjuries,
  });

  const healthLevel = getHealthLevel(resolvedHealth, resolvedMax);
  const healthPercent = Math.round((resolvedHealth / resolvedMax) * 100);

  return (
    <div
      className={`player-status-hud is-${level}`}
      role="status"
      aria-label="Player health and status"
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
        <span className={`player-health-value is-${healthLevel}`}>
          {resolvedHealth}/{resolvedMax}
        </span>
      </div>

      <div
        className="player-health-track"
        role="progressbar"
        aria-label={
          isPlaceholderHealth ? "Player health (placeholder)" : "Player health"
        }
        aria-valuemin={0}
        aria-valuemax={resolvedMax}
        aria-valuenow={resolvedHealth}
      >
        <span
          className={`player-health-fill is-${healthLevel}`}
          style={{ width: `${healthPercent}%` }}
        />
      </div>

      <div className="player-injuries-row">
        <span className="player-injuries-label">
          Injuries
          {isPlaceholderInjuries && (
            <span
              className="player-placeholder-tag"
              title="Placeholder until Aditya wires player injuries[]"
            >
              DEMO
            </span>
          )}
        </span>
        {resolvedInjuries.length === 0 ? (
          <span className="player-injuries-none">None</span>
        ) : (
          <div className="player-injuries-list" role="alert">
            {resolvedInjuries.map((injury, index) => {
              const text =
                typeof injury === "string"
                  ? injury
                  : injury?.label || injury?.id || "Injury";
              const key =
                typeof injury === "string"
                  ? `${injury}-${index}`
                  : injury?.id || index;
              return (
                <span key={key} className="player-injury-badge">
                  {text}
                </span>
              );
            })}
          </div>
        )}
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
