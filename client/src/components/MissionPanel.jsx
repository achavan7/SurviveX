import { COASTAL_MISSION } from "../game/coastalMission.js";

export default function MissionPanel({
  scene,
  phase,
  mission,
  missionSource,
  missionState,
  sessionError,
  summary,
  coastalSummary,
  onStartMission,
  onStartCoastalMission,
  onReturnToClassroom,
}) {
  const activeMission = scene === "coastal" ? COASTAL_MISSION : mission;
  const activeSummary = scene === "coastal" ? coastalSummary : summary;
  const objectiveText =
    (activeMission.objective || "").toUpperCase() || "EXPLORE THE ENVIRONMENT";

  return (
    <section
      className="mission-card"
      title={
        missionSource === "backend" ? "Loaded from backend" : "Using local fallback"
      }
    >
      <p className="eyebrow">
        MISSION {scene === "coastal" ? COASTAL_MISSION.code : mission.code || "001"}
      </p>
      <h2>{activeMission.title}</h2>
      <p>{activeMission.description}</p>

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

        {scene === "classroom" && missionState === "loading" && (
          <p className="mission-hint">Loading mission…</p>
        )}
        {scene === "classroom" && missionState === "fallback" && (
          <p className="mission-hint">
            Briefing unavailable from the server — using the built-in mission.
          </p>
        )}
        {scene === "classroom" && sessionError && (
          <p className="mission-error" role="alert">
            {sessionError}
          </p>
        )}
      </div>

      <div className="zone-summary">
        <div>
          <span className="zone-summary-title">
            EXPLORED ({activeSummary.explored.length}/{activeSummary.totalCount})
          </span>
          {activeSummary.explored.length > 0 ? (
            <ul>
              {activeSummary.explored.map((zone) => (
                <li key={zone.id}>{zone.name}</li>
              ))}
            </ul>
          ) : (
            <p className="zone-empty">None yet</p>
          )}
        </div>
        <div>
          <span className="zone-summary-title">REMAINING</span>
          {activeSummary.remaining.length > 0 ? (
            <ul>
              {activeSummary.remaining.map((zone) => (
                <li key={zone.id}>{zone.name}</li>
              ))}
            </ul>
          ) : (
            <p className="zone-empty">All zones explored</p>
          )}
        </div>
      </div>
    </section>
  );
}
