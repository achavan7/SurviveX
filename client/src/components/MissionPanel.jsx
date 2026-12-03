import { useEffect, useState } from "react";
import { COASTAL_MISSION } from "../game/coastalMission.js";
import { formatDuration } from "../game/survivalScore.js";
import GameStatusState from "./GameStatusState.jsx";
import "./MissionPanel.css";

export default function MissionPanel({
  scene,
  phase,
  mission,
  missionSource,
  missionState,
  backendStatus,
  sessionError,
  summary,
  coastalSummary,
  sessionStartMs = null,
  onStartMission,
  onRetryConnection,
  onDismissSessionError,
  onStartCoastalMission,
  onReturnToClassroom,
  onOpenResults,
  onOpenGuide,
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (phase !== "playing" || !sessionStartMs) return undefined;
    const timerId = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timerId);
  }, [phase, sessionStartMs]);

  const activeMission = scene === "coastal" ? COASTAL_MISSION : mission;
  const activeSummary = scene === "coastal" ? coastalSummary : summary;
  const objectiveText =
    (activeMission.objective || "").toUpperCase() || "EXPLORE THE ENVIRONMENT";
  const exploredIds = new Set(activeSummary.explored.map((z) => z.id));
  const allZones = [...activeSummary.explored, ...activeSummary.remaining];

  const elapsedSec =
    phase === "playing" && sessionStartMs
      ? Math.max(0, Math.floor((now - sessionStartMs) / 1000))
      : null;

  return (
    <section
      className="mission-card"
      title={
        missionSource === "backend" ? "Loaded from backend" : "Using local fallback"
      }
    >
      <div className="mission-card-top">
        <p className="eyebrow">
          MISSION {scene === "coastal" ? COASTAL_MISSION.code : mission.code || "001"}
        </p>
        <div className="mission-card-tools">
          {onOpenGuide && (
            <button
              type="button"
              className="mission-tool-btn"
              onClick={onOpenGuide}
            >
              Guide
            </button>
          )}
          {onOpenResults && (
            <button
              type="button"
              className="mission-tool-btn"
              onClick={onOpenResults}
            >
              Results
            </button>
          )}
          <button
            type="button"
            className="mission-tool-btn"
            aria-expanded={!collapsed}
            onClick={() => setCollapsed((prev) => !prev)}
          >
            {collapsed ? "Expand" : "Minimize"}
          </button>
        </div>
      </div>

      <h2>{activeMission.title}</h2>
      {!collapsed && <p>{activeMission.description}</p>}

      <div
        className="mission-progress"
        role="progressbar"
        aria-label="Mission progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={activeSummary.progress}
      >
        <span style={{ width: `${activeSummary.progress}%` }} />
      </div>
      <div className="mission-progress-meta">
        <small>OBJECTIVE: {objectiveText}</small>
        <span className="mission-percentage">{activeSummary.progress}%</span>
      </div>

      {!collapsed && (
        <div className="mission-meta-strip">
          <span>
            {activeSummary.explored.length} of {activeSummary.totalCount} objectives
          </span>
          <span>Time: {elapsedSec !== null ? formatDuration(elapsedSec) : "—"}</span>
        </div>
      )}

      <div className="mission-actions">
        {scene === "classroom" && phase === "playing" && (
          <p className="mission-session">
            <span className="status-dot" />
            MISSION IN PROGRESS
          </p>
        )}
        {scene === "classroom" && phase !== "playing" && (
          <button
            type="button"
            className="mission-start"
            onClick={onStartMission}
            disabled={
              phase === "starting" ||
              phase === "restoring" ||
              missionState === "loading"
            }
          >
            {phase === "starting"
              ? "STARTING…"
              : phase === "restoring"
                ? "RESTORING…"
                : "START MISSION"}
          </button>
        )}
        {scene === "classroom" && summary.isComplete && phase === "playing" && (
          <button
            type="button"
            className="mission-next"
            onClick={onStartCoastalMission}
          >
            START MISSION 002
          </button>
        )}
        {scene === "coastal" && (
          <button
            type="button"
            className="mission-return"
            onClick={onReturnToClassroom}
          >
            RETURN TO CLASSROOM
          </button>
        )}

        {scene === "classroom" && missionState === "fallback" && (
          <p className="mission-hint">
            Briefing unavailable from the server — using the built-in mission.
          </p>
        )}
        {scene === "classroom" && (
          <GameStatusState
            variant="inline"
            phase={phase}
            missionState={missionState}
            backendStatus={backendStatus}
            sessionError={sessionError}
            onRetryConnection={onRetryConnection}
            onStartMission={onStartMission}
            onDismissSessionError={onDismissSessionError}
          />
        )}
      </div>

      {!collapsed && (
        <ul className="mission-checklist" aria-label="Mission objectives">
          {allZones.map((zone) => {
            const done = exploredIds.has(zone.id);
            return (
              <li key={zone.id} className={done ? "is-done" : ""}>
                <span className="mission-check-icon" aria-hidden="true">
                  {done ? "✓" : ""}
                </span>
                <div className="mission-check-body">
                  <strong>{zone.name}</strong>
                  {zone.description && <small>{zone.description}</small>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
