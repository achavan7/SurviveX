import { formatDuration } from "../game/survivalScore.js";
import "./MissionModals.css";

export default function MissionCompleteModal({
  scene,
  missionCode,
  missionTitle,
  summary,
  elapsedSeconds,
  scoreReport,
  onStartCoastalMission,
  onReturnToClassroom,
  onOpenResults,
  onDismiss,
}) {
  return (
    <div
      className="mission-modal-backdrop"
      role="dialog"
      aria-modal="false"
      aria-label="Mission completed"
    >
      <div className="mission-modal">
        <div className="mission-modal-head">
          <div>
            <span className="mission-modal-eyebrow">
              MISSION {missionCode} COMPLETE
            </span>
            <h2>{missionTitle}</h2>
            <p className="mission-modal-sub">
              All {summary.totalCount} zones explored safely.
            </p>
          </div>
          {scoreReport && (
            <div
              className="mission-grade-badge"
              title="Grade from tracked events"
            >
              {scoreReport.grade}
            </div>
          )}
        </div>

        <div className="mission-stats-grid">
          <div className="mission-stat-box">
            <span>Zones</span>
            <strong>
              {summary.explored.length}/{summary.totalCount}
            </strong>
          </div>
          <div className="mission-stat-box">
            <span>Time</span>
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
            <h3>Survival Performance</h3>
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

        <div className="mission-modal-actions">
          {scene === "classroom" ? (
            <button
              type="button"
              className="mission-next"
              onClick={onStartCoastalMission}
            >
              START MISSION 002
            </button>
          ) : (
            <button
              type="button"
              className="mission-return"
              onClick={onReturnToClassroom}
            >
              RETURN TO CLASSROOM
            </button>
          )}
          <button
            type="button"
            className="mission-btn-secondary"
            onClick={onOpenResults}
          >
            VIEW RESULTS
          </button>
          <button
            type="button"
            className="mission-btn-secondary"
            onClick={onDismiss}
          >
            KEEP EXPLORING
          </button>
        </div>
      </div>
    </div>
  );
}
