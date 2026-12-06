import "./GameStatusState.css";

function normalizeSessionError(sessionError) {
  if (!sessionError) return null;
  if (typeof sessionError === "string") {
    return { type: "failed", message: sessionError };
  }
  return sessionError;
}

function getLoadingCopy({ phase, missionState }) {
  if (phase === "restoring") {
    return {
      title: "Restoring Your Session…",
      detail: "Checking your active mission progress with the server.",
    };
  }
  if (phase === "starting") {
    return {
      title: "Starting Mission…",
      detail: "Creating a session and connecting to the world.",
    };
  }
  if (missionState === "loading") {
    return {
      title: "Connecting to SurviveX…",
      detail: "Checking backend availability and loading mission briefing.",
    };
  }
  return null;
}

// Renders either:
// - variant="overlay": centered loading state during startup/restore/join
// - variant="inline": actionable offline / database / session error cards
export default function GameStatusState({
  variant = "inline",
  phase = "idle",
  missionState = "loading",
  backendStatus,
  sessionError,
  onRetryConnection,
  onStartMission,
  onDismissSessionError,
}) {
  if (variant === "overlay") {
    const loadingCopy = getLoadingCopy({ phase, missionState });
    if (!loadingCopy) return null;

    return (
      <div className="gstate-overlay" role="status" aria-live="polite">
        <div className="gstate-overlay-card">
          <span className="gstate-spinner" aria-hidden="true" />
          <div className="gstate-overlay-text">
            <strong>{loadingCopy.title}</strong>
            <p>{loadingCopy.detail}</p>
          </div>
        </div>
      </div>
    );
  }

  const parsedError = normalizeSessionError(sessionError);
  const showOfflineBanner =
    phase !== "playing" &&
    backendStatus &&
    !backendStatus.loading &&
    !backendStatus.connected;
  const showDegradedBanner =
    phase !== "playing" &&
    backendStatus &&
    !backendStatus.loading &&
    backendStatus.connected &&
    backendStatus.dbStatus &&
    backendStatus.dbStatus !== "connected";

  if (!showOfflineBanner && !showDegradedBanner && !parsedError) {
    return null;
  }

  return (
    <div className="gstate-stack">
      {showOfflineBanner && (
        <div className="gstate-banner is-offline" role="alert">
          <span className="gstate-badge">SERVER OFFLINE</span>
          <strong>Backend server unreachable</strong>
          <p>
            Start Mission needs the backend API to create and save classroom
            sessions.
          </p>
          {onRetryConnection && (
            <div className="gstate-actions">
              <button
                type="button"
                className="gstate-btn"
                onClick={onRetryConnection}
                disabled={backendStatus.loading}
              >
                {backendStatus.loading ? "Checking…" : "Retry Connection"}
              </button>
            </div>
          )}
        </div>
      )}

      {showDegradedBanner && (
        <div className="gstate-banner is-warning" role="status">
          <span className="gstate-badge">LIMITED MODE</span>
          <strong>Server database disconnected</strong>
          <p>{backendStatus.message || "API is running without database access."}</p>
          {onRetryConnection && (
            <div className="gstate-actions">
              <button
                type="button"
                className="gstate-btn"
                onClick={onRetryConnection}
              >
                Re-check Server
              </button>
            </div>
          )}
        </div>
      )}

      {parsedError && (
        <div className="gstate-banner is-error" role="alert">
          <span className="gstate-badge">
            {parsedError.type === "expired"
              ? "SESSION EXPIRED"
              : parsedError.type === "offline"
                ? "CONNECTION LOST"
                : "SESSION ERROR"}
          </span>
          <strong>
            {parsedError.type === "expired"
              ? "Previous session ended"
              : parsedError.type === "offline"
                ? "Could not reach server"
                : "Could not start mission"}
          </strong>
          <p>{parsedError.message}</p>
          <div className="gstate-actions">
            {parsedError.type === "offline" && onRetryConnection && (
              <button
                type="button"
                className="gstate-btn"
                onClick={onRetryConnection}
              >
                Retry Connection
              </button>
            )}
            {parsedError.type !== "offline" && onStartMission && (
              <button
                type="button"
                className="gstate-btn is-primary"
                onClick={onStartMission}
              >
                {parsedError.type === "expired"
                  ? "Start Fresh Session"
                  : "Try Again"}
              </button>
            )}
            {onDismissSessionError && (
              <button
                type="button"
                className="gstate-btn"
                onClick={onDismissSessionError}
              >
                Dismiss
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
