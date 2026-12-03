// Single source of truth for SurviveX disaster preparedness guides & quizzes.
// Guidance is summarized from recognized public safety agencies (cited per topic/point).

export const LEARNING_TOPICS = Object.freeze([
  {
    id: "fire",
    shortTitle: "Fire",
    title: "Fire & Smoke Safety",
    appliesToScenes: ["classroom"],
    source: "Ready.gov (FEMA) — Home Fires & OSHA / NFPA Portable Extinguisher PASS Method",
    summary:
      "Small fires can double in seconds, and hot toxic smoke rises toward the ceiling.",
    quickTip:
      "Near fire? Grab the Extinguisher [F] and use PASS (Pull, Aim, Squeeze, Sweep). Stay low under smoke.",
    steps: [
      {
        heading: "Use PASS on small, contained fires",
        detail:
          "Pull the pin, Aim low at the base of the fire, Squeeze the handle slowly, and Sweep side to side.",
        source: "OSHA / NFPA — PASS Fire Extinguisher Method",
      },
      {
        heading: "Stay low below the smoke",
        detail:
          "Heat and toxic gases rise; keep low to breathe cleaner air and maintain visibility.",
        source: "Ready.gov (FEMA) — Home Fires",
      },
      {
        heading: "Evacuate if the fire grows or ammo runs out",
        detail:
          "If an extinguisher empties or the fire spreads, leave immediately toward the Open Safe Area.",
        source: "Ready.gov (FEMA) & American Red Cross — Fire Escape",
      },
    ],
    questions: [
      {
        id: "fire-pass",
        prompt: "Where should you aim a fire extinguisher when using the PASS method?",
        options: [
          "At the top of the flames",
          "Low, at the base of the fire",
          "Directly into the ceiling smoke",
        ],
        correctIndex: 1,
        explanation:
          "Aiming low at the base of the fire puts extinguishing agent onto the burning fuel (OSHA / NFPA PASS Method).",
      },
      {
        id: "fire-smoke",
        prompt: "Why should you stay low if a hallway fills with smoke?",
        options: [
          "Cleaner, cooler air stays closer to the floor",
          "Smoke always sinks below waist height",
          "Fire extinguishers only work while kneeling",
        ],
        correctIndex: 0,
        explanation:
          "Heat and toxic smoke rise, leaving cleaner, cooler air nearer the floor (Ready.gov / FEMA).",
      },
      {
        id: "fire-empty",
        prompt: "What should you do if your fire extinguisher runs empty and the fire is still active?",
        options: [
          "Stay right beside the fire and wait",
          "Evacuate immediately to a safe area",
          "Open all windows to fan the flames",
        ],
        correctIndex: 1,
        explanation:
          "Never stay trapped by a growing fire—evacuate to a safe area right away (American Red Cross / Ready.gov).",
      },
    ],
  },
  {
    id: "earthquake",
    shortTitle: "Earthquake",
    title: "Earthquake Safety",
    appliesToScenes: ["classroom"],
    source: "Ready.gov (FEMA) & American Red Cross — Earthquakes (Drop, Cover, and Hold On)",
    summary:
      "Most earthquake injuries happen when people try to run or get hit by falling objects and glass.",
    quickTip:
      "Earthquake alert? DROP, take COVER [C] under a sturdy student desk, and HOLD ON away from windows.",
    steps: [
      {
        heading: "DROP",
        detail:
          "Drop onto your hands and knees immediately before shaking knocks you down.",
        source: "Ready.gov (FEMA) & American Red Cross",
      },
      {
        heading: "COVER",
        detail:
          "Hold [C] under a sturdy student desk to shield your head and neck, well away from glass windows.",
        source: "Ready.gov (FEMA) & American Red Cross",
      },
      {
        heading: "HOLD ON & check afterward",
        detail:
          "Hold onto your shelter until shaking stops, then watch for secondary fires or hazards.",
        source: "Ready.gov (FEMA) — Earthquakes",
      },
    ],
    questions: [
      {
        id: "eq-dcho",
        prompt: "What is the recommended immediate action during an indoor earthquake?",
        options: [
          "Run straight toward the glass windows",
          "Drop, Cover under a sturdy desk, and Hold On",
          "Stand in the middle of an open doorway",
        ],
        correctIndex: 1,
        explanation:
          "Drop, Cover, and Hold On protects you from falling debris and keeps you away from shattering glass (FEMA / American Red Cross).",
      },
      {
        id: "eq-windows",
        prompt: "Which classroom area is most hazardous to stand near during shaking?",
        options: [
          "Along the glass windows",
          "Under a sturdy student desk",
          "The clear Open Safe Area after shaking stops",
        ],
        correctIndex: 0,
        explanation:
          "Exterior glass windows can shatter during shaking—stay clear of glass (Ready.gov / FEMA).",
      },
      {
        id: "eq-aftermath",
        prompt: "What should you watch out for after earthquake shaking stops?",
        options: [
          "Secondary fires, smoke, and blocked exits",
          "Nothing—hazards disappear automatically",
          "Using elevators immediately",
        ],
        correctIndex: 0,
        explanation:
          "Earthquakes frequently trigger secondary fires and debris—check surroundings carefully (FEMA / Red Cross).",
      },
    ],
  },
  {
    id: "flood-tsunami",
    shortTitle: "Flood & Tsunami",
    title: "Flood & Tsunami Safety",
    appliesToScenes: ["coastal"],
    source: "Ready.gov (FEMA), American Red Cross & NOAA / National Tsunami Warning Center",
    summary:
      "Coastal earthquakes and rising surge water require fast evacuation inland to high ground.",
    quickTip:
      "Coastal District: leave the beachfront, cross the River Bridge, and move to high ground—never enter floodwater.",
    steps: [
      {
        heading: "React to natural warnings",
        detail:
          "If you feel strong coastal shaking or see ocean water pull back suddenly, move inland right away.",
        source: "NOAA / National Tsunami Warning Center",
      },
      {
        heading: "Move inland to high ground",
        detail:
          "Leave the Beachfront Promenade and Harbour, cross the River Bridge, and head for high ground / Evacuation Shelter.",
        source: "Ready.gov (FEMA) — Tsunamis",
      },
      {
        heading: "Turn Around, Don't Drown",
        detail:
          "Never walk or drive into moving floodwater—just 6 inches (15 cm) of fast water can knock you off your feet.",
        source: "NOAA / NWS & American Red Cross — Flood Safety",
      },
    ],
    questions: [
      {
        id: "ft-natural",
        prompt: "If you are at the beach and feel strong ground shaking, what should you do?",
        options: [
          "Wait on the sand to watch the water",
          "Move inland and to high ground immediately",
          "Walk down into the harbour basin",
        ],
        correctIndex: 1,
        explanation:
          "Strong coastal shaking is a natural tsunami warning—evacuate inland to high ground immediately without waiting for a siren (NOAA).",
      },
      {
        id: "ft-depth",
        prompt: "How much fast-moving floodwater can knock an adult off their feet?",
        options: [
          "About 6 inches (15 cm)",
          "At least 5 feet (1.5 m)",
          "Moving water cannot knock people down",
        ],
        correctIndex: 0,
        explanation:
          "Just 6 inches of fast-moving water can knock an adult down—Turn Around, Don't Drown (NOAA / NWS & American Red Cross).",
      },
      {
        id: "ft-route",
        prompt: "Where is the safest place to head during a coastal flood or tsunami warning?",
        options: [
          "The beachfront promenade",
          "High ground / evacuation shelter inland",
          "Low-lying docks near the sea",
        ],
        correctIndex: 1,
        explanation:
          "Move inland across safe bridges and climb to elevated high ground or an evacuation shelter (Ready.gov / FEMA).",
      },
    ],
  },
]);

export function getTopicById(topicId) {
  return LEARNING_TOPICS.find((t) => t.id === topicId) || LEARNING_TOPICS[0];
}

/**
 * Selects the most relevant preparedness topic for the player's current mission & hazard.
 */
export function getTopicForContext({
  scene = "classroom",
  disasterState = "none",
  hasNearbyFire = false,
  holdingExtinguisher = false,
} = {}) {
  if (scene === "coastal") {
    return getTopicById("flood-tsunami");
  }
  if (disasterState === "earthquake") {
    return getTopicById("earthquake");
  }
  if (hasNearbyFire || holdingExtinguisher) {
    return getTopicById("fire");
  }
  return getTopicById("earthquake");
}
