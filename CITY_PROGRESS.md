# SURVIVEX — Coastal District City Progress

This file is updated after every milestone. Never mark unfinished work as completed.

## Milestone status

| Milestone | Title | Status |
|---|---|---|
| 0 | Complete Repository Inspection | ✅ Complete (audit only, no source changes) |
| 1 | City Master Layout | ✅ Complete (planning data + coherence check) |
| 2 | Roads and City Infrastructure | ✅ Complete (10 planned surfaces live; network connected) |
| 3 | Buildings and Architecture | ⏳ Not started |
| 4 | Environment and City Details | ⏳ Not started |
| 5 | Building Interiors and Interactions | ⏳ Not started |
| 6 | City Collision and Exploration Testing | ⏳ Not started |
| 7 | Disaster-Ready City Architecture | ⏳ Not started |
| 8 | Performance and Visual Optimization | ⏳ Not started |
| 9 | Final City Documentation and Acceptance | ⏳ Not started |

---

## Milestone 0 — Complete Repository Inspection

### Work completed

- Inspected the entire repository structure, client/server source, package scripts, database schema, docs and read-only Git state.
- Confirmed the actual Coastal District implementation: `CoastalWorld.jsx` (game), `CoastalDistrict.jsx` (dev preview), terrain/roads/water modules, beachfront and residential modules, coastal player, zones, hazards and HUD integration.
- Confirmed the 800 m × 800 m coordinate convention and the central role of `terrain.js` / `getMeshHeight()`.
- Identified reusable systems, incomplete systems, duplicates, performance risks and missing districts.
- Produced `CITY_AUDIT.md`.

### Files created

- `CITY_AUDIT.md`
- `CITY_PROGRESS.md` (this file)

### Files modified

- None.

### Files deleted

- None.

### Issues discovered

- `Building.jsx` and `BuildingTypes.js` are written but unused; visible buildings are bespoke boxes.
- No hospital, fire station, police station, emergency response centre, commercial buildings, harbour office/warehouses/lighthouse, or evacuation shelter model.
- Coastal collision only handles terrain, water and bridge decks — buildings are walk-through.
- Coastal mission progress is client-only; remote players are not rendered in the coastal scene and room join uses the classroom spawn.
- Disaster/server state has no building, road or infrastructure condition data; disaster singletons hold a single global room reference.
- `client/dist/` bundles are stale relative to source.
- Pre-existing security-related working-tree changes are present and were left untouched.

### Fixes applied

- None (inspection milestone only).

### Tests executed

| Command | Result |
|---|---|
| `git branch --show-current` | `aditya/main_work` |
| `git status --short --branch` | Only pre-existing security changes; unchanged after inspection |
| `node check-phase2.mjs` | PASS — 84 checks |
| `node check-collision.mjs` | PASS |
| `node check-mission2.mjs` | PASS — 23 checks |
| `npm run lint` (client) | PASS |

Server tests were not run because they write to PostgreSQL; this was an inspection-only milestone.

### Remaining work

- All implementation milestones 1–9.

### Git summary

- Current branch: `aditya/main_work`
- Working tree: same pre-existing security-related modifications/untracked files as at the start of this milestone, plus the two new untracked documentation files above.
- No Git state-changing commands were executed.

**Suggested commit message:**

`docs: audit existing Coastal District environment`

---

## Milestone 1 — City Master Layout

### Work completed

- Added `cityLayout.js` as the central planning layer for seven districts.
- Defined six non-overlapping rectangle districts and D07 as a 45 m corridor
  around `RIVER.PATH`.
- Registered 48 landmarks: 10 existing anchors and 38 planned placements.
- Added planned road/path data for 10 new surfaces: emergency access/link,
  commercial loop, beach service road, west/east riverfront roads, hillside
  spur, town-square pedestrian links, riverfront walking path and hill trail.
- Defined 3 evacuation routes to the hill shelter and 2 emergency response
  routes from the emergency-services district.
- Added `check-city-layout.mjs` with 197 assertions covering districts,
  landmarks, road connectivity, water avoidance, bridge decks and routes.
- Created `CITY_MASTER_PLAN.md` with boundaries, coordinates, route tables and a
  schematic district map.
- Kept existing terrain, road geometry, player, mission, multiplayer, camera,
  backend and deployment code unchanged.

### Files created

- `CITY_MASTER_PLAN.md`
- `client/src/scenes/CoastalDistrict/cityLayout.js`
- `client/check-city-layout.mjs`

### Files modified

- `CITY_PROGRESS.md` (this milestone entry)

### Files deleted

- None.

### Issues discovered

- The first west-riverfront road/path alignment crossed the river channel
  without a bridge.
- Two planned D07 landmarks initially sat just outside the 45 m corridor.
- The initial road-count assertion treated the 14 road surfaces as the full
  network instead of adding the 2 bridges.
- District rectangles intentionally leave small gaps; connector roads can pass
  through them without belonging to a district.

### Fixes applied

- Moved the west riverfront road and walking path onto the west bank, connecting
  them to the residential street network and keeping every sample passable.
- Adjusted the pumping-station and west river-park positions to remain inside
  D07.
- Corrected the existing-road assertion to `14 roads + 2 bridges = 16 surfaces`.
- Made the layout check assert district reachability and passability rather than
  requiring every connector sample to be inside a rectangle.

### Tests executed

| Command | Result |
|---|---|
| `node check-city-layout.mjs` (from `client/`) | **PASS — 197 checks** |
| `node check-phase2.mjs` (from `client/`) | **PASS — 84 checks**, 16 roads in 1 component |
| `node check-collision.mjs` (from `client/`) | **PASS** |
| `node check-mission2.mjs` (from `client/`) | **PASS — 23 checks**, 5 coastal zones |
| `npm run lint` (from `client/`) | **PASS** — no ESLint errors |

Server tests were not run because Milestone 1 adds no server code.

### Remaining work

- Milestone 2: add the 10 planned road/path surfaces to `roads.js`, keep the
  network in one connected component, and verify terrain/bridge alignment.
- Milestones 3–9 remain as listed in `CITY_MASTER_PLAN.md`.

### Git summary

- Current branch: `aditya/main_work`.
- Tracked modification: `CITY_PROGRESS.md`.
- Untracked Milestone 1 files:
  - `CITY_MASTER_PLAN.md`
  - `client/check-city-layout.mjs`
  - `client/src/scenes/CoastalDistrict/cityLayout.js`
- Also untracked and unrelated:
  - `client/public/cc157c63-2604-4ca3-9a7f-9a4b80d4b9ce.png` (not part of this
    milestone and not touched).
- No other tracked modifications are shown in the current status.
- No `git add`, `git commit`, `git push`, merge, rebase, branch switch or staging
  command was executed.

**Suggested commit message:**

`feat: define Coastal District city master layout`

Stage only the three Milestone 1 city files and the updated progress tracker;
do not include the unrelated PNG.

---

## Milestone 2 — Roads and City Infrastructure

### Work completed

- Added the 10 planned road/pedestrian surfaces to `roads.js` as named,
  authoritative geometry constants: emergency access, emergency link,
  commercial loop, beach service road, west/east riverfront roads, hillside
  spur, town-square pedestrian links, riverfront walking path and hill trail.
- Added `PLANNED_ROADS`, `EXISTING_ROADS` and combined `ALL_ROADS`; the original
  14 roads remain unchanged and the two bridges remain a separate render group.
- Extended `Roads.jsx` through its existing ribbon/junction system. Pedestrian
  surfaces use the promenade material, the Commercial Loop renders sidewalks,
  and stable `road.id ?? road.name` keys were added.
- Added 12 junction markers at the new road seams.
- Refactored `cityLayout.js` to import live road constants instead of keeping
  duplicate planned waypoints. Emergency and evacuation routes now follow the
  same authoritative geometry.
- Refined the alignments so the new roads make real junctions: fire
  station/hospital access, emergency link to Town Spine, harbour-road link,
  Palm Street approach, town-square ring and hillside spur rejoin.
- Extended `check-city-layout.mjs` to preserve the original network, verify all
  10 planned surfaces are live, and assert emergency routes stay on a walkable
  road or bridge deck.
- Extended `check-phase2.mjs` to verify the planned set, unique surface names,
  unique road IDs and positive widths.
- Updated `CITY_MASTER_PLAN.md` with the implemented waypoints, renderer/junction
  details and current verification counts.

### Files created

- None.

### Files modified

- `CITY_MASTER_PLAN.md`
- `CITY_PROGRESS.md` (this milestone entry)
- `client/check-city-layout.mjs`
- `client/check-phase2.mjs`
- `client/src/scenes/CoastalDistrict/Roads.jsx`
- `client/src/scenes/CoastalDistrict/cityLayout.js`
- `client/src/scenes/CoastalDistrict/roads.js`

### Files deleted

- None.

### Issues discovered

- The existing renderer already consumed `ALL_ROADS` generically, so a second
  road-renderer system was unnecessary.
- Several planned alignments initially stopped near a road instead of joining
  it. Those waypoints were adjusted to create real junctions.
- The riverfront walking path's first Palm Street point fell inside the D07
  river corridor, so the layout check could not see its D02 connection. A short
  D02-side approach waypoint was added before the street junction.
- `response-hospital-harbour` contains one duplicate waypoint where Market
  Street meets the Market River Bridge. It is harmless and the route still
  passes all checks.

### Fixes applied

- Connected emergency access to the fire station, hospital/ambulance bay and
  Coastal Highway.
- Connected the emergency link to Town Spine and the east riverfront road to
  the harbour access road.
- Closed the town-square pedestrian ring and rejoined the hillside spur to Hill
  Access Road.
- Added the D02 approach to the riverfront walking path.
- Kept all planned roads on the west bank unless they use an existing bridge;
  no new river crossing was introduced.
- Preserved the original road/bridge geometry and the bridge-deck height helper
  used by player collision.

### Tests executed

| Command | Result |
|---|---|
| `node check-city-layout.mjs` (from `client/`) | **PASS — 199 checks** |
| `node check-phase2.mjs` (from `client/`) | **PASS — 128 checks**, 26 surfaces in 1 component, 10 planned roads |
| `node check-collision.mjs` (from `client/`) | **PASS** |
| `node check-mission2.mjs` (from `client/`) | **PASS — 23 checks**, 5 coastal zones |
| `npm run lint` (from `client/`) | **PASS** — no ESLint errors |
| `npx vite build --outDir <temp> --emptyOutDir` | **PASS** — compiled 680 modules; chunk-size warning only, no committed build output touched |

Server tests were not run because Milestone 2 changes no server code.

### Remaining work

- Milestone 2 has no remaining implementation work.
- Milestone 3: add buildings and architecture using the 38 planned landmark
  placements, while reusing the district and road configuration instead of
  duplicating coordinates.
- Milestones 4–9 remain as listed in `CITY_MASTER_PLAN.md`.

### Git summary

- Current branch: `aditya/main_work`.
- Tracked modifications:
  - `CITY_MASTER_PLAN.md`
  - `CITY_PROGRESS.md`
  - `client/check-city-layout.mjs`
  - `client/check-phase2.mjs`
  - `client/src/scenes/CoastalDistrict/Roads.jsx`
  - `client/src/scenes/CoastalDistrict/cityLayout.js`
  - `client/src/scenes/CoastalDistrict/roads.js`
- No untracked files are shown in the current status.
- No `git add`, `git commit`, `git push`, merge, rebase, branch switch or staging
  command was executed.

**Suggested commit message:**

`feat: add Coastal District roads and infrastructure`

Stage only the seven files listed above.

---

## Next milestone

Milestone 3 — Buildings and Architecture. Start only after explicit approval.
