const CONNECTION_META = {
  connected: { label: "CONNECTED", dotColor: "#22c55e", tone: "is-connected" },
  connecting: { label: "CONNECTING…", dotColor: "#f59e0b", tone: "is-connecting" },
  local: { label: "LOCAL MODE", dotColor: "#64748b", tone: "is-local" },
  idle: { label: "STANDBY", dotColor: "#64748b", tone: "is-idle" },
};

export default function MultiplayerStatusUI({
  status = "idle",
  remotePlayers = {},
}) {
  const meta = CONNECTION_META[status] || CONNECTION_META.idle;
  const otherCount = remotePlayers ? Object.keys(remotePlayers).length : 0;
  const totalPlayers = status === "connected" ? 1 + otherCount : 1;

  const playersSummary =
    status === "connected"
      ? `${totalPlayers} online (${otherCount} other${otherCount === 1 ? "" : "s"})`
      : status === "local"
        ? "1 (Solo)"
        : "1 (You)";

  return (
    <div
      className={`mp-status-hud ${meta.tone}`}
      role="status"
      aria-label="Multiplayer status"
    >
      <div className="mp-status-left">
        <span
          className="mp-status-dot"
          style={{ background: meta.dotColor }}
        />
        <span className="mp-status-label">ROOM: {meta.label}</span>
      </div>
      <span className="mp-status-count">{playersSummary}</span>
    </div>
  );
}
