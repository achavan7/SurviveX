import { useEffect, useState } from "react";
import "./EmergencyAlert.css";

function formatCountdown(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

// Reusable emergency notification panel supporting normalized disaster alerts
// or direct { visible, severity, eyebrow, title, message, instructions, endsAt } props.
export default function EmergencyAlert({
  alert = null,
  visible = false,
  disasterType = null,
  phase = "active",
  severity = "danger",
  eyebrow = "EMERGENCY ALERT",
  title = "",
  message = "",
  instructions = [],
  endsAt = null,
}) {
  const resolvedVisible = alert ? Boolean(alert.active) : visible;
  const resolvedType = alert?.type ?? disasterType;
  const resolvedPhase = alert?.phase ?? phase;
  const resolvedSeverity = alert?.severity ?? severity;
  const resolvedEyebrow = alert?.eyebrow ?? eyebrow;
  const resolvedTitle = alert?.title ?? title;
  const resolvedMessage = alert?.message ?? message;
  const resolvedInstructions = alert?.instructions ?? instructions;
  const resolvedEndsAt = alert?.endsAt ?? endsAt;

  const hasTimer =
    resolvedVisible &&
    typeof resolvedEndsAt === "number" &&
    Number.isFinite(resolvedEndsAt);

  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!hasTimer) return undefined;
    const timerId = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timerId);
  }, [hasTimer]);

  if (!resolvedVisible || !resolvedTitle) return null;

  const safeSeverity =
    resolvedSeverity === "info" || resolvedSeverity === "warning"
      ? resolvedSeverity
      : "danger";

  const secondsLeft = hasTimer
    ? Math.max(0, Math.ceil((resolvedEndsAt - now) / 1000))
    : null;

  const typeClass = resolvedType ? ` is-${resolvedType}` : "";
  const phaseClass = resolvedPhase ? ` is-${resolvedPhase}` : "";

  return (
    <>
      {resolvedType && (
        <div
          className={`disaster-screen-pulse${typeClass}${phaseClass}`}
          aria-hidden="true"
        />
      )}

      <div
        className={`emergency-alert is-${safeSeverity}${typeClass}${phaseClass}`}
        role="alert"
        aria-live={safeSeverity === "danger" ? "assertive" : "polite"}
      >
        <div className="emergency-alert-top">
          <span className="emergency-alert-eyebrow">{resolvedEyebrow}</span>
          {secondsLeft !== null && (
            <span className="emergency-alert-timer" aria-label="Time remaining">
              {formatCountdown(secondsLeft)}
            </span>
          )}
        </div>

        <strong className="emergency-alert-title">{resolvedTitle}</strong>
        {resolvedMessage && (
          <p className="emergency-alert-message">{resolvedMessage}</p>
        )}

        {Array.isArray(resolvedInstructions) &&
          resolvedInstructions.length > 0 && (
            <ol
              className="emergency-alert-steps"
              aria-label="Evacuation and safety steps"
            >
              {resolvedInstructions.map((step, index) => (
                <li key={index}>{step}</li>
              ))}
            </ol>
          )}
      </div>
    </>
  );
}
