# SurviveX — Waaiz Module Documentation (UI, Missions, Emergency Alerts, Learning & Performance)

**Contributor:** Waaiz  
**Scope:** Client-side Game HUD, Survival Interface, Contextual Action Prompts, Emergency Warning System, Missions & Progression, Disaster Preparedness Learning Experience, Menus & Polish, and 3D/React Performance Optimisations.

---

## 1. Overview

Waaiz designed and built the frontend gameplay experience layered over SurviveX's 3D classroom and coastal scenes, covering the in-game HUD, survival indicators, 3D/2D contextual prompts, and emergency alert banners. The module also adds structured mission progression, post-run scoring and session history views, an interactive disaster preparedness guide with quizzes, and a pause and settings menu. On the technical side, the module throttles high-frequency React state updates and WebSocket position sends while sharing and simplifying classroom 3D geometry so the scene runs smoothly without changing backend APIs or multiplayer networking rules.

---

## 2. Features Implemented (by Milestone)

### Performance & HUD Foundations (`perf/milestone-1` → `chore/milestone-8-cleanup`)
- **Throttled proximity & multiplayer updates:** Throttled React hazard proximity checks to 10 Hz (`createFrameThrottle`) and Colyseus movement sends to ~18 Hz (`throttle`) while skipping unchanged frames.
- **Layered HUD architecture:** Extracted `Hud.jsx` as a `pointer-events: none` DOM overlay with four responsive layout slots (`top-left`, `top-right`, `bottom-left`, `bottom-center`).
- **Fire extinguisher gauge:** Added a ref-polled HUD bar tracking remaining extinguisher ammo with amber low-ammo (`<= 25%`) and red `EMPTY` zero-ammo states.
- **Smoke visibility meter:** Added a ref-polled visibility meter computed from nearest active fire intensity and player XZ distance in `smokeVisibility.js`.
- **Classroom geometry & LOD pass:** Merged flush classroom/hallway floor and walls, shared window geometry/materials, capped shadow maps (`1024`) and `<Canvas dpr={[1, 1.5]}>`, and added `<Detailed>` LOD wrappers (`TeacherDeskLOD`, `FireExtinguisherLOD`).

### Survival Interface (`feature/waaiz-ui`)
- **Player status & health card:** Displays live player readiness (`SAFE`, `COVERED`, `HAZARD NEARBY`, `EMERGENCY`), health progress bar, and injury badges (`DEMO` tag shown while health/injuries use placeholder defaults).
- **Multiplayer room pill:** Shows live Colyseus room status (`CONNECTED`, `CONNECTING…`, `LOCAL MODE`, `STANDBY`) and player counts without modifying `multiplayer.js` room rules.
- **Inventory bar:** Three-slot classroom hotbar tracking held emergency props in Slot 1 (`[F] Prop`) with `DEMO` placeholders in Slots 2–3 for future items.
- **Upgraded mission panel card:** Displays mission code, progress bar, objective counter, elapsed timer, and an explored/remaining objective checklist.

### Contextual Action Prompts (`feature/waaiz-action-prompts`)
- **Deterministic prompt resolver:** Added `resolveActionPrompt` to choose the highest-priority nearby interaction (`Cover`, `Fire Extinguisher`, `Rescue`, or `Emergency Prop`) cleanly without per-frame allocations.
- **Readable 3D floating prompts:** Replaced colored placeholder planes in `ActionPrompt.jsx` with billboarded Three.js `<Html>` keycap pills (e.g., `[F] Extinguish Fire`, `[C] Take Cover`) anchored directly above the target object.
- **Cover & desk feedback:** Lifted `isCovered` and `nearDeskPos` state from `Player.jsx` to `App.jsx` so HUD status and `[C] Take Cover` prompts stay in sync near student desks.

### Emergency Warning System (`feature/waaiz-emergency-alerts`)
- **Accessible emergency alert panel:** Added `EmergencyAlert.jsx` (`role="alert"`) supporting `info`, `warning`, and `danger` severity levels with an optional live countdown pill when a duration/end timestamp is provided.
- **Disaster visual warning states:** Added hazard-specific full-screen edge pulse and banner styling for `earthquake`, `fire`, `flood`, `tsunami`, and `aftermath`.
- **Step-by-step evacuation instructions & adapter:** Created `disasterAdapter.js` (`normalizeDisasterAlert`) mapping either the current local `KeyE` string state or future server/Colyseus event payloads to clear action checklists.

### Missions & Progression (`feature/waaiz-missions-progression`)
- **Mission objective checklist:** Replaced static mission zone lists in `MissionPanel.jsx` with live-checked items, minimize toggle, and live elapsed clock.
- **Mission completion & survival score modals:** Added `MissionCompleteModal.jsx` and `computeSurvivalScore()` scoring zones explored, completion time, extinguished fires, and taking cover during an earthquake (while listing unmeasured health/teamwork metrics transparently).
- **Session results & history dialog:** Added `MissionResultsModal.jsx` displaying the current run breakdown and reading past saved runs from `GET /api/players/me/summary` when signed in (using read-only backend endpoints only).

### Disaster Preparedness Learning (`feature/waaiz-learning`)
- **Centralised learning data:** Stored all safety topics, agency citations, and quiz questions in one file (`learningContent.js`) with context selection (`getTopicForContext`).
- **Reusable study guide & contextual in-mission tips:** Built `LearningPanel.jsx` supporting both an in-mission compact tip card (matching classroom fire/earthquake vs. coastal missions) and a tabbed full study modal accessible from both `GameEntryGate.jsx` and the HUD.
- **Preparedness knowledge checks:** Built `KnowledgeCheck.jsx` providing 3 multiple-choice questions per topic with instant explanations, score tracking, and retake support.

### Menus & UI Polish (`feature/waaiz-polish`)
- **Multiplayer-safe pause menu:** Added `PauseMenu.jsx` opened via `Esc` or header **Pause (Esc)** button; freezes local movement and zone detection while leaving the Colyseus session active for other players.
- **Game settings modal & site sync:** Created `gameSettings.js`, `GameSettingsFields.jsx`, and `GameSettingsModal.jsx` (shared with `/settings` in `SettingsPage.jsx`) supporting live zone toast, learning tip, and reduce-motion toggles alongside `localStorage`-ready audio controls.
- **HUD responsiveness & contrast polish:** Fixed the duplicate `.zone-toast` rule, raised translucent card contrast/font sizes over 3D geometry, and refined desktop, tablet (`<= 1024px`), short-viewport (`<= 760px`), and phone (`<= 680px`) layouts.
- **Loading, offline & session-error states:** Added `GameStatusState.jsx` with spinner cards (`connecting`, `restoring`, `starting`) and actionable retry/dismiss banners for offline API, disconnected DB, expired (`404`) sessions, and failed starts.

---

## 3. Files Created and Modified

### New Files Created
- **Documentation:** `PERFORMANCE_NOTES.md`, `WAAIZ_PROGRESS.md`, `WAAIZ_README.md`
- **Game Logic (`client/src/game/`):** `actionPrompts.js`, `disasterAdapter.js`, `gameSettings.js`, `learningContent.js`, `performance.js`, `playerStatus.js`, `smokeVisibility.js`, `survivalScore.js`
- **UI Components (`client/src/components/`):** `ActionPrompt.css`, `ClassroomLOD.jsx`, `EmergencyAlert.jsx`, `EmergencyAlert.css`, `FireExtinguisherUI.jsx`, `GameSettingsFields.jsx`, `GameSettingsModal.jsx`, `GameSettingsModal.css`, `GameStatusState.jsx`, `GameStatusState.css`, `Hud.jsx`, `Hud.css`, `InventoryUI.jsx`, `KnowledgeCheck.jsx`, `LearningPanel.jsx`, `LearningPanel.css`, `MissionCompleteModal.jsx`, `MissionModals.css`, `MissionPanel.jsx`, `MissionPanel.css`, `MissionResultsModal.jsx`, `MultiplayerStatusUI.jsx`, `PauseMenu.jsx`, `PauseMenu.css`, `PlayerStatusUI.jsx`, `SmokeUI.jsx`

### Existing / Shared Files Modified
| File | What Was Changed (and Why) |
| --- | --- |
| `client/src/App.jsx` | Mounted `<Hud>`, throttled proximity check, lifted `isCovered` / `nearDeskPos` / `firesExtinguished` / timers, wired `disasterAdapter`, Pause (`Esc`), `gameSettings`, and structured `sessionError` + retryable `checkBackendHealth()`. |
| `client/src/App.css` | Adjusted `.brand`, `.status`, `.mission-card`, `.controls-card`, `.scene-label`, removed duplicate `.zone-toast` rule, and added responsive breakpoints (`<= 1024px`, `<= 680px`). |
| `client/src/components/Player.jsx` | Added `onCoverChange` / `onNearDeskChange` callbacks to report desk proximity and cover state to `App.jsx` (and cleared held keys on pause). |
| `client/src/components/ActionPrompt.jsx` | Switched from `useState` prop text to Drei `<Html>` floating billboard pills using `keyLabel` and `variant`. |
| `client/src/components/FollowCamera.jsx` | Added optional `reduceMotion` prop to disable earthquake camera shake when reduced motion is enabled. |
| `client/src/components/WorldUpdater.jsx` | Switched proximity checks to 10 Hz `createFrameThrottle`, enforced zero-ammo cutoff, and called `onFireExtinguished` when a fire is put out. |
| `client/src/components/StatusIndicator.jsx` | Updated shared props cleanly alongside classroom component cleanup. |
| `client/src/scenes/Classroom.jsx` | Merged floor/wall geometry, shared window geometries/materials, capped shadow maps, and used `ClassroomLOD` wrappers. |
| `client/src/scenes/classroomLayout.js` | Exported shared dimensions/helpers supporting merged hallway/classroom bounds. |
| `client/src/services/multiplayer.js` | Wrapped `room.send("move", ...)` in a 55 ms throttle + `sameTransform` guard to avoid flooding network frames when idle. *(Room logic untouched.)* |
| `client/src/site/GameEntryGate.jsx` | Added **Preparedness Guide** button on the entry gate and passed `onExitWorld` into `App.jsx` for Pause → Return to Entry Screen. |
| `client/src/site/services/entryStorage.js` | Added `clearEnteredWorld()` helper so returning from gameplay cleanly restores the entry screen. |
| `client/src/site/pages/SettingsPage.jsx` | Mounted shared `GameSettingsFields` under a **Game Preferences** panel above account settings. |

*(No files inside `server/` were modified.)*

---

## 4. How It Connects to Game State

| UI Component | State / Refs / Events Consumed |
| --- | --- |
| `Hud.jsx` | Orchestrates HUD slots using `phase`, `scene`, `disasterState`, `disasterAlert`, `activeProp`, `isCovered`, `hasNearbyFire`, `holdingExtinguisher`, `multiplayerStatus`, `remotePlayers`, `missionPanel`, `completionModal`, `resultsModal`, `learningGuide`, `pauseMenu`, `settingsModal`. |
| `MissionPanel.jsx` | `scene`, `phase`, `mission`, `summary` / `coastalSummary`, `sessionStartMs`, `backendStatus`, `sessionError`. |
| `PlayerStatusUI.jsx` | `phase`, `scene`, `disasterState`, `isCovered`, `hasNearbyFire`, `holdingExtinguisher` (optional `health`, `maxHealth`, `injuries`). |
| `InventoryUI.jsx` | `activeProp`, `scene`. |
| `MultiplayerStatusUI.jsx` | `multiplayerStatus` (`idle \| connecting \| connected \| local`), `remotePlayers` map from `multiplayerClient.onStateChange`. |
| `FireExtinguisherUI.jsx` | Polls `extinguisherRef.current` (`{ held, ammo, max }`) on an interval without re-rendering `App.jsx`. |
| `SmokeUI.jsx` | Polls `playerRef.current.position` + `hazardsRegistry.getAllActiveHazards()` in `classroom` via `computeSmokeVisibility`. |
| `ActionPrompt.jsx` | Receives `hazardState.actionPrompt` computed in `App.jsx` (`resolveActionPrompt`) at 10 Hz. |
| `EmergencyAlert.jsx` | Reads normalized alert from `normalizeDisasterAlert(disasterState)` (or future object payloads). |
| `MissionCompleteModal.jsx` & `MissionResultsModal.jsx` | Read active summary, `elapsedSeconds` (`completedAtMs - sessionStartMs`), `scoreReport` (`computeSurvivalScore`), and authenticated history via `GET /api/players/me/summary`. |
| `LearningPanel.jsx` & `KnowledgeCheck.jsx` | Read `LEARNING_TOPICS` and `getTopicForContext({ scene, disasterState, hasNearbyFire, holdingExtinguisher })` in `learningContent.js`. |
| `PauseMenu.jsx` & `GameSettingsModal.jsx` | Toggle `isPlaying = phase === "playing" && !paused && !settingsOpen`; persist preferences in `localStorage` (`survivex.gameSettings`). |
| `GameStatusState.jsx` | Reads `phase`, `missionState`, `backendStatus`, and structured `sessionError`. |

---

## 5. How to Run and Test It

### Local Development
1. Configure environment variables (`server/.env` and `client/.env` from `.env.example` — never commit secrets).
2. Run backend (`server/`): `npm install && npm run dev`
3. Run client (`client/`): `npm install && npm run dev`
4. Automated checks (`client/`): `npm run lint && npm run build`

### Short Manual Test Checklist
- [ ] **Startup / Offline:** Start client with backend stopped → confirm **SERVER OFFLINE** banner + **Retry Connection** button; start backend, click **Retry Connection**, confirm `BACKEND` green pill appears.
- [ ] **Mission & HUD:** Click **START MISSION** → confirm checklist updates as you discover all 5 zones, zone toast appears at top center, and Player Status / Smoke Visibility / Inventory Slot 1 update live.
- [ ] **Extinguisher & Prompts:** Walk near fire/props/desks → confirm crisp floating `[F]` / `[C]` prompts appear, extinguisher gauge drains down to red `EMPTY`, and `firesExtinguished` count increments on put-out.
- [ ] **Emergency Alerts:** Press `E` during play → confirm Earthquake screen-edge pulse, alert banner (`role="alert"`), and step-by-step instructions appear; hold `C` near a desk to confirm `COVERED` status.
- [ ] **Pause & Settings:** Press `Esc` (or **Pause (Esc)**) → confirm movement stops immediately; open **Game Settings**, toggle Zone Banners / Tips / Reduce Motion, confirm audio sliders note `"No sound engine yet"` and settings persist after reload.
- [ ] **Learning Guide & Quiz:** Open **Preparedness Guide** on entry screen or in HUD → switch tabs (`Fire`, `Earthquake`, `Flood & Tsunami`), answer quiz questions, and verify explanations + score.
- [ ] **Completion & Results:** Finish all 5 zones → verify `MissionCompleteModal` + `MissionResultsModal`, then enter Mission 002 (`Coastal District`) and confirm flood/tsunami contextual tip matches the scene.

---

## 6. Performance Results (Classroom Scene)

Geometry, material, and triangle metrics below are verified from Three.js scene inspection in `PERFORMANCE_NOTES.md`. Runtime frame timings require a live browser profiling pass:

| Metric | Baseline (pre-Milestone 6) | Current (Milestone 6–7 + LOD) | Notes |
| --- | ---: | ---: | --- |
| **Static Classroom Meshes (Draw Calls)** | 20 | 16–19 | `16` far LOD; `17` spawn view (merged floor/walls + shared windows) |
| **Unique Geometries** | 20 | 10–13 | Shared window/wall/floor geometries |
| **Unique Materials** | 20 | 8–9 | Shared materials across walls/windows |
| **Classroom Static Triangles** | 324 | 182–298 | Fire extinguisher drops `128 → 12` tris (`-90.6%`) at `>= 18m` |
| **Client DPR & Shadow Map** | Uncapped / `2048` | `[1, 1.5]` / `1024` | Cuts GPU pixel & shadow cost on high-DPI displays |
| **Average FPS** | *to be measured* | *to be measured* | Measure with Chrome DevTools Performance / Stats panel |
| **React Re-renders / sec (`App`)** | *to be measured* | *to be measured* | Eliminated 60 Hz polling; proximity throttled to 10 Hz (`~6×` fewer checks) |

---

## 7. Known Limitations and Future Work

1. **Placeholder Health, Injuries & Inventory Slots 2–3:** `PlayerStatusUI` defaults to `100/100` (`DEMO`) and empty injuries unless `health` / `injuries` props are supplied; `InventoryUI` Slots 2–3 (`First Aid`, `Flashlight`) are static `DEMO` slots awaiting a real multi-item `inventory[]` array.
2. **Audio Settings Are UI/Storage Only:** No Web Audio engine, `AudioContext`, or `.mp3`/`.wav` sound assets exist in the codebase yet. Volume/mute settings persist cleanly in `localStorage` and are ready to wire once audio playback is implemented.
3. **Server Disaster Sync (`KeyE` Shortcut):** `App.jsx` currently drives `disasterState` via the local `KeyE` test shortcut (`disasterAdapter.js` already accepts server/Colyseus objects with `phase`, `eventType`, `warningText`, and `duration`/`countdownSeconds` once wired from `multiplayer.js`).
4. **No Dedicated Server History Table & Unmeasured Teamwork Metrics:** Mission 002 (`coastal`) progress is stored in `sessionStorage` rather than PostgreSQL, per-run survival score is computed client-side only (`survivalScore.js`), `Rescues / Teamwork` awaits rescue mechanics, and `MissionResultsModal` only reads existing session history via `GET /api/players/me/summary` for signed-in users.
5. **Production Chunk Size Warning:** `vite build` builds cleanly in ~485 ms but logs a bundle warning for the Three.js vendor chunk (`> 500 kB`), which can be code-split later with `manualChunks` or lazy-loaded scenes.

---

## 8. Coordination Notes (with Aditya)

- **Untouched systems:** No backend controllers/services/routes/Prisma schema (`server/`) or Colyseus room networking logic (`server/src/multiplayer/`, `client/src/services/multiplayer.js` room protocol) were altered, other than throttling duplicate `move` packets on the client.
- **What is needed from Aditya for full end-to-end integration:**
  1. Forward Colyseus `disasterStart`, `disasterWarning`, and `disasterEnd` messages (including `eventType`, `phase`, `warningText`, and `startTime`/`duration`) into `App.jsx` -> `normalizeDisasterAlert()` (`disasterAdapter.js`).
  2. Supply real player `health`, `maxHealth`, `injuries[]`, and multi-slot `inventory[]` state so `PlayerStatusUI`, `InventoryUI`, and `computeSurvivalScore()` switch off `DEMO` defaults automatically.
  3. Add teammate rescue actions / server-side coastal mission persistence if those metrics should count toward score and history.

---

## 9. Learning Content Sources

All guidance and quiz explanations in `client/src/game/learningContent.js` summarize public safety guidelines from recognized agencies:
- **Fire & Smoke Safety:**
  - *Ready.gov (FEMA) — Home Fires* (smoke behavior, staying low, immediate evacuation)
  - *OSHA / NFPA — Portable Fire Extinguisher PASS Method* (Pull, Aim at base, Squeeze, Sweep)
  - *American Red Cross — Fire Escape Guidance*
- **Earthquake Safety:**
  - *Ready.gov (FEMA) — Earthquakes* (*Drop, Cover, and Hold On*, avoiding glass windows, checking for secondary hazards)
  - *American Red Cross — Earthquake Preparedness*
- **Flood & Tsunami Safety:**
  - *NOAA / National Tsunami Warning Center* (natural coastal earthquake/drawback warnings, immediate inland evacuation)
  - *Ready.gov (FEMA) — Tsunamis* (evacuating low-lying zones to inland high ground)
  - *NOAA / National Weather Service & American Red Cross — Flood Safety* (*"Turn Around, Don't Drown"* — 6 inches / 15 cm moving water risk)
