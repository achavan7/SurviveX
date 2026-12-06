import GameSettingsFields from "./GameSettingsFields.jsx";
import "./GameSettingsModal.css";

export default function GameSettingsModal({
  visible = false,
  settings,
  onChange,
  onReset,
  onClose,
}) {
  if (!visible) return null;

  return (
    <div
      className="gset-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gset-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="gset-modal">
        <div className="gset-modal-head">
          <div>
            <span className="gset-eyebrow">PREFERENCES</span>
            <h2 id="gset-modal-title">Game Settings</h2>
          </div>
          <button
            type="button"
            className="gset-close-btn"
            onClick={onClose}
            aria-label="Close settings"
          >
            Close
          </button>
        </div>

        <GameSettingsFields
          settings={settings}
          onChange={onChange}
          onReset={onReset}
        />

        <div className="gset-modal-actions">
          <button type="button" className="gset-done-btn" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
