import { useEffect, useState } from "react";
import { getPlayerSummary } from "../services/api.js";
import { readSession } from "../site/services/authStorage.js";
import { formatDuration } from "../game/survivalScore.js";
import "./MissionModals.css";

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
}

export default function MissionResultsModal({
  missionCode,
  missionTitle,
  summary,
  elapsedSeconds,
  scoreReport,
  sessionId,
  onClose,
}) {
  const [auth] = useState(() => readSession());
  const [historyState, setHistoryState] = useState(() => ({
    status: auth?.token ? "loading" : "guest",
    data: null,
    error: "",
  }));

  useEffect(() => {
    if (!auth?.token) return undefined;
    let active = true;
    getPlayerSummary(auth.token)
      .then((data) => {
        if (active) setHistoryState({ status: "ready", data, error: "" });
      })
      .catch((err) => {
        if (active) {
          setHistoryState({
            status: "error",
            data: null,
            error: err.message || "Could not load saved session history.",
          });
        }
      });
    return () => {
      active = false;
    };
  }, [auth]);

  return (
    <div
      className="mission-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Mission results and history"
    >
      <div className="mission-modal">
        <div className="mission-modal-head">
          <div>
            <span className="mission-modal-eyebrow">
              MISSION {missionCode} RESULTS
            </span>
            <h2>{missionTitle}</h2>
            <p className="mission-modal-sub">
              Current run breakdown{sessionId ? " · synced to session" : " · local run"}
            </p>
          </div>
          <button
            type="button"
            className="mission-modal-close"
            onClick={onClose}
          >
            Close
          </button>
        </div>

        <div className="mission-stats-grid">
          <div className="mission-stat-box">
            <span>Progress</span>
            <strong>{summary.progress}%</strong>
          </div>
          <div className="mission-stat-box">
            <span>Elapsed</span>
            <strong>{formatDuration(elapsedSeconds)}</strong>
          </div>
          <div className="mission-stat-box">
            <span>Score</span>
            <strong>
              {scoreReport
                ? `${scoreReport.totalScore}/${scoreReport.maxTrackedScore}`
                : "—"}
            </strong>
          </div>
        </div>

        {scoreReport && (
          <div className="score-breakdown">
            <h3>Tracked Survival Breakdown</h3>
            {scoreReport.breakdown.map((item) => (
              <div key={item.id} className="score-row">
                <div className="score-row-label">
                  <strong>{item.label}</strong>
                  <small>{item.detail}</small>
                </div>
                <span className="score-row-points">
                  {item.points}/{item.maxPoints} pts
                </span>
              </div>
            ))}
            {scoreReport.unmeasured.map((item) => (
              <div key={item.id} className="score-row is-unmeasured">
                <div className="score-row-label">
                  <strong>{item.label}</strong>
                </div>
                <span className="score-row-points">{item.note}</span>
              </div>
            ))}
          </div>
        )}

        <div className="score-breakdown">
          <h3>Saved Session History (Read-Only)</h3>

          {historyState.status === "guest" && (
            <>
              <p className="mission-modal-sub">
                Playing as guest — the backend only stores session history for signed-in accounts.
              </p>
              <a className="results-link" href="/login">
                Sign in to view saved history →
              </a>
            </>
          )}

          {historyState.status === "loading" && (
            <p className="mission-modal-sub">Loading your session history…</p>
          )}

          {historyState.status === "error" && (
            <p className="mission-modal-sub" role="alert">
              {historyState.error}
            </p>
          )}

          {historyState.status === "ready" && historyState.data && (
            <>
              <p className="mission-modal-sub">
                {historyState.data.stats.completedSessions} completed of{" "}
                {historyState.data.stats.totalSessions} total sessions ·{" "}
                {historyState.data.stats.zonesDiscovered} zone discoveries
              </p>
              {historyState.data.recentActivity.length > 0 ? (
                <ul className="results-history-list">
                  {historyState.data.recentActivity.slice(0, 5).map((item) => (
                    <li key={item.sessionId} className="results-history-item">
                      <div>
                        <strong>{item.mission?.title || "Mission"}</strong>
                        <span className="results-history-meta">
                          {item.status} · {item.progress}% · {formatDate(item.startedAt)}
                        </span>
                      </div>
                      <span>{item.mission?.code || "—"}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mission-modal-sub">No saved sessions yet.</p>
              )}
              <a className="results-link" href="/dashboard">
                Open full dashboard →
              </a>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
