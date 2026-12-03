// Single adapter between game/server disaster formats and EmergencyAlert.
// When Aditya changes server/multiplayer event shapes later, only this file needs updating.

export const DISASTER_PRESETS = Object.freeze({
  earthquake: {
    title: "EARTHQUAKE DETECTED!",
    warningTitle: "EARTHQUAKE WARNING",
    message: "Drop, Cover, and Hold On! Find a safe spot under the student desks.",
    warningMessage: "Seismic activity detected. Move near a sturdy desk right away.",
    instructions: [
      "DROP under a sturdy student desk.",
      "Hold [C] to take COVER and protect your head.",
      "Stay away from windows until shaking stops.",
    ],
  },
  fire: {
    title: "FIRE EMERGENCY!",
    warningTitle: "SMOKE & FIRE WARNING",
    message: "Active fire detected. Extinguish it safely or evacuate clear of smoke.",
    warningMessage: "Heat and smoke detected nearby. Prepare to use an extinguisher.",
    instructions: [
      "Pick up the Fire Extinguisher with [F].",
      "Hold [F] near the fire to put it out before smoke thickens.",
      "If empty, evacuate to the Open Safe Area.",
    ],
  },
  flood: {
    title: "FLOOD WARNING!",
    warningTitle: "RISING WATER ALERT",
    message: "Floodwaters are rising. Move immediately to higher ground.",
    warningMessage: "Heavy coastal surge incoming. Prepare to evacuate inland.",
    instructions: [
      "Leave low-lying streets and beachfront areas.",
      "Cross the River Bridge toward higher elevation.",
      "Stay clear of flooded channels and harbour basins.",
    ],
  },
  tsunami: {
    title: "TSUNAMI ALERT!",
    warningTitle: "TSUNAMI WARNING",
    message: "Tsunami wave approaching the coast. Evacuate to high ground immediately.",
    warningMessage: "Strong offshore tremor detected. Evacuate the coastline now.",
    instructions: [
      "Leave the Beachfront Promenade immediately.",
      "Cross the River Bridge and move inland.",
      "Climb to high ground at the Evacuation Shelter.",
    ],
  },
});

function normalizeType(rawType) {
  if (typeof rawType !== "string") return null;
  const lower = rawType.trim().toLowerCase();
  if (!lower || lower === "none") return null;
  if (lower.startsWith("fire")) return "fire";
  if (lower.includes("tsunami")) return "tsunami";
  if (lower.includes("flood")) return "flood";
  if (lower.includes("quake")) return "earthquake";
  return DISASTER_PRESETS[lower] ? lower : null;
}

function resolveEndsAt(event) {
  if (typeof event.endsAt === "number" && Number.isFinite(event.endsAt)) {
    return event.endsAt;
  }
  if (
    typeof event.startTime === "number" &&
    typeof event.duration === "number" &&
    event.duration > 0
  ) {
    return event.startTime + event.duration;
  }
  if (
    typeof event.countdownSeconds === "number" &&
    event.countdownSeconds > 0
  ) {
    return Date.now() + event.countdownSeconds * 1000;
  }
  return null;
}

/**
 * Converts either legacy `disasterState` strings ("none" | "earthquake" | "aftermath")
 * or future Colyseus disaster payloads into one uniform EmergencyAlert object.
 */
export function normalizeDisasterAlert(rawInput) {
  if (!rawInput || rawInput === "none") return null;

  // Legacy string state in App.jsx (currently driven by KeyE).
  if (typeof rawInput === "string") {
    if (rawInput === "aftermath") {
      return {
        active: true,
        type: "earthquake",
        phase: "aftermath",
        severity: "info",
        eyebrow: "AFTERMATH",
        title: "SHAKING STOPPED — CHECK SURROUNDINGS",
        message: "Watch for secondary fires or blocked paths while completing the drill.",
        instructions: [
          "Check the hallway for fire or smoke hazards.",
          "Stay alert and continue exploring safe zones.",
        ],
        endsAt: null,
      };
    }

    const type = normalizeType(rawInput);
    if (!type) return null;
    const preset = DISASTER_PRESETS[type];
    return {
      active: true,
      type,
      phase: "active",
      severity: "danger",
      eyebrow: "EMERGENCY ALERT",
      title: preset.title,
      message: preset.message,
      instructions: preset.instructions,
      endsAt: null,
    };
  }

  // Object payload from future Aditya multiplayer/disaster events.
  if (typeof rawInput !== "object") return null;
  if (
    rawInput.ended ||
    rawInput.phase === "none" ||
    rawInput.type === "FIRE_OUT" ||
    rawInput.type === "FIRE_CLEARED"
  ) {
    return null;
  }

  const phase = rawInput.phase || "active";
  if (phase === "aftermath") {
    return {
      active: true,
      type: normalizeType(rawInput.eventType ?? rawInput.type) || "earthquake",
      phase: "aftermath",
      severity: "info",
      eyebrow: "AFTERMATH",
      title: rawInput.title || "ALL CLEAR — CHECK SURROUNDINGS",
      message:
        rawInput.warningText ||
        rawInput.message ||
        "Inspect nearby hazards before resuming normal movement.",
      instructions: Array.isArray(rawInput.instructions)
        ? rawInput.instructions
        : ["Check for remaining fire or smoke hazards.", "Proceed safely to the objective."],
      endsAt: resolveEndsAt(rawInput),
    };
  }

  const type = normalizeType(rawInput.eventType ?? rawInput.type);
  if (!type) return null;

  const preset = DISASTER_PRESETS[type];
  const isWarning = phase === "warning";

  return {
    active: true,
    type,
    phase,
    severity: isWarning ? "warning" : "danger",
    eyebrow: isWarning ? "EARLY WARNING" : "EMERGENCY ALERT",
    title: rawInput.title || (isWarning ? preset.warningTitle : preset.title),
    message:
      rawInput.warningText ||
      rawInput.message ||
      (isWarning ? preset.warningMessage : preset.message),
    instructions: Array.isArray(rawInput.instructions)
      ? rawInput.instructions
      : preset.instructions,
    endsAt: resolveEndsAt(rawInput),
  };
}
