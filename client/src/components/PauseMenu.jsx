// Pause menu modal layered over the active game HUD.
// Pausing freezes local player movement and zone discovery while keeping the
// multiplayer room connection open so other players are unaffected.
import "./PauseMenu.css";

export default function PauseMenu({
  visible = false,
  scene = "classroom",
  multiplayerConnected = false,
  isAuthenticated = false,
  onResume,
  onOpenSettings,
  onOpenGuide,
  onReturnToClassroom,
  onExitToMenu,
}) {
  if (!visible) return null;

  return (
    <div
      className="pause-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-menu-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onResume?.();
      }}
    >
      <div className="pause-modal">
        <div className="pause-modal-head">
          <div>
            <span className="pause-eyebrow">GAME PAUSED</span>
            <h2 id="pause-menu-title">Pause Menu</h2>
          </div>
          <span className="pause-kbd-hint" aria-label="Press Escape to resume">
            ESC
          </span>
        </div>

        <p className="pause-note">
          {multiplayerConnected
            ? "Your movement is paused locally. Other players in the multiplayer room stay active."
            : "Movement and zone detection are paused until you resume."}
        </p>

        <div className="pause-actions">
          <button
            type="button"
            className="pause-btn pause-btn-primary"
            onClick={onResume}
            autoFocus
          >
            Resume Mission
          </button>

          {onOpenSettings && (
            <button
              type="button"
              className="pause-btn pause-btn-secondary"
              onClick={onOpenSettings}
            >
              Game Settings
            </button>
          )}

          {onOpenGuide && (
            <button
              type="button"
              className="pause-btn pause-btn-secondary"
              onClick={onOpenGuide}
            >
              Preparedness Guide
            </button>
          )}

          {scene === "coastal" && onReturnToClassroom && (
            <button
              type="button"
              className="pause-btn pause-btn-secondary"
              onClick={onReturnToClassroom}
            >
              Return to Classroom
            </button>
          )}

          {isAuthenticated && (
            <a className="pause-btn pause-btn-ghost" href="/dashboard">
              Go to Player Dashboard
            </a>
          )}

          {onExitToMenu && (
            <button
              type="button"
              className="pause-btn pause-btn-danger"
              onClick={onExitToMenu}
            >
              Return to Entry Screen
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
