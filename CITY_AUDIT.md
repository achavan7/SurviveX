# SURVIVEX — Coastal District 001: City Audit (Milestone 0)

Status: **inspection only**. No application source code was changed in this milestone.
Date: 2026-12-02
Branch: `aditya/main_work`

This is the source-of-truth audit for the city development programme. It records what the repository actually contains today, so later milestones can extend existing systems instead of replacing or duplicating them.

---

## 1. Method and scope

Inspected:

- Full repository tree (excluding `node_modules`, `.git`, and generated `client/dist` bundles).
- Git branch, working-tree status and recent history (read-only commands only).
- All Coastal District modules under `client/src/scenes/CoastalDistrict/`.
- Player, camera, zone, hazard, mission, multiplayer and performance code under `client/src/components/`, `client/src/game/` and `client/src/services/`.
- Classroom scene and shared layout as the reference for existing interaction/collision patterns.
- Backend: `server/src/app.js`, `server.js`, Colyseus room/schema, disaster controllers, Prisma schema/seed, constants and tests.
- Existing documentation (`ARCHITECTURE_REPORT.md`, `IMPLEMENTATION_PLAN.md`, `PERFORMANCE_NOTES.md`, `SECURITY_*` files).
- Package scripts and dependency versions.

Verification executed (all read-only):

| Command | Result |
|---|---|
| `git branch --show-current` | `aditya/main_work` |
| `git status --short --branch` | Expected feature branch; pre-existing security-related modifications (listed in §11) |
| `node check-phase2.mjs` (from `client/`) | **PASS — 84 checks**; 16 roads in 1 connected component; max 8 m terrain cell step 4.40 m |
| `node check-collision.mjs` (from `client/`) | **PASS** — classroom collision/spawn checks |
| `node check-mission2.mjs` (from `client/`) | **PASS — 23 checks**; 5 coastal zones; spawn `(0, -238)` |
| `npm run lint` (from `client/`) | **PASS** — no ESLint errors |

Server `npm test` was **not** run: those tests write to the real PostgreSQL database, and Milestone 0 is inspection only. Their prior baseline (21/21) is documented in `ARCHITECTURE_REPORT.md`.

---

## 2. Technology stack actually in use

| Layer | Confirmed versions / notes |
|---|---|
| Frontend | React 19.3.1, Vite 8.3.4, JavaScript/JSX (no TypeScript) |
| 3D | Three.js 0.186.1, `@react-three/fiber` 9.8.2, `@react-three/drei` 10.7.9 |
| Multiplayer | Colyseus 0.18.x; client `@colyseus/sdk` 0.18.10, server `colyseus` 0.18.12 |
| Backend | Express 5.3, Node ESM, `engines.node >= 20` |
| Database | PostgreSQL via Prisma 7.10.1 + `@prisma/adapter-pg` |
| Tests | `node:test` + `node:assert`; ad-hoc Node `.mjs` checks in `client/` |
| Deployment | Vercel config in `client/vercel.json`; Render/Neon referenced in project docs |

---

## 3. Existing Coastal District implementation

### 3.1 Entry points

- `client/src/scenes/CoastalDistrict/CoastalDistrict.jsx` — standalone Canvas wrapper for the dev-only `coastal.html` preview (OrbitControls, debug camera/bounds/stats).
- `client/src/scenes/CoastalDistrict/CoastalWorld.jsx` — Canvas-less world contents used by the **real game** in `App.jsx`. Mounts sky/fog, lights, `Ocean`, `TerrainMesh`, `Beach`, `River`, `Roads`, `Beachfront`, `ResidentialArea`, two `FireHazard` instances, optional bounds/stats.
- `client/src/coastalMain.jsx` / `client/coastal.html` — dev preview only; **not** emitted into `dist/` by the normal build.
- `App.jsx` owns `scene: "classroom" | "coastal"`. Mission 001 must complete before Mission 002 can start.

### 3.2 Coordinate system and world data (`terrain.js`)

`terrain.js` is explicitly documented as the single source of truth for geography, and the rest of the world samples it.

- World: **800 m × 800 m**, bounds `x/z = -400..400`, `TERRAIN_SEGMENTS = 100` → 8 m grid.
- Convention: `+X` east, `-X` west, `+Z` north/inland, `-Z` south toward the Arabian Sea, `y` metres above sea level.
- Coastline `z = -300`; dry beach `z = -300..-250`; coastal plain rises to ~26 m at `z = 400`.
- Harbour centre `(285, -250)`, 110 × 110 m basin, depth -2.4 m.
- River path from `(-60, 340)` to mouth `(200, -310)`, width 18 m, widened estuary south of `z = -140`.
- Hills centred `(-280, 250)`, radius 210 m, peak 72 m.
- Evacuation shelter coordinate `(-290, 290)`; town centre `(0, 0)`; residential centre `(-30, 200)` (constants only).
- Pure helpers: `getTerrainHeight`, `getMeshHeight` (bilinear sample of the rendered grid), `getTerrainType`, `getSlope`, `isRiverChannel`, `harborBasinFactor`, `riverCentreAtZ`, `riverWidthAtZ`, `getRiverSurfaceHeight`, `groundVariation`.
- `getMeshHeight()` is the key anti-floating mechanism: roads, props and the player sample the visible mesh rather than the analytic height.

### 3.3 Terrain, water and coastline

- `TerrainMesh.jsx`: one vertex-coloured `PlaneGeometry` (≈10k vertices, one draw call) with palette for seabed, wet/dry sand, riverbank, grass, hill grass, rock. One material; no textures.
- `Beach.jsx`: draped sand strip `x = -380..175`, `z = -300..-250`, offset 0.04 m above the mesh.
- `Ocean.jsx`: one 48 × 48 vertex plane, 1.8 × world size, animated in `useFrame` with two sine waves (~2.4k vertex writes per frame).
- `River.jsx`: flat water ribbon along a Catmull-Rom centreline, 90 samples, widened toward the estuary.

### 3.4 Roads, bridges and walkability

`roads.js` (data + pure helpers) and `Roads.jsx` (rendering) are separate, correctly named by case but easy to confuse in a case-insensitive editor.

- 16 road surfaces in **one connected component** (verified). Arterial coastal highway `z ≈ -180`, town spine `x = 0`, market street, harbour road, east district loop, three residential streets, cross street, hill access road, three beach access roads, beach promenade.
- Two river bridges derived from `riverCentreAtZ`: highway bridge at `z = -180`, market bridge at `z = 0`. Deck geometry and `bridgeDeckHeightAt()` share the same function, so visual and walkable decks agree. Rails and posts are rendered.
- Town-square roundabout and junction discs hide ribbon seams; harbour quay disc at `(250.3, -221.4)`.
- `Roads.jsx` builds ribbons that sample `getMeshHeight()` at every cross-section; sidewalks only on roads flagged `sidewalk: true` (highway, market street, town spine).
- `coastalBounds.js`: walkable box `x = -350..350`, `z = -270..350`; excludes deep water, harbour basin and open river; `getWalkableHeight()` returns mesh height; evacuation point imported from terrain.
- `isOnRoad()`, `isOnAnyRoad()`, `getRoadIntersections()`, `isOnBridgeDeck()` and `getBridgeDeckHeight()` are reusable for later collision/traffic systems.

### 3.5 Buildings and props

- `Beachfront.jsx`: 4 hotels (2–4 storeys with balcony bands), 6 beach shacks, 24 umbrellas, 3 harbour docks, 4 fishing boats, 4 fish-market stalls. All positioned with `getMeshHeight()`; shared module-level materials; deterministic layout in `useMemo`.
- `ResidentialArea.jsx`: ~40 houses across 3 streets + cross street, 15 street lamps; deterministic seeded RNG; shared wall/roof/plinth/pole/bulb materials; plinth sunk into slopes.
- `Building.jsx`: a more detailed generic building (hip roof, balconies, columns, windows, style colours). **Currently unused by any scene.**
- `BuildingTypes.js`: style palettes (`PORTUGUESE_COLONIAL`, `TROPICAL_MODERN`, `GOAN_CHURCH`, `HARBOR_INDUSTRIAL`, `RESIDENTIAL_PORTUGUESE`, `TROPICAL_RESORT`, `COMMERCIAL_MARKET`) and a colour variant helper. **Currently unused.**
- No building IDs, footprints, names, storey metadata, health/damage state or interaction hooks exist yet.

### 3.6 Player, camera, interaction and hazards

- `CoastalPlayer.jsx`: WASD/arrows, speed 7 m/s, terrain-following height from `getMeshHeight()`, bridge deck override, axis-sliding at water boundaries, rotation toward movement, throttled delta. **No building/prop collision.**
- `Player.jsx` (classroom): same movement pattern plus `clampToRoom`, `resolveObstacle`, `KeyC` cover, `KeyF` prop pickup, and server position updates. This is the existing interaction architecture to extend, not duplicate.
- `FollowCamera.jsx`: third-person easing, coastal offset `[0, 11, 16]`, look-at height 1.4, earthquake shake.
- `ZoneDetector.jsx` + `game/zoneDetection.js`: generic rectangle zones, fires once per entry; reused by both scenes.
- `coastalMission.js`: Mission 002 definition, 5 non-overlapping coastal zones, spawn `(0, -238)`, camera constants. Progress is **client-only in `sessionStorage`**; not persisted to the API.
- `hazards.js` + `FireHazard.jsx` + `WorldUpdater.jsx`: client-side fire registry, smoke/opacity/particle state, 10 Hz proximity check, `KeyF` extinguisher drain only in the classroom. Two static coastal fire visuals exist with no gameplay wiring.
- `Hud.jsx` has scene-aware slots; `SmokeUI` deliberately returns `null` outside the classroom; action prompts are only rendered in the classroom branch.

### 3.7 Multiplayer and server

- `services/multiplayer.js`: dynamic Colyseus SDK import, URL resolution, room `game_room`, throttled `move` messages (~18 Hz, skips unchanged transforms), `zoneEnter`, `sendAction`, state-change callback.
- `App.jsx` joins a room when a session exists; `myPlayerId` = `room.sessionId`; `RemotePlayer` avatars are interpolated.
- `gameRoom.js`: `SessionState`/`Player` schemas, join/leave, wildcard message handler, disaster and extinguisher message routing.
- `playerSchema.js` holds player transform, zone, cover, prop and disaster fields. **No world/building/road state** in the schema.
- `disasterServer.js` and `fireEventController.js` are module-level singletons; only `earthquake` and `fire` are valid disasters, broadcast to the room; no tsunami/flood/storm implementation (correctly out of scope for now).

---

## 4. District-by-district gap analysis

Legend: **Present** = working today; **Partial** = a seed/placeholder exists; **Missing** = not found in the repository.

| District | Present | Partial | Missing |
|---|---|---|---|
| **01 Beachfront** | Sea, sand/shoreline transitions, promenade, 4 hotels, 6 shacks, 24 umbrellas, 3 beach access roads, fish-market stalls | Harbour docks/boats physically overlap this district's southeast edge | Lifeguard towers, sunbeds, coconut trees, beach parking, streetlights on the promenade, signage, marked pedestrian access paths |
| **02 Residential** | ~40 varied houses, 3 streets + cross street, 15 lamps | Deterministic size/colour variation, slope-aware plinths | 2–3 storey apartments, doors/windows/balconies, compounds/gates/gardens, shops, sidewalks on residential roads, public water points, real intersections beyond junction discs |
| **03 Commercial** | Town square roundabout, Market Street, road-sidewalk treatment | `TOWN_CENTER` constant | Market/grocery/restaurant/café/pharmacy/ATM/bank/offices/retail buildings, bus stops, parking, crossings, traffic |
| **04 Fishing Harbour** | Basin, quay, 3 docks, 4 boats, 4 market stalls, two road approaches | Quay derived from terrain height | Harbour office, warehouses, storage, lighthouse, containers, cranes/equipment, signage |
| **05 Emergency Services** | — | — | Hospital, ambulance bay, fire station/trucks, police station, response centre, emergency parking/access roads/equipment. **None exist.** |
| **06 Hills & Evacuation** | Heightfield hill (72 m), hill access road, shelter coordinate + walkability constant | `EVACUATION_SHELTER` and `HILL_ACCESS_ROADS` data | Shelter building, forest, viewpoints, communication tower, walking trails, marked emergency routes |
| **07 River & Infrastructure** | River, estuary, banks, 2 bridges | harbour basin/quay | Drainage, pumping station, electrical infrastructure, parks, riverfront paths, connected service roads |

---

## 5. Existing reusable components (do not rewrite)

1. **`terrain.js`** — geography, height sampling, classification, river/hill helpers. Extend its constants; do not replace the heightfield.
2. **`roads.js` + `Roads.jsx`** — road definitions, bridge maths, walkability helpers, ribbon renderer. Extend `ALL_ROADS`/`BRIDGES`; regenerate junction markers as the network grows.
3. **`coastalBounds.js`** — water/boundary rules; extend with building footprints and safe zones.
4. **`game/collision.js`** — `resolveObstacle(position, radius, box)` works for any axis-aligned box; reuse for city buildings instead of writing a second collision system.
5. **`ZoneDetector` / `zoneDetection.js`** — generic zone rectangles, already scene-parameterised.
6. **`Building.jsx` / `BuildingTypes.js`** — unfinished but useful base for the modular building system in Milestone 3.
7. **`FireHazard.jsx` / `hazards.js` / `WorldUpdater.jsx`** — existing fire/smoke architecture; extend for fire spread rather than creating a new hazard framework.
8. **`services/multiplayer.js` + `gameRoom.js` + `playerSchema.js`** — authoritative room state and throttled movement; extend the schema additively.
9. **`FollowCamera.jsx`** — already supports coastal framing and disaster shake.
10. **`Hud.jsx` + slots** — prepared for scene-specific panels (Waiz's HUD work can attach here).
11. **`check-phase2.mjs`, `check-mission2.mjs`, `check-collision.mjs`** — existing headless data-layer tests; extend these rather than inventing a parallel test harness.
12. **Shared-material pattern** in `ResidentialArea.jsx` and `Beachfront.jsx` — module-level `MeshStandardMaterial` instances; use as the baseline for instancing later.

---

## 6. Incomplete systems

- `Building.jsx` / `BuildingTypes.js` are written but never imported; the visible buildings are bespoke box bodies plus cone roofs.
- Mission 002 progress is local-only (`sessionStorage`); only Mission 001 zones are validated/stored by the API (`server/src/constants/zones.js`).
- Coastal multiplayer is not visually complete: `App.jsx` renders `RemotePlayer` only in the classroom branch, and room join options always use classroom `PLAYER_SPAWN` even when `scene === "coastal"`.
- Coastal interaction: no `KeyF`/`KeyE` handlers in `CoastalPlayer`, no doors, no equipment, no interior entry, no action prompts in the coastal HUD.
- Disaster foundations exist only for earthquake (client camera shake) and fire (client registry + server broadcasts); there is no world-state damage model.
- `ActionPrompt.jsx` contains a note that its text is a placeholder for a production text solution.
- `coastal.html` still labels itself "Phase 2"; `client/dist/` bundles are stale relative to current source (including the HUD extraction).
- Street furniture (bins, benches, signs, cables, vehicles, trees, grass tufts) is absent.

---

## 7. Duplicate / conflicting implementations

| Item | Details | Recommendation |
|---|---|---|
| Zone lists | `game/zones.js` (classroom), `game/coastalMission.js` (coastal), `classroomLayout.js` `EXPLORATION_ZONES` (older radial version, unused), `server/src/constants/zones.js` (classroom IDs) | Keep one client geometry list per scene; `EXPLORATION_ZONES` is dead and can be left untouched until a cleanup milestone; server whitelist stays authoritative for Mission 001. |
| `roads.js` vs `Roads.jsx` | Data vs renderer — intentional, but case-only difference | Document explicitly; do not merge. |
| `Harbor` vs `Harbour` spelling | `HARBOR` in terrain, `HARBOR_ROAD`/`HARBOUR_QUAY`/`HARBOUR_ROAD` in roads | Pick one spelling for new city config; keep old exports as aliases for compatibility. |
| `Building.jsx` vs bespoke hotels/houses | Two parallel building approaches | Extend `Building.jsx` into the modular factory; migrate props incrementally. |
| Fire systems | Client `hazards.js` (`FireHazard`, particles) and server `fireEventController.js` (room events) | They are different layers; connect them rather than replacing either. |
| `ParticleSystem.jsx` vs `hazards.js` smoke pool | Both can emit smoke | `Classroom.jsx` uses `SmokeCloud` from `ParticleSystem.jsx`; use the existing per-scene choice, avoid a third system. |
| `ProgressBar.jsx`, `StatusIndicator.jsx` | Defined but unused (noted in `ARCHITECTURE_REPORT.md`) | Reuse for the planned city/panic HUD panels where they fit. |
| Ad-hoc scripts | `client/check-*.mjs` and `probe-*.mjs` are outside `package.json` scripts; some reference obsolete debug hooks | Fold the useful checks into documented npm scripts during later testing milestones. |

---

## 8. Performance concerns (baseline, not yet measured in-browser)

- `Ocean.jsx` rewrites ~2.4k vertex Y values and flags the buffer every frame. A shader-based wave or reduced update rate would be cheaper; keep the visual budget in mind before adding water effects.
- `FireHazard.jsx` allocates 100–300 particles per instance and calls `hazard.update()` every frame (two coastal instances today). Avoid unbounded growth when fires are added.
- `ResidentialArea.jsx` and `Beachfront.jsx` create a new geometry per mesh even though materials are shared. Roughly 120+ small house meshes are already present; adding interiors/details without instancing will multiply draw calls.
- `Building.jsx` creates geometry/material in `useMemo` keyed on the `size` array and `materialOverrides` object; inline arrays/objects from callers would recreate them on every render. Pass stable values or memoise upstream.
- `SceneStats` traverses the whole scene every 700 ms in DEV only — acceptable, but keep it DEV-gated.
- `check-phase2.mjs` reports an 8 m grid cell step up to 4.40 m; stone/stair details must be snapped to `getMeshHeight()` or they will clip.
- Multiplayer is already throttled (~18 Hz) with unchanged-transform skipping; preserve this. Do not send building/world state per frame.
- `App.jsx` avoids 60 Hz React re-renders via refs and `shallowEqual`; `WorldUpdater` checks hazards at 10 Hz. Preserve these patterns for city interactions.
- Server `disasterServer` / `fireEventController` are singletons holding one `room` reference; with more than one Colyseus room, the last room wins. Must be addressed when disaster state becomes per-room.
- Client `dist/` is committed and stale; verify deployment builds from source rather than serving stale bundles.

**No FPS/draw-call/memory numbers are claimed in this audit.** The only verified structural counts are: 16 roads / 1 component, 84 data-layer checks, 23 mission checks, 100 × 100 terrain grid, 48 × 48 ocean grid.

---

## 9. Suggested architecture for the city milestones

```
client/src/city/                      (new, Milestone 1+)
  cityLayout.js       -> DISTRICTS, LANDMARKS, EVAC_ROUTES, ROAD_NAMES
  buildingCatalog.js  -> stable IDs, footprint, style, storeys, tags, exposure
  interactables.js    -> ID, position, type, radius, action (uses existing F-key pattern)
  cityCollision.js    -> building footprints -> boxes for resolveObstacle()
  hazardZones.js      -> flood/coastal/fire/evacuation polygons (Milestone 7)

client/src/scenes/CoastalDistrict/    (extend, do not replace)
  terrain.js, roads.js, coastalBounds.js stay authoritative
  Roads.jsx, TerrainMesh.jsx, Beach.jsx, River.jsx, Ocean.jsx stay
  new: CommercialArea.jsx, Harbour.jsx, EmergencyServices.jsx,
       HillsEvacuation.jsx, RiverInfrastructure.jsx, CityDetails.jsx,
       Interior.jsx (Milestone 5)

client/src/game/
  coastalMission.js  -> extend zone list from cityLayout.js
  zoneDetection.js   -> unchanged; consume new zone arrays

server/src/
  multiplayer/playerSchema.js -> additive fields only (scene, zone, interaction state)
  multiplayer/gameRoom.js     -> per-room disaster state, validated messages
  disasters/*                 -> extend with data structures, not full disasters yet
```

Design rules derived from the audit:

1. **One geography source**: `terrain.js` + a new central `cityLayout.js`; no scattered landmark coordinates.
2. **One collision primitive**: rectangle footprints fed into `resolveObstacle()`; bridge/water rules stay in `roads.js`/`coastalBounds.js`.
3. **One interaction path**: extend the existing key handler pattern; no second input system.
4. **Stable IDs everywhere**: buildings, roads, shelters and interactables need IDs before damage/health state can work.
5. **Additive multiplayer schema**: new fields only; never persist per-frame player positions to PostgreSQL. Mission progress remains server-authoritative via the existing API.
6. **Shared resources**: module-level materials/geometries, instancing for repeated vegetation/props, LOD via drei `<Detailed>` as already proven in `ClassroomLOD.jsx`.
7. **Tests alongside data**: extend `check-phase2.mjs` / `check-mission2.mjs` with connectivity, overlap, entry and route assertions at each milestone.

---

## 10. Recommended development order

Follow the user-defined milestone sequence; this audit only identifies dependencies:

1. **M1 Master layout** — adopt/extend the 800 m world; author `cityLayout.js` with 7 district bounds, landmarks, road/pedestrian/emergency routes; no terrain replacement.
2. **M2 Roads** — extend `roads.js` for commercial/harbour/emergency streets and riverfront paths; keep the single connected component; verify bridge alignment and terrain hugging.
3. **M3 Buildings** — turn `Building.jsx` + `BuildingTypes.js` into a configurable factory; add all 13 building types; register IDs/footprints/styles; prepare structural parts for damage.
4. **M4 Environment** — instanced coconut trees/vegetation, benches, bins, signs, poles, vehicles, harbour equipment; shared materials; draw-call budget checks.
5. **M5 Interiors/interactions** — extend the existing `F`-key pattern; hospital/fire/police first; real effects (ammo, first aid, info boards), no fake prompts.
6. **M6 Collision/exploration** — feed building footprints into `resolveObstacle`, render coastal remote players, use coastal spawn in room join, test all districts + bridge + water + entry/exit.
7. **M7 Disaster-ready data** — building health/structural parts, road blockage, bridge condition, infra condition, evacuation/safe/flood/coastal zones; per-room state; still no full disasters.
8. **M8 Performance** — instancing, LOD, lighting/shadow tuning, React/network audits; record **actual** measurements in `CITY_PERFORMANCE_REPORT.md`.
9. **M9 Final documentation** — acceptance checklist in `CITY_FINAL_REPORT.md`; do not claim completion while criteria remain unmet.

---

## 11. Pre-existing working-tree changes (not mine, not touched)

At the start of this milestone the following security-related changes were already present. They belong to another workstream and must stay separate from city commits:

- Modified: `SECURITY_PROGRESS.md`, `client/src/App.jsx`, `client/src/services/api.js`, `server/src/app.js`, `server/src/config/auth.js`, `server/src/controllers/healthController.js`, `server/src/controllers/sessionController.js`, `server/src/middleware/notFound.js`, `server/src/routes/sessionRoutes.js`, `server/src/services/authService.js`, `server/src/services/missionService.js`, `server/src/services/playerService.js`, `server/src/services/sessionService.js`, `server/tests/sessionApi.test.js`, `server/tests/sessionAuthIntegration.test.js`.
- Untracked: `server/src/middleware/sessionAccess.js`, `server/tests/logging.test.js`, `server/tests/sessionAuthorization.test.js`.

---

## 12. Acceptance criteria still unmet for the "complete city"

The city is **not** complete today. The following are required before final acceptance:

- All seven districts visually present, distinct and connected.
- No walk-through buildings; no floating/underground props; bridges and water boundaries correct.
- Important emergency buildings identifiable, reachable and usable.
- Coastal multiplayer avatars and spawn correct.
- Documented performance measurements at 1/5/10 players.
- Disaster-ready data structures in place without implementing full disasters.
- All milestone docs updated and no acceptance criterion left silently unchecked.

---

## 13. Next step

**Awaiting explicit approval to start Milestone 1 — City Master Layout.** No source code has been modified in Milestone 0.
