import "./GameSettingsModal.css";

// Shared settings controls reused in both the in-game Settings modal and the
// site SettingsPage so there is only one place to maintain them.
export default function GameSettingsFields({ settings, onChange, onReset }) {
  const updateField = (field, value) => {
    onChange?.({ ...settings, [field]: value });
  };

  return (
    <div className="gset-sections">
      <section className="gset-group" aria-labelledby="gset-audio-heading">
        <div className="gset-group-head">
          <h3 id="gset-audio-heading">Audio (Stored & Ready)</h3>
          <span className="gset-status-tag">No sound engine yet</span>
        </div>
        <p className="gset-note">
          SurviveX does not play any audio or sound effects yet. These volume
          and mute levels are saved in your browser so future sound features can
          read them cleanly.
        </p>

        <label className="gset-toggle-row">
          <span>
            <strong>Mute all game audio</strong>
            <small>Pre-configured preference for when sound is added.</small>
          </span>
          <input
            type="checkbox"
            checked={settings.muted}
            onChange={(e) => updateField("muted", e.target.checked)}
          />
        </label>

        <label className="gset-slider-row">
          <div className="gset-slider-meta">
            <strong>Master volume</strong>
            <span>{settings.muted ? "Muted" : `${settings.masterVolume}%`}</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={settings.masterVolume}
            disabled={settings.muted}
            onChange={(e) => updateField("masterVolume", Number(e.target.value))}
          />
        </label>

        <label className="gset-slider-row">
          <div className="gset-slider-meta">
            <strong>Emergency alert & siren volume</strong>
            <span>{settings.muted ? "Muted" : `${settings.alertsVolume}%`}</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={settings.alertsVolume}
            disabled={settings.muted}
            onChange={(e) => updateField("alertsVolume", Number(e.target.value))}
          />
        </label>
      </section>

      <section className="gset-group" aria-labelledby="gset-feedback-heading">
        <div className="gset-group-head">
          <h3 id="gset-feedback-heading">Notifications & Display</h3>
          <span className="gset-status-tag is-live">Active now</span>
        </div>

        <label className="gset-toggle-row">
          <span>
            <strong>Zone discovery banners</strong>
            <small>Show a toast notification whenever you enter a new zone.</small>
          </span>
          <input
            type="checkbox"
            checked={settings.showZoneToasts}
            onChange={(e) => updateField("showZoneToasts", e.target.checked)}
          />
        </label>

        <label className="gset-toggle-row">
          <span>
            <strong>In-mission preparedness tips</strong>
            <small>Display the contextual safety tip card during missions.</small>
          </span>
          <input
            type="checkbox"
            checked={settings.showLearningTips}
            onChange={(e) => updateField("showLearningTips", e.target.checked)}
          />
        </label>

        <label className="gset-toggle-row">
          <span>
            <strong>Reduce motion & screen pulse</strong>
            <small>Disables earthquake camera shake and pulsing alert animations.</small>
          </span>
          <input
            type="checkbox"
            checked={settings.reduceMotion}
            onChange={(e) => updateField("reduceMotion", e.target.checked)}
          />
        </label>
      </section>

      {onReset && (
        <div className="gset-reset-row">
          <button
            type="button"
            className="gset-reset-btn"
            onClick={onReset}
          >
            Reset to Defaults
          </button>
        </div>
      )}
    </div>
  );
}
