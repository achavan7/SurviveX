# SurviveX — Waaiz UI, Missions, Emergency Alerts & Learning Experience Progress

**Branch:** `feature/waaiz-ui` (branched from `chore/milestone-8-cleanup`)  
**Scope:** Documentation of the existing client UI, game state, reusable components, and server mission/session contracts.

---

## 1. Beginner-Friendly Map of How the UI Works

SurviveX renders two layers stacked inside `<main className="game">` in `client/src/App.jsx`:

1. **The 3D World Layer (`<Canvas>` from `@react-three/fiber`):**
   - Renders the active 3D scene (`Classroom` for Mission 001, `CoastalWorld` for Mission 002), the local player (`Player` or `CoastalPlayer`), other players (`RemotePlayer`), the camera (`FollowCamera`), and invisible frame-loop helpers (`ZoneDetector`, `WorldUpdater`).
   - Inside `<Canvas>`, components use `useFrame` (which runs ~60 times per second) to move 3D meshes directly without forcing React to redraw the whole page every frame.
   - `ActionPrompt` is also inside `<Canvas>`—it floats in 3D space near interactive hazards (e.g., `"Press [F] to Extinguish Fire"`).

2. **The 2D HUD / Card Overlay Layer (HTML + CSS above `<Canvas>`):**
   - Rendered right after `<Canvas>` in `App.jsx` using normal HTML elements (`<header>`, `<section>`, `<Hud>`, toast/completion banners).
   - `<Hud>` (`client/src/components/Hud.jsx`) uses `pointer-events: none` on its container so mouse clicks on empty screen space pass straight through to the 3D scene and buttons underneath.
   - Widgets that change rapidly (`FireExtinguisherUI` and `SmokeUI`) read from React **refs** (mutable `.current` boxes that don't trigger `App` re-renders) on a slow timer (6.7–10 times/second) rather than updating `App` every frame.

3. **How Missions & Backend Sync Work:**
   - **Site routes (`client/src/routes.jsx`):** `/` opens `GameEntryGate`, which leads into `App.jsx`. Public/auth pages (`/welcome`, `/login`, `/signup`, `/dashboard`, `/profile`, `/settings`) live separately under `client/src/site/`.
   - **Mission 001 (`classroom`):** On load, `App.jsx` calls `GET /api/health` and `GET /api/missions` (`client/src/services/api.js`). Clicking **START MISSION** calls `POST /api/sessions` to create or resume a PostgreSQL `GameSession` (`server/src/services/sessionService.js`). Whenever `ZoneDetector` reports a new zone from `client/src/game/zones.js`, `App.jsx` sends `PUT /api/sessions/:id/progress` with `{ zoneId }`. The server recomputes `progress` (`0, 20, 40, 60, 80, 100`) and saves it in `MissionProgress`; when all 5 zones are found, `POST /api/sessions/:id/complete` marks the session `COMPLETED`.
   - **Mission 002 (`coastal`):** Defined client-side in `client/src/game/coastalMission.js` (5 coastal zones) and stored in `window.sessionStorage` (`survivex.coastalZones`), without server persistence yet.

> **Plain-English Glossary**
> - **React state (`useState`):** Data that triggers React to redraw a component when it changes.
> - **React ref (`useRef`):** A persistent box (`.current`) that lets frame loops or timers read/write values without triggering a React redraw.
> - **DOM overlay:** Normal HTML/CSS elements positioned with CSS `position: absolute` on top of the 3D WebGL canvas.

---

## 2. All Current UI Pieces & Where They Live

| UI Piece | What It Shows | Where It Lives |
| --- | --- | --- |
| **Game Header** (`.game-header`) | SurviveX brand mark/tagline, active mode pill (`TRAINING MODE`), backend/DB connection status pill | `client/src/App.jsx` (L755–805), `client/src/App.css` (L34–100) |
| **Mission Card** (`.mission-card`) | Mission code/title/description, progress bar (`0–100%`), `START MISSION` / `START MISSION 002` / `RETURN TO CLASSROOM` buttons, status hints/errors, `EXPLORED` & `REMAINING` zone lists | `client/src/App.jsx` (L807–920), `client/src/App.css` (L102–290) |
| **HUD Overlay & Slots** (`.hud-overlay`) | `pointer-events: none` container with `top-left`, `top-right`, `bottom-left`, `bottom-center` slots | `client/src/components/Hud.jsx`, `client/src/components/Hud.css` |
| **Controls Card** (`.controls-card`) | `W A S D` / arrow key hints, plus `[F] interact` and `[C] cover` in `classroom` | `client/src/components/Hud.jsx` (L21–43), `client/src/App.css` (L377–426), `client/src/components/Hud.css` |
| **Earthquake Alert Banner** (`.disaster-banner`) | Pulsing red emergency alert (`"EARTHQUAKE DETECTED!"` + Drop, Cover, Hold On guidance) when `disasterState === "earthquake"` | `client/src/components/Hud.jsx` (L49–55), `client/src/App.css` (L533–573), `client/src/components/Hud.css` |
| **Fire Extinguisher Widget** (`.extinguisher-hud`) | Hidden unless held; shows `ammo/max` bar, amber low-ammo state (`<= 25%`), and red `EMPTY` badge + alert at `0` | `client/src/components/FireExtinguisherUI.jsx`, `client/src/components/Hud.css` (L74–159) |
| **Smoke Visibility Meter** (`.smoke-hud`) | `"Visibility: NN%"` bar (green → amber → red) computed from nearest active fire intensity & XZ distance (`classroom` only) | `client/src/components/SmokeUI.jsx`, `client/src/game/smokeVisibility.js`, `client/src/components/Hud.css` (L161–232) |
| **Scene Label** (`.scene-label`) | Bottom-right pill showing `CLASSROOM · ZONE A` or `COASTAL DISTRICT · ZONE B` | `client/src/App.jsx` (L929–932), `client/src/App.css` (L428–442) |
| **Zone Discovery Toast** (`.zone-toast`) | Temporary (~3.6 s) banner announcing newly discovered zone name | `client/src/App.jsx` (L934–939), `client/src/App.css` (L292–335, L496–531) |
| **Mission Completion Panel** (`.mission-complete`) | Bottom-center panel when all 5 zones are explored, with button for Mission 002 or returning to Classroom | `client/src/App.jsx` (L941–964), `client/src/App.css` (L337–375) |
| **3D Action Prompt** (`ActionPrompt`) | 3D floating indicator positioned at nearby hazard (currently colored placeholder planes, not readable 3D text) | `client/src/components/ActionPrompt.jsx`, mounted in `client/src/App.jsx` (L730–737) |
| **3D Smoke Cloud** (`SmokeCloud`) | Bobbing translucent grey sphere over active fires in `Classroom` | `client/src/components/ParticleSystem.jsx`, mounted in `client/src/scenes/Classroom.jsx` (L161) |
| **Unused 3D Components** (`ProgressBar`, `StatusIndicator`) | Standalone 3D progress bar and pulsing status sphere (implemented, not mounted anywhere yet) | `client/src/components/ProgressBar.jsx`, `client/src/components/StatusIndicator.jsx` |

---

## 3. Current Game State & Ownership

| State / Ref | Shape / Values | Where It Lives | Who Owns / Updates It |
| --- | --- | --- | --- |
| `phase` | `"restoring" \| "idle" \| "starting" \| "playing"` | `client/src/App.jsx` | `App.jsx` (session restore/start, scene switches) |
| `scene` | `"classroom" \| "coastal"` | `client/src/App.jsx` | `App.jsx` (`startCoastalMission`, `returnToClassroom`) |
| `mission`, `missionSource`, `missionState` | Mission metadata (`code`, `title`, `description`, `objective`, `mode`), `"local" \| "backend"`, `"loading" \| "backend" \| "fallback"` | `client/src/App.jsx` | `App.jsx` (`GET /api/missions` -> PostgreSQL `Mission` table) |
| `sessionId`, `sessionError`, `backendStatus` | Session ID string or `null`; friendly error string; `{ loading, connected, dbStatus, message }` | `client/src/App.jsx` | `App.jsx` via `client/src/services/api.js` |
| `visitedZones` | Array of classroom zone IDs (`["teacher-desk", ...]`) | `client/src/App.jsx` + DB `MissionProgress` | `App.jsx` + Server (`sessionService.js`), detected by `ZoneDetector.jsx` |
| `coastalVisited` | Array of coastal zone IDs (`["coastal-promenade", ...]`) | `client/src/App.jsx` + `sessionStorage` | `App.jsx` (`ZoneDetector.jsx`), client-only |
| `notification` | `{ id, name, token }` or `null` (auto-clears after 3.6 s) | `client/src/App.jsx` | `App.jsx` (`handleZoneDiscover`) |
| `disasterState` | `"none" \| "earthquake" \| "aftermath"` | `client/src/App.jsx` | Currently `App.jsx` (`KeyE` debug shortcut only; server `disasterServer.js` broadcasts `"disasterStart"`/`"disasterEnd"` separately and client does not wire it to `disasterState` yet) |
| `activeProp` | Prop object from `EMERGENCY_PROPS` (e.g. `extinguisher-1`) or `null` | `client/src/App.jsx` | Updated by `Player.jsx` (`KeyF` within `1.8` units of prop) |
| `hazardState` | `{ activeHazard, actionPrompt }` | `client/src/App.jsx` | `App.jsx` (`checkProximityToHazards`), polled at 10 Hz by `WorldUpdater.jsx` reading `hazardsRegistry` |
| `extinguisherRef` | `{ held: boolean, ammo: number, max: number }` | `client/src/App.jsx` | `held` synced by `App.jsx`; `ammo` drained by `WorldUpdater.jsx` via `consumeExtinguisherAmmo`; read by `FireExtinguisherUI.jsx` |
| `isCovered` | `boolean` (`KeyC` held within `1.5` units of a desk in `DESKS`) | `client/src/components/Player.jsx` | `Player.jsx` local state (turns player capsule green & shrinks height; not lifted to `App.jsx` or HUD yet) |
| `remotePlayers` | Map `{ [sessionId]: { id, name, position, rotY, active } }` | `client/src/App.jsx` | Server Colyseus `GameRoom` (`playerSchema.js`) → `multiplayer.js` → `App.jsx` (`handleMultiplayerState`) |
| `hazardsRegistry` | `Map` of `FireHazard` instances + `SmokeParticleSystem` | `client/src/game/hazards.js` | Client singleton populated by `Classroom.jsx`, ticked by `WorldUpdater.jsx` |

---

## 4. Existing Reusable Components

* **`Hud` (`client/src/components/Hud.jsx` + `Hud.css`):** Root `pointer-events: none` HUD overlay with four named layout slots (`top-left`, `top-right`, `bottom-left`, `bottom-center`), responsive `< 600px` rules, and WCAG-checked contrast styles. Ready to accept new HUD widgets in any slot without duplicating overlay infrastructure.
* **`ActionPrompt` (`client/src/components/ActionPrompt.jsx`):** Reusable 3D world-space prompt (`{ visible, text, position, color }`) with gentle vertical bobbing. Currently uses placeholder colored planes instead of text.
* **`ProgressBar` (`client/src/components/ProgressBar.jsx`):** Reusable 3D progress bar (`{ progress, max, position, color, size }`) with emissive glow when `progress > 0` (currently unmounted).
* **`StatusIndicator` (`client/src/components/StatusIndicator.jsx`):** Reusable 3D pulsing sphere (`{ status: "safe" | "warning" | "danger" | "neutral", size, position }`) (currently unmounted).
* **`ZoneDetector` (`client/src/components/ZoneDetector.jsx`):** Reusable R3F zone-entry detector (`{ targetRef, onDiscover, enabled, zones }`) that works for both Classroom and Coastal zone sets.
* **`FireExtinguisherUI` & `SmokeUI`:** Reference examples of throttled HUD widgets that poll refs/registries at 6.7–10 Hz and only update React state when values change.
* **`TeacherDeskLOD` & `FireExtinguisherLOD` (`client/src/components/ClassroomLOD.jsx`):** Reusable `@react-three/drei` `<Detailed>` wrappers for distance-based detail swapping.
* **`performance.js` & `smokeVisibility.js` (`client/src/game/`):** Reusable `throttle`, `createFrameThrottle`, `shallowEqual`, `computeSmokeVisibility`, and `getVisibilityLevel` utilities.

---

## 5. Missing Gameplay UI

The items below are not implemented in the game UI yet. Each item notes whether it can be built purely on the UI side or needs new player/disaster state from **Aditya** (who owns player data, multiplayer networking, and server-side disasters).

| Missing UI Feature | What It Should Do | Dependencies / Needs Data From Aditya? |
| --- | --- | --- |
| **Health / Oxygen / Stamina Bar** | Show player health (and smoke/oxygen or stamina impact) during fire or earthquake hazards | **Needs data from Aditya:** `health` / `maxHealth` / `oxygen` fields on `Player` (`playerSchema.js` & client `Player.jsx`) and hazard damage logic |
| **Injuries & Status Effects** | Show active injuries or status warnings (e.g., smoke inhalation, burn, stunned) | **Needs data from Aditya:** `injuries[]` / `statusEffects` in player state and disaster damage rules |
| **Inventory / Carried Items Bar** | Show equipped/held emergency items (extinguisher, first-aid kit, flashlight) and allow switching | **Needs data from Aditya** for multi-slot `inventory[]` on `Player`; currently only single `activeProp` exists in `App.jsx` / `Player.jsx` |
| **Disaster / Mission Countdown Timer** | Show time remaining during an earthquake/fire drill or mission objective | **Needs data from Aditya:** `disasterStartTime` + `duration` (already on `disasterServer.js` / `SessionState`, not yet synced to React UI) or mission time limit |
| **Pause / Settings Menu (`Esc`)** | Overlay to pause/resume, inspect controls, adjust audio/graphics settings, or exit to dashboard | **UI-only** for local settings & menu (`Hud` / `App.jsx`); **needs Aditya** if pausing affects multiplayer room rules |
| **Mission Results / Debrief Screen** | Post-mission summary showing completion time, zones explored, safety score, and survival feedback | **Partial:** `startedAt` / `completedAt` & `visitedZones` already exist in `sessionService.js`, while **safety score / damage taken / drill grade** need data from **Aditya** |
| **Learning Experience (Tips, Hazard Cards & Quiz)** | Interactive safety tips during drills (e.g., *Drop, Cover, Hold On*, *PASS* extinguisher steps) and short knowledge check / quiz | **Waaiz owns this:** UI + educational content can be built directly on client; **needs backend/Aditya** only if quiz scores are saved to PostgreSQL |
| **"Take Cover" Feedback & Safety Status** | Tell the player when they are near a desk (`Press [C] to Take Cover`) and confirm `"SAFE — COVERED"` during earthquakes | **Small client wiring:** `isCovered` currently lives inside `Player.jsx` (`DESKS` distance check) and needs to be surfaced to `App.jsx` / `Hud.jsx` (or coordinated with Aditya for `Player.jsx`) |
| **Readable 3D `ActionPrompt` Text** | Replace colored placeholder planes in `ActionPrompt.jsx` with actual readable 3D text (e.g., `"Press [F] to Extinguish Fire"`) | **UI-only (`ActionPrompt.jsx`):** No data needed from Aditya; `hazardState.actionPrompt.text` already exists |
| **Live Server Disaster Sync Banner** | Trigger/clear `.disaster-banner` from server `"disasterStart"` / `"disasterEnd"` events instead of only local `KeyE` | **Needs coordination with Aditya:** `multiplayer.js` currently logs `"disasterStart"` without forwarding it to `App.jsx` (`disasterState`), and `"disasterEnd"` listener isn't wired |
