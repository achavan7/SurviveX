# SURVIVEX — Coastal District 001: City Master Plan

Status: **Milestone 2 complete — planned roads are live; buildings and interiors are not built yet.**
Date: 2026-12-02
Branch: `aditya/main_work`

This is the implementation reference for the seven-district city. The executable
source of truth is:

- `client/src/scenes/CoastalDistrict/cityLayout.js` — districts, landmarks, road
  plan, evacuation routes and emergency response routes.
- `client/src/scenes/CoastalDistrict/terrain.js` — geography, heightfield,
  coastline, river, hills, harbour and world bounds.
- `client/src/scenes/CoastalDistrict/roads.js` — authoritative existing and
  planned road geometry, bridges, quays, junctions and road/bridge helpers.
- `client/src/scenes/CoastalDistrict/coastalBounds.js` — walkable bounds and
  water rules.

`cityLayout.js` does **not** render, replace terrain or duplicate road geometry.
It imports the live road constants from `roads.js`; it stores literal
coordinates only for planned landmarks and planning metadata that do not exist
in the road/terrain data yet.

Verification for this plan:

```bash
cd client
node check-city-layout.mjs
```

Current result: **199 checks passed**.

---

## 1. Coordinate system and world frame

Inherited from `terrain.js`:

| Axis | Direction |
|---|---|
| `+X` | east |
| `-X` | west |
| `+Z` | north / inland |
| `-Z` | south / toward the Arabian Sea |
| `y` | metres above sea level |

| World value | Coordinate |
|---|---|
| World size | `800 m × 800 m` |
| World bounds | `x = -400..400`, `z = -400..400` |
| Walkable bounds | `x = -350..350`, `z = -270..350` |
| Coastline | `z = -300` |
| Dry beach | `z = -300..-250` |
| Town centre | `(0, 0)` |
| Evacuation shelter | `(-290, 290)` |
| Harbour centre | `(285, -250)` |
| Hill centre | `(-280, 250)` |

The rendered terrain is a 100 × 100 grid (8 m cells). New city props must sample
`getMeshHeight()` or `getTerrainHeight()`; they must not assume a flat surface.

---

## 2. District structure

Six districts are rectangles. District 07 is a 45 m corridor around
`RIVER.PATH`, because the river, bridges and infrastructure follow the river
rather than a box. When the river corridor overlaps a rectangle, `getDistrictAt()`
returns D07 first so water/bridge infrastructure is not misclassified as a
building district.

| ID | District | Shape | Bounds / corridor | Rectangle area | Exposure |
|---|---|---|---|---|---|
| D01 | Beachfront | rectangle | `x -350..150`, `z -300..-160` | 70,000 m² | tsunami, storm surge, coastal flood |
| D02 | Residential Area | rectangle | `x -150..80`, `z 100..300` | 46,000 m² | structural damage, blocked streets |
| D03 | Commercial Area | rectangle | `x -90..150`, `z -160..100` | 62,400 m² | crowd evacuation, fire, road congestion |
| D04 | Fishing Harbour | rectangle | `x 225..360`, `z -300..60` | 48,600 m² | tsunami, storm surge, flood |
| D05 | Emergency Services | rectangle | `x -340..-160`, `z -150..90` | 43,200 m² | must remain accessible |
| D06 | Hills & Evacuation | rectangle | `x -350..-150`, `z 100..400` | 60,000 m² | landslide, restricted access |
| D07 | River & Infrastructure | corridor | 45 m either side of `RIVER.PATH` | — | river flood, bridge damage, drainage overflow |

Total rectangle area: **330,200 m²**, excluding the river corridor.

### 2.1 District character

- **D01 Beachfront** — sea, sand, promenade, hotels/shacks and the coastal
  highway. Highest tsunami/storm-surge exposure; lifeguard towers and beach
  parking are planned along this edge.
- **D02 Residential Area** — existing houses and three residential streets plus
  the Church Cross Street connector. New shops, a public water point and an
  apartment block are planned.
- **D03 Commercial Area** — town square, Market Street, market hall, shops,
  bank/ATM, pharmacy, café, offices, bus stop and parking. This is the main
  crowd-evacuation district.
- **D04 Fishing Harbour** — basin, quay, docks, boats, fish market, warehouses,
  container yard, crane and lighthouse. The working waterfront is exposed to
  both the sea and the river mouth.
- **D05 Emergency Services** — hospital, ambulance bay, fire station, police
  station, response centre and emergency parking. The district must stay
  reachable during disasters.
- **D06 Hills & Evacuation** — elevated forest, viewpoints, communication tower,
  hill houses and the existing evacuation shelter at `(-290, 290)`.
- **D07 River & Infrastructure** — river channel, banks, two existing bridges,
  pumping station, drainage outfall, substation, riverfront parks and paths.

### 2.2 District adjacency

- D01 meets D03 along `z = -160` and reaches the coast at `z = -300`.
- D02 meets D03 along `z = 100`.
- D02 and D06 meet along `x = -150`.
- D05 and D03 are separated by a small service gap (`x -160..-90`); the planned
  Emergency Link Road crosses it.
- D03 and D04 are separated by the river corridor; the two existing bridges and
  the planned riverfront roads connect to those crossings.
- D06 is the high-ground evacuation receiver for every district.

### 2.3 Schematic map (not to scale)

```text
                         +Z  north / inland
       x=-350     x=-150      x=80   x=150   x=225      x=360
z=+400  +-----------+-----------+----------------------------+
        |    D06    |    D02    |       D07 river            |
        |  Hills &  | Residential|      corridor (45 m)      |
        | Evacuation|   streets  |          \                 |
        |  shelter  |            |           \                |
z=+100  +-----------+-----------+------------\---------------+
        |    D05    |    D03    |             \    D04       |
        | Emergency | Commercial|              \  Fishing     |
        | Services  |  (0, 0)   |               \ Harbour    |
z=-150  +-----------+-----------+----------------\           |
        |          D01 Beachfront                  \          |
        |       sea / sand / promenade               \        |
z=-300  +---------------------------------------------\-------+
                         -Z  south / Arabian Sea

Key:  D01 Beachfront        D05 Emergency Services
      D02 Residential       D06 Hills & Evacuation
      D03 Commercial        D07 River & Infrastructure
      D04 Fishing Harbour
```

The map is a schematic. Exact boundaries and corridor distances are in the
table above and in `cityLayout.js`.

---

## 3. Landmarks

`status: "existing"` means the feature or anchor already exists in the code and
scene. The evacuation shelter is currently a coordinate/config anchor; its
building model is still planned. `status: "planned"` is a placement decision for
later milestones; footprints and models are not built yet.

### 3.1 Existing anchors

| ID | Landmark | District | Position | Source |
|---|---|---|---|---|
| `coastal-promenade` | Beachfront Promenade | D01 | `(-150, -248)` | existing promenade |
| `hotel-cluster` | Beachfront Hotels | D01 | `(-170, -226)` | existing hotels |
| `town-square` | Town Square | D03 | `(0, 0)` | `TOWN_CENTER.CENTER` |
| `harbour-quay` | Fishing Harbour Quay | D04 | `(250.3, -221.4)` | `HARBOUR_QUAY` |
| `harbour-basin` | Harbour Basin | D04 | `(285, -250)` | `HARBOR.CENTER` |
| `residential-streets` | Residential Streets | D02 | `(-30, 200)` | existing residential area |
| `evacuation-shelter` | Hill Evacuation Shelter | D06 | `(-290, 290)` | `EVACUATION_SHELTER.LOCATION` |
| `hill-centre` | Hill Summit | D06 | `(-280, 250)` | `HILLS.CENTER` |
| `highway-bridge` | Highway River Bridge | D07 | `(191.7, -180)` | midpoint of `BRIDGES[0]` |
| `market-bridge` | Market River Bridge | D07 | `(196.9, 0)` | midpoint of `BRIDGES[1]` |

### 3.2 D01 Beachfront — planned

| ID | Landmark | Kind | Position |
|---|---|---|---|
| `lifeguard-west` | Lifeguard Tower West | lifeguard tower | `(-260, -268)` |
| `lifeguard-east` | Lifeguard Tower East | lifeguard tower | `(-40, -268)` |
| `beach-restaurant` | Beach Restaurant | restaurant | `(-190, -235)` |
| `beach-cafe` | Beach Café | café | `(60, -232)` |
| `beach-parking` | Beach Parking | parking | `(-300, -210)` |

### 3.3 D02 Residential Area — planned

| ID | Landmark | Kind | Position |
|---|---|---|---|
| `community-water` | Public Water Point | water point | `(-20, 180)` |
| `neighbourhood-shop` | Neighbourhood Shop | shop | `(-100, 120)` |
| `apartment-block` | Apartment Block | apartment | `(40, 240)` |

### 3.4 D03 Commercial Area — planned

| ID | Landmark | Kind | Position |
|---|---|---|---|
| `market-hall` | Main Market Hall | market | `(-45, 20)` |
| `grocery` | Grocery Store | shop | `(40, 40)` |
| `pharmacy` | Pharmacy | pharmacy | `(60, -40)` |
| `bank-atm` | Bank & ATM | bank | `(-60, -60)` |
| `commercial-cafe` | Town Café | café | `(30, 70)` |
| `bus-stop` | Town Bus Stop | bus stop | `(10, -150)` |
| `commercial-parking` | Market Parking | parking | `(60, -120)` |
| `office-block` | Office Block | office | `(120, 30)` |

### 3.5 D04 Fishing Harbour — planned

| ID | Landmark | Kind | Position |
|---|---|---|---|
| `harbour-office` | Harbour Office | office | `(265, -190)` |
| `warehouse-a` | Fish Warehouse A | warehouse | `(300, -150)` |
| `warehouse-b` | Fish Warehouse B | warehouse | `(320, -180)` |
| `lighthouse` | Harbour Lighthouse | lighthouse | `(345, -270)` |
| `container-yard` | Container Yard | storage | `(310, -120)` |
| `harbour-crane` | Harbour Crane | crane | `(270, -205)` |

### 3.6 D05 Emergency Services — planned

| ID | Landmark | Kind | Position |
|---|---|---|---|
| `hospital` | District Hospital | hospital | `(-280, -60)` |
| `ambulance-bay` | Ambulance Bay | ambulance bay | `(-255, -55)` |
| `fire-station` | Fire Station | fire station | `(-310, -20)` |
| `police-station` | Police Station | police station | `(-215, -90)` |
| `response-centre` | Emergency Response Centre | response centre | `(-275, 40)` |
| `emergency-parking` | Emergency Parking | parking | `(-245, -110)` |

### 3.7 D06 Hills & Evacuation — planned

| ID | Landmark | Kind | Position |
|---|---|---|---|
| `communication-tower` | Communication Tower | tower | `(-250, 330)` |
| `viewpoint-west` | West Viewpoint | viewpoint | `(-320, 180)` |
| `viewpoint-east` | East Viewpoint | viewpoint | `(-200, 220)` |
| `hillside-house-a` | Hillside House A | house | `(-180, 195)` |
| `hillside-house-b` | Hillside House B | house | `(-235, 220)` |

### 3.8 D07 River & Infrastructure — planned

| ID | Landmark | Kind | Position |
|---|---|---|---|
| `pumping-station` | Water Pumping Station | pumping station | `(145, 80)` |
| `drainage-outfall` | Drainage Outfall | drainage | `(180, -120)` |
| `electrical-substation` | Electrical Substation | substation | `(230, 60)` |
| `river-park-west` | West Riverfront Park | park | `(135, 120)` |
| `river-park-east` | East Riverfront Park | park | `(235, -40)` |

All 38 planned landmarks are verified to sit inside their declared district and
on land/low hill (positive terrain height, below 100 m).

---

## 4. Road plan

### 4.1 Existing surfaces (authoritative in `roads.js`)

There are **16 existing surfaces**: 14 roads plus 2 bridges. Milestone 2 added
10 planned surfaces, giving **26 rendered surfaces** in one connected component:
24 road/pedestrian ribbons plus 2 bridges.

| Group | Surfaces |
|---|---|
| Primary | Coastal Highway, Town Spine, Market Street, Harbour Access Road, East District Loop, Hill Access Road |
| Residential | Maple Street, Oak Street, Palm Street, Church Cross Street |
| Beach/pedestrian | Beachfront Promenade, Beach Access West, Beach Access Central, Beach Access East |
| Bridges | Highway River Bridge `(168.6, -180) → (214.7, -180)`; Market River Bridge `(175.9, 0) → (217.9, 0)` |

Existing road coordinates are not duplicated in `cityLayout.js`; the plan refers
to the road IDs and constants that already define them.

### 4.2 Planned roads and paths

These are the 10 new surfaces added in Milestone 2. Their geometry now lives in
`roads.js` as named constants and is exported through `PLANNED_ROADS` and
`ALL_ROADS`; `cityLayout.js` imports those constants instead of keeping a second
copy of the waypoints.

| ID | Name | Group | Connects | Live waypoints |
|---|---|---|---|---|
| `emergency-access` | Emergency Access Road | emergency | D01, D05 | `(-310,-20) → (-255,-60) → (-260,-110) → (-260,-180)` |
| `emergency-link` | Emergency Link Road | emergency | D05, D03 | `(-255,-60) → (-160,-60) → (-80,-60) → (0,-60)` |
| `commercial-loop` | Commercial Loop | collector | D03 | `(-60,-120) → (60,-120) → (120,-80) → (120,40) → (40,70) → (-60,60) → (-60,-120)` |
| `beach-service-road` | Beach Service & Parking Road | service | D01 | `(-300,-200) → (-240,-200) → (-120,-200) → (90,-200) → (120,-200)` |
| `riverfront-west-road` | West Riverfront Road | collector | D02, D07, D03 | `(60,200) → (80,200) → (100,210) → (115,190) → (145,140) → (150,100) → (150,40) → (150,-20) → (150,-80) → (150,-140) → (145,-159)` |
| `riverfront-east-road` | East Riverfront Road | collector | D07, D04 | `(235,40) → (235,-40) → (240,-120) → (250,-180) → (232,-196)` |
| `hillside-spur` | Hillside House Spur | residential | D06 | `(-200,212) → (-180,195) → (-235,220) → (-250,250)` |
| `town-square-paths` | Town Square Pedestrian Links | pedestrian | D03 | `(-24,0) → (0,-24) → (24,0) → (0,24) → (-24,0)` |
| `riverfront-path` | Riverfront Walking Path | pedestrian | D02, D07 | `(45,260) → (60,260) → (75,250) → (105,210) → (130,170) → (145,120) → (150,60) → (155,0) → (160,-80) → (165,-150)` |
| `hill-walking-trail` | Hill Walking Trail | pedestrian | D06 | `(-290,290) → (-250,270) → (-220,240) → (-200,220)` |

Every planned surface:

- has at least two waypoints;
- avoids deep water, the harbour basin and the open river channel;
- is mostly inside mapped districts;
- reaches every district listed in `connects`;
- has a unique ID and a unique surface name;
- has a positive width and is included in `ALL_ROADS`;
- does not duplicate an existing road ID.

### 4.2.1 Renderer and junction integration

Milestone 2 extends the existing ribbon renderer in `Roads.jsx`; it does not add
a second road system.

- `EXISTING_ROADS` preserves the original 14-road order, and `PLANNED_ROADS`
  adds the 10 new surfaces. `ALL_ROADS` is the renderer's single list.
- Every ribbon samples `getMeshHeight()` at both shoulders, so the new roads
  follow the terrain instead of floating.
- Pedestrian surfaces (`type: "pedestrian"`) use the promenade material and a
  lower lift. The Commercial Loop also renders sidewalks from its existing
  `sidewalk: true` flag.
- Stable keys use `road.id ?? road.name`.
- Twelve junction markers were added at the new seams: emergency access at the
  coastal highway, the emergency services hub, emergency link at Town Spine,
  the Commercial Loop's four connections, the three beach-service access
  points, the two west-riverfront connections, the east-riverfront/harbour
  junction and the hillside spur.
- Bridge geometry, bridge-deck height, rails and the two existing river
  crossings are unchanged.

The west riverfront road/path are deliberately on the west bank. They do not
cross the river without a bridge. The two existing bridges remain the only
vehicle crossings.

### 4.3 Road hierarchy

- **Primary/arterial**: Coastal Highway, Town Spine, Market Street, Harbour
  Access Road, East District Loop, Hill Access Road.
- **Secondary/collector**: emergency access/link, commercial loop, beach service
  road, west/east riverfront roads.
- **Residential**: Maple, Oak, Palm, Church Cross, hillside spur.
- **Pedestrian**: promenade, beach access paths, town-square links, riverfront
  path, hill trail.
- **Bridges**: Highway River Bridge and Market River Bridge.

---

## 5. Evacuation routes

All evacuation routes end at the hill shelter `(-290, 290)` and use existing
walkable roads or bridge decks until the final shelter pad.

| ID | Route | Start | Via | End |
|---|---|---|---|---|
| `evac-beachfront` | Beachfront → Hill Shelter | `(-120, -247)` | Beach Access Central, Coastal Highway, Town Spine, Hill Access Road | shelter |
| `evac-harbour` | Harbour → Hill Shelter | `(250.3, -221.4)` | Harbour Access Road, Highway River Bridge, Coastal Highway, Town Spine, Hill Access Road | shelter |
| `evac-commercial` | Town Centre → Hill Shelter | `(0, 0)` | Town Spine, Hill Access Road | shelter |

The shelter pad itself is just off the end of the Hill Access Road, so the route
check validates the road/bridge portion separately from the final shelter
endpoint.

---

## 6. Emergency response routes

These are the primary service routes for Milestone 2 road construction and
Milestone 7 disaster wiring. They must remain passable when normal streets are
blocked.

| ID | Route | Start | Via | End |
|---|---|---|---|---|
| `response-hospital-harbour` | Hospital → Harbour incident | `(-255, -60)` | Emergency Link Road, Town Spine, Market Street, Market River Bridge, East District Loop | `(250.3, -221.4)` |
| `response-fire-station-beach` | Fire Station → Beachfront incident | `(-310, -20)` | Emergency Access Road, Coastal Highway, Beach Access West | `(-240, -247)` |

Both routes are verified to start in D05, end in their target district and stay
on walkable road or bridge deck. The layout check now asserts both walkability
and live road membership against `ALL_ROADS` and the bridge deck helpers.

---

## 7. Mapping to later milestones

| Milestone | What this plan supplies |
|---|---|
| M2 Roads/Infrastructure | ✅ Completed: 10 planned surfaces live in `ALL_ROADS`, 2 existing bridge crossings, 12 new junction markers, route connectors verified |
| M3 Buildings | 38 landmark placements, districts, building kinds, exposure tags |
| M4 Environment | riverfront parks, viewpoints, trails, beach/harbour detail locations |
| M5 Interiors/Interactions | hospital, fire station, police station, shops, market, shelter IDs |
| M6 Collision/Exploration | district bounds, landmark footprints, walkable district coverage |
| M7 Disaster data | exposure tags, evacuation routes, emergency response routes, infrastructure IDs |
| M8 Performance | stable IDs and district groups for culling/instancing |
| M9 Acceptance | this document plus the verified layout check |

---

## 8. Verification rules

`client/check-city-layout.mjs` is the headless layout coherence test. It checks:

1. exactly seven districts with unique IDs and at least one landmark each;
2. no overlapping rectangle districts and meaningful total area;
3. every existing landmark maps to its declared district and is not underwater;
4. every planned landmark is inside its district and on positive, sub-100 m
   terrain;
5. the original network is preserved at 14 roads + 2 bridges, all 10 planned
   surfaces are live in `ALL_ROADS`, and both bridge midpoints are on their
   decks;
6. every planned road/path has ≥2 waypoints, avoids water/impassable ground, is
   mostly inside mapped districts and reaches every declared district;
7. all evacuation routes start in the correct district, end at the shelter and
   stay on walkable road/bridge;
8. all emergency response routes start/end in the correct districts and stay on
   a walkable road or bridge deck;
9. landmark, planned-road and route IDs are unique.

`client/check-phase2.mjs` additionally validates the live geometry: terrain
smoothness, road/water clearance, bridge crossings, the 10-road planned set,
unique surface names, positive widths and one connected network.

The renderer change was also compiled with a temporary Vite build into a
throwaway output directory (chunk-size warning only).

Run it with:

```bash
cd client
node check-city-layout.mjs
```

Expected final line:

```text
CITY LAYOUT OK — 199 checks passed
```

---

## 9. Current boundaries and non-goals

Milestone 2 makes the **road network** real; the city still has no new buildings,
props or interiors.

- The 10 planned road/pedestrian surfaces are rendered through `Roads.jsx`.
- No new building, tree, prop or interior is rendered yet.
- Building footprints, doors, interiors and collision boxes are Milestone 3–6.
- The plan does not claim full land coverage: the districts intentionally leave
  small gaps for service roads, the river corridor and connector streets.
- `roads.js` is authoritative for road geometry. `cityLayout.js` imports those
  constants and holds district, landmark and route metadata. Do not scatter
  duplicate road, district or landmark coordinates into scene components.
- `terrain.js`, `roads.js` and `coastalBounds.js` remain authoritative. Extend
  them in later milestones; do not replace them.
