// Client-side game preferences stored in localStorage.
// Audio settings are stored and ready, though SurviveX currently has no audio
// playback engine wired up yet.

export const GAME_SETTINGS_KEY = "survivex.gameSettings";

export const DEFAULT_GAME_SETTINGS = {
  masterVolume: 80,
  alertsVolume: 90,
  muted: false,
  showZoneToasts: true,
  showLearningTips: true,
  reduceMotion: false,
};

function clampPercent(value, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export function normalizeGameSettings(raw) {
  const obj = raw && typeof raw === "object" ? raw : {};
  return {
    masterVolume: clampPercent(obj.masterVolume, DEFAULT_GAME_SETTINGS.masterVolume),
    alertsVolume: clampPercent(obj.alertsVolume, DEFAULT_GAME_SETTINGS.alertsVolume),
    muted: Boolean(obj.muted),
    showZoneToasts:
      typeof obj.showZoneToasts === "boolean"
        ? obj.showZoneToasts
        : DEFAULT_GAME_SETTINGS.showZoneToasts,
    showLearningTips:
      typeof obj.showLearningTips === "boolean"
        ? obj.showLearningTips
        : DEFAULT_GAME_SETTINGS.showLearningTips,
    reduceMotion: Boolean(obj.reduceMotion),
  };
}

export function readGameSettings() {
  if (typeof window === "undefined") return { ...DEFAULT_GAME_SETTINGS };
  try {
    const raw = window.localStorage.getItem(GAME_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_GAME_SETTINGS };
    return normalizeGameSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_GAME_SETTINGS };
  }
}

export function writeGameSettings(nextSettings) {
  const normalized = normalizeGameSettings(nextSettings);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(GAME_SETTINGS_KEY, JSON.stringify(normalized));
    } catch {
      // Ignore quota / private-mode storage failures; in-memory state stays active.
    }
  }
  return normalized;
}

export function resetGameSettings() {
  return writeGameSettings(DEFAULT_GAME_SETTINGS);
}
