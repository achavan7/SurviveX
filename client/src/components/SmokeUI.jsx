import { useEffect, useState } from "react";
import { hazardsRegistry } from "../game/hazards.js";
import {
  computeSmokeVisibility,
  getVisibilityLevel,
} from "../game/smokeVisibility.js";

const POLL_INTERVAL_MS = 150; // ~6.7 Hz polling inside 5-10 Hz target

export default function SmokeUI({ playerRef, scene }) {
  const [visibility, setVisibility] = useState(100);

  useEffect(() => {
    if (scene !== "classroom") return undefined;

    const sync = () => {
      const playerPos = playerRef?.current?.position ?? null;
      const next = computeSmokeVisibility(
        playerPos,
        hazardsRegistry.getAllActiveHazards()
      );
      setVisibility((prev) => (prev === next ? prev : next));
    };

    const timerId = setInterval(sync, POLL_INTERVAL_MS);
    return () => clearInterval(timerId);
  }, [playerRef, scene]);

  if (scene !== "classroom") return null;

  const level = getVisibilityLevel(visibility);

  return (
    <div
      className={`smoke-hud is-${level}`}
      role="status"
      aria-label="Smoke visibility"
    >
      <div className="smoke-hud-header">
        <span className="smoke-hud-title">SMOKE</span>
        <span className="smoke-hud-value">Visibility: {visibility}%</span>
      </div>
      <div
        className="smoke-hud-track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={visibility}
      >
        <span
          className="smoke-hud-fill"
          style={{ width: `${visibility}%` }}
        />
      </div>
    </div>
  );
}
