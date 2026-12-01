import { useEffect, useState } from "react";

const POLL_INTERVAL_MS = 100; // Update HUD at ~10 Hz, not every frame
const LOW_AMMO_RATIO = 0.25;

export default function FireExtinguisherUI({ extinguisherRef }) {
  const [snapshot, setSnapshot] = useState({ held: false, ammo: 100, max: 100 });

  useEffect(() => {
    if (!extinguisherRef) return undefined;

    const sync = () => {
      const state = extinguisherRef.current;
      if (!state) return;

      const nextHeld = Boolean(state.held);
      const nextMax = Math.max(1, Number(state.max) || 100);
      const nextAmmo = Math.max(0, Math.min(nextMax, Math.ceil(state.ammo)));

      setSnapshot((prev) => {
        if (
          prev.held === nextHeld &&
          prev.ammo === nextAmmo &&
          prev.max === nextMax
        ) {
          return prev;
        }
        return { held: nextHeld, ammo: nextAmmo, max: nextMax };
      });
    };

    const timerId = setInterval(sync, POLL_INTERVAL_MS);
    return () => clearInterval(timerId);
  }, [extinguisherRef]);

  if (!snapshot.held) return null;

  const ratio = snapshot.ammo / snapshot.max;
  const percent = Math.round(ratio * 100);
  const isEmpty = snapshot.ammo <= 0;
  const isLow = !isEmpty && ratio <= LOW_AMMO_RATIO;
  const statusClass = isEmpty ? " is-empty" : isLow ? " is-low" : "";

  return (
    <div
      className={`extinguisher-hud${statusClass}`}
      role="status"
      aria-label="Fire extinguisher ammo"
    >
      <div className="extinguisher-hud-header">
        <span className="extinguisher-hud-title">FIRE EXTINGUISHER</span>
        {isEmpty ? (
          <span className="extinguisher-hud-badge is-empty">EMPTY</span>
        ) : (
          <span className="extinguisher-hud-count">
            {snapshot.ammo}/{snapshot.max}
          </span>
        )}
      </div>

      <div
        className="extinguisher-hud-track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={snapshot.max}
        aria-valuenow={snapshot.ammo}
      >
        <span
          className="extinguisher-hud-fill"
          style={{ width: `${percent}%` }}
        />
      </div>

      {isEmpty && (
        <span className="extinguisher-hud-note" role="alert">
          0/{snapshot.max} — No charge left
        </span>
      )}
    </div>
  );
}
