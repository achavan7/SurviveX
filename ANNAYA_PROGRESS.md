# SurviveX — Annaya Progress Log (3D Environment, Fire Visuals & World Design)

**Owner:** Annaya  
**Branch:** `feature/annaya-environment`  
**Module:** 3D Environment, Fire Visuals & World Design

---

## Milestone 1 — Understand the 3D Environment

### 1. React Three Fiber (R3F) Setup
- **Entry & Shared Canvas (`client/src/App.jsx`):**
  - Renders one full-screen `<Canvas shadows dpr={[1, 1.5]} ...>` with `fov: 50`, `near: 0.1`, `far: 3000`.
  - Switches between two 3D worlds inside the same `<Canvas>` via `scene` state: `"classroom"` (Mission 001) and `"coastal"` (Mission 002).
  - Frame-loop (`useFrame`) logic lives exclusively inside `<Canvas>` child components (`Player`, `CoastalPlayer`, `FollowCamera`, `ZoneDetector`, `WorldUpdater`, `RemotePlayer`, `ActionPrompt`, `Ocean`, `CoastalDistrict/FireHazard`).
  - Standalone dev preview wrapper exists in `client/src/scenes/CoastalDistrict/CoastalDistrict.jsx` (with `OrbitControls` and optional `debugStats`).

### 2. Classroom Environment (`client/src/scenes/Classroom.jsx` & `classroomLayout.js`)
- **Dimensions & Layout:** Classroom (`18 × 16 × 7`, `x: -9..9`, `z: -8..8`) connected to an extended hallway (`hallwayDepth: 20`, total `z: -8..28`).
- **Shared Geometry & LOD:** Merged classroom+hallway floor and side walls (`sideWallGeometry`, `sideWallMaterial`), shared window glass/frame geometries & materials, and `<Detailed>` LOD wrappers in `client/src/components/ClassroomLOD.jsx` (`TeacherDeskLOD` at 20 m, `FireExtinguisherLOD` at 18 m).
- **Interactive Props & Hazards:** `EMERGENCY_PROPS` defines `extinguisher-1` at `[8.5, 0.5, 15]`. `hazardsRegistry` (`client/src/game/hazards.js`) manages `FireHazard` instances (`"fire-hallway"`) and `SmokeParticleSystem`, paired with `SmokeCloud` (`client/src/components/ParticleSystem.jsx`) and `WorldUpdater.jsx`.

### 3. Coastal Terrain & Mission (`terrain.js` & `coastalMission.js`)
- **`client/src/scenes/CoastalDistrict/terrain.js`:**
  - Single source of truth for the `800 m × 800 m` world (`WORLD_BOUNDS: -400..400` on X and Z) sampled on a `100 × 100` grid (`8 m` cells) via `getMeshHeight()` so roads, buildings, props, and player movement share exact surface heights.
  - Defines `SEA_LEVEL = 0`, southern Arabian Sea (`z < -300`), sandy beach ramp (`z: -300..-250`), eastern winding river valley (`RIVER.PATH` widening south of `z = -140`), southeast fishing harbour basin (`HARBOR.CENTER: { x: 285, z: -250 }`), and northwest rolling hills (`HILLS.CENTER: { x: -280, z: 250 }`, `PEAK: 72`).
- **`client/src/game/coastalMission.js`:**
  - Defines Mission `002` (`"Explore the Coastal District"`), `COASTAL_SPAWN` at `{ x: 0, z: -238 }`, coastal camera framing (`COASTAL_CAMERA_OFFSET: [0, 11, 16]`, `COASTAL_LOOK_AT_HEIGHT: 1.4`), and five non-overlapping discovery zones: `coastal-promenade`, `coastal-highway`, `coastal-town-square`, `coastal-bridge`, and `coastal-harbour`.

### 4. Camera, Lighting & Player Movement
- **Camera (`client/src/components/FollowCamera.jsx`):** Smooth third-person follow camera using frame-rate-independent exponential easing (`1 - Math.exp(-FOLLOW_SPEED * delta)`), default classroom offset `[0, 8, 10.5]`, coastal offset `[0, 11, 16]`, and earthquake shake jitter (respecting `reduceMotion`).
- **Lighting:**
  - *Classroom:* `ambientLight` (`0.6`), `hemisphereLight` (`#DCEEFF` / `#B7AE9C`, `0.45`), and shadow-casting `directionalLight` (`1.7`, `1024×1024` shadow map).
  - *CoastalWorld:* `#a9cede` background, distance `<fog args={["#c2dbe6", 380, 1500]} />`, `hemisphereLight` (`0.75`), `ambientLight` (`0.25`), and `directionalLight` (`2.1`, `#fff2dc`, `2048×2048` shadow map).
- **Player Movement:**
  - *Classroom (`Player.jsx`):* `MOVE_SPEED = 4`, clamped to `ROOM_BOUNDS`, resolved against `OBSTACLES` (teacher desk + 3×3 `DESKS` grid), supports `[C]` cover near desks and `[F]` prop interaction, syncs transforms via `multiplayerClient.sendMove`.
  - *Coastal (`CoastalPlayer.jsx`):* `MOVE_SPEED = 7`, follows `getBridgeDeckHeight(x, z) ?? getMeshHeight(x, z)`, enforces walkability (`coastalBounds.js`) and building/prop AABB collisions (`coastalObstacles.js`), and supports `[F]` interactables (`interactables.js`).

### 5. Existing Environmental Assets Inventory (`client/src/scenes/CoastalDistrict/` & `client/src/game/`)
- **Terrain & Water:** `TerrainMesh.jsx`, `Ocean.jsx` (vertex-animated 48×48 sea plane), `Beach.jsx`, `River.jsx`.
- **Roads & Infrastructure:** `roads.js` & `Roads.jsx` (14 existing roads + 10 planned roads + 2 river bridges + harbour quay).
- **Buildings & Interiors:** `buildingCatalog.js` (39 catalogued structures), `Building.jsx`, `BuildingTypes.js`, `buildingGeometry.js`, `CityBuildings.jsx`, `ResidentialArea.jsx`, `Beachfront.jsx`, `Interior.jsx`, `BuildingInteriors.jsx`, `interactables.js`.
- **World Details & Props:** `Vegetation.jsx`, `StreetFurniture.jsx`, `BeachDetails.jsx`, `HarbourDetails.jsx`, `ResidentialDetails.jsx`, `HillRiverDetails.jsx`.
- **Hazards, Damage & Optimization Helpers:** `client/src/game/hazards.js` (`FireHazard`, `SmokeParticleSystem`, `HazardsRegistry`), `CoastalDistrict/FireHazard.jsx` (coastal point-particle fires), `CoastalDistrict/damage.js`, `CoastalDistrict/DisasterManager.jsx`, `CoastalDistrict/LODManager.jsx`, and `client/src/components/PerformanceOptimizer.jsx`.

---

## Coastal Environment Development Tasks & Milestone Audit

Inspection of `origin/main` (through PR `#23`) and `feature/ananya-fire-hazard` shows which parts of the 7-milestone roadmap already exist and what remains to be built:

| Milestone | Scope | Current Status in Repo |
|---|---|---|
| **M1 — Understand the 3D Environment** | Inspect R3F, Classroom, `terrain.js`, `coastalMission.js`, camera/lighting/player, assets; write `ANNAYA_PROGRESS.md` | **Complete** (documented in this file) |
| **M2 — Coastal Terrain & Geography** | Landmass, ocean, beach, river, harbour, hills, collision preservation | **Already in `origin/main`** (`terrain.js`, `TerrainMesh.jsx`, `Ocean.jsx`, `Beach.jsx`, `River.jsx` via PRs `#9`–`#11`; verified by `check-phase2.mjs`) |
| **M3 — Roads & Buildings** | Road network, residential, hotels, market, warehouses, bridges, hospital, police, school, shelter | **Already in `origin/main`** (`roads.js`, `Roads.jsx`, `buildingCatalog.js`, `Building.jsx`, `CityBuildings.jsx`, `ResidentialArea.jsx`, `Beachfront.jsx` via PRs `#11`, `#20`–`#21`) |
| **M4 — Environment & World Details** | Palms, vegetation, streetlights, signs, boats, benches, beach & harbour details | **Already in `origin/main`** (`Vegetation.jsx`, `StreetFurniture.jsx`, `BeachDetails.jsx`, `HarbourDetails.jsx`, `ResidentialDetails.jsx`, `HillRiverDetails.jsx` via PR `#20`) |
| **M5 — Fire Visual System** | Interactive `FireHazard.jsx`, intensity-driven `ParticleSystem.jsx`, smoke visuals, classroom fire mesh + trigger zone, server event sync | **Implemented on `feature/ananya-fire-hazard` (`57aae36`)** (`fireSpread.js`, `components/FireHazard.jsx`, `ParticleSystem.jsx`, `Classroom.jsx`, `multiplayer.js`, `WorldUpdater.jsx`, `App.jsx`, `check-fire-system.mjs`) |
| **M6 — Lighting & Atmosphere** | Sky/daylight enhancement, shadows, building materials polish, coastal ambience, environmental audio (`gameSettings.js`) | **Remaining** — `CoastalWorld.jsx` uses flat `#a9cede` background and `gameSettings.js` notes no audio engine is wired yet |
| **M7 — Environment Optimization** | Instancing repeated props/vegetation, real LOD wiring, Coastal shadow map & rendering overhead reduction | **Remaining** — `Vegetation.jsx` / `StreetFurniture.jsx` create individual `new THREE.Mesh` draw calls, `LODManager.jsx` hooks are stubs, and `CoastalWorld.jsx` uses a `2048×2048` shadow map without `PerformanceOptimizer` |

### Specific Tasks Identified for Milestones 6 & 7
1. **Lighting & Sky Atmosphere (M6):** Upgrade `CoastalWorld.jsx` with procedural coastal sky/sun atmosphere, tuned directional shadow bounds/intensity, and warm Goa-style daylight material consistency across `BuildingTypes.js` / `CoastalWorld.jsx` while keeping `Classroom.jsx` intact.
2. **Environmental Audio Engine (M6):** Add a lightweight Web Audio API soundscape (coastal ocean surf, wind breeze, fire crackle) respecting `gameSettings` (`masterVolume`, `alertsVolume`, `muted`) in `App.jsx`.
3. **Instancing Repeated Environmental Objects (M7):** Convert high-count individual `THREE.Mesh` objects in `Vegetation.jsx` (and repeated streetlights/props in `StreetFurniture.jsx` / detail components) into `<instancedMesh>` batches to drastically cut draw calls.
4. **LOD & Renderer Optimization (M7):** Replace stubbed hooks in `LODManager.jsx` with working distance-based visibility/detail logic, wire `PerformanceOptimizer.jsx` / `1024×1024` shadow map sizing in `CoastalWorld.jsx`, and verify player movement & collisions (`check-collision.mjs`, `check-phase2.mjs`, `check-city-layout.mjs`, and live browser check).

