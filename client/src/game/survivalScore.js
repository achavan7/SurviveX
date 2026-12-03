// Pure survival score computation from real tracked gameplay events.
// Metrics that do not exist yet (health, rescues) are listed as unmeasured rather than faked.

export function formatDuration(totalSeconds) {
  if (typeof totalSeconds !== "number" || !Number.isFinite(totalSeconds) || totalSeconds < 0) {
    return "—";
  }
  const rounded = Math.round(totalSeconds);
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return `${mins}m ${String(secs).padStart(2, "0")}s`;
}

function scoreToGrade(score, maxScore) {
  if (maxScore <= 0) return "—";
  const pct = (score / maxScore) * 100;
  if (pct >= 90) return "A";
  if (pct >= 75) return "B";
  if (pct >= 60) return "C";
  return "D";
}

/**
 * Computes survival score and breakdown strictly from real events.
 */
export function computeSurvivalScore({
  zonesExplored = 0,
  totalZones = 5,
  elapsedSeconds = null,
  firesExtinguished = 0,
  scene = "classroom",
  disasterTriggered = false,
  tookCoverDuringQuake = false,
  health,
  maxHealth = 100,
  rescuedCount,
}) {
  const safeTotalZones = Math.max(1, totalZones);
  const zonePoints = Math.round(
    (Math.min(safeTotalZones, Math.max(0, zonesExplored)) / safeTotalZones) * 500
  );

  const isComplete = zonesExplored >= safeTotalZones;
  const hasElapsed =
    typeof elapsedSeconds === "number" &&
    Number.isFinite(elapsedSeconds) &&
    elapsedSeconds >= 0;

  const timePoints =
    isComplete && hasElapsed
      ? Math.max(50, Math.round(250 - Math.min(200, elapsedSeconds * 1.5)))
      : 0;

  let maxTrackedScore = 500 + (hasElapsed ? 250 : 0);
  const breakdown = [
    {
      id: "zones",
      label: "Zones Explored",
      detail: `${zonesExplored}/${safeTotalZones} zones`,
      points: zonePoints,
      maxPoints: 500,
    },
    {
      id: "time",
      label: "Completion Speed",
      detail: hasElapsed ? formatDuration(elapsedSeconds) : "Timing unavailable",
      points: timePoints,
      maxPoints: hasElapsed ? 250 : 0,
    },
  ];

  let firePoints = 0;
  if (scene === "classroom") {
    maxTrackedScore += 250;
    firePoints = firesExtinguished > 0 ? 250 : 0;
    breakdown.push({
      id: "fire",
      label: "Fire Response",
      detail:
        firesExtinguished > 0
          ? `${firesExtinguished} fire extinguished`
          : "Hallway fire still active",
      points: firePoints,
      maxPoints: 250,
    });
  }

  let quakePoints = 0;
  if (disasterTriggered) {
    maxTrackedScore += 100;
    quakePoints = tookCoverDuringQuake ? 100 : 0;
    breakdown.push({
      id: "earthquake",
      label: "Earthquake Cover",
      detail: tookCoverDuringQuake
        ? "Took cover under desk"
        : "Did not take cover during quake",
      points: quakePoints,
      maxPoints: 100,
    });
  }

  const totalScore = zonePoints + timePoints + firePoints + quakePoints;

  const unmeasured = [];
  if (typeof health !== "number") {
    unmeasured.push({
      id: "health",
      label: "Health & Damage Taken",
      note: "Not tracked yet (awaiting Aditya)",
    });
  } else {
    breakdown.push({
      id: "health",
      label: "Health Remaining",
      detail: `${health}/${maxHealth}`,
      points: Math.round((Math.max(0, health) / Math.max(1, maxHealth)) * 100),
      maxPoints: 100,
    });
    maxTrackedScore += 100;
  }

  if (typeof rescuedCount !== "number") {
    unmeasured.push({
      id: "teamwork",
      label: "Teamwork & Rescues",
      note: "Not tracked yet (awaiting Aditya)",
    });
  }

  return {
    totalScore,
    maxTrackedScore,
    grade: isComplete ? scoreToGrade(totalScore, maxTrackedScore) : "—",
    breakdown,
    unmeasured,
  };
}
