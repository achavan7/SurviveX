# SurviveX Classroom Performance & LOD Exploration Notes

Summary of measurements and structural findings from the classroom performance & LOD pass (Milestones 6–7).

## 1. What Was Tried

1. **Geometry & material sharing + hallway mesh merging (Milestone 6):**
   - Merged the flush classroom and hallway floors into one `18 × 36` plane (`PlaneGeometry`).
   - Merged each classroom + hallway side wall into one continuous `0.25 × 7 × 36` box sharing a single `BoxGeometry` and `MeshStandardMaterial`.
   - Shared 3 `BoxGeometry` instances and 2 `MeshStandardMaterial` instances across the 3 classroom windows.
   - Reduced directional light shadow map size from `2048 × 2048` to `1024 × 1024` and capped `<Canvas dpr={[1, 1.5]}>`.
2. **LOD via `@react-three/drei`'s `<Detailed>` (Milestone 7):**
   - Added reusable `TeacherDeskLOD` and `FireExtinguisherLOD` components in [`client/src/components/ClassroomLOD.jsx`](client/src/components/ClassroomLOD.jsx).
   - `TeacherDeskLOD`: `distances={[0, 20]}`, `hysteresis={1}` (4-box multi-part desk `< 20m`; 1-box proxy `>= 20m`).
   - `FireExtinguisherLOD`: `distances={[0, 18]}`, `hysteresis={1}` (2-cylinder assembly `< 18m`; 1-box proxy `>= 18m`).

*(Note: The 9 student desks in `DESKS` from `classroomLayout.js` are collision/cover zones only and are not rendered as 3D meshes in `Classroom.jsx`.)*

---

## 2. Geometry, Mesh & Triangle Counts (Static Classroom Scene)

Counts below are verified directly from Three.js buffer geometries for `Classroom.jsx` (excluding `Player`, `ActionPrompt`, and `SmokeCloud`):

| Stage | Static Meshes (Draw Calls) | Unique Geometries | Unique Materials | Total Triangles |
| --- | ---: | ---: | ---: | ---: |
| **Baseline (pre-Milestone 6)** | 20 | 20 | 20 | 324 |
| **After Milestone 6 (merged + shared)** | 17 | 10 | 8 | 298 |
| **Milestone 7 — Far LOD (both `>=` threshold)** | 16 | 10 | 8 | 182 |
| **Milestone 7 — Spawn view (desk far, extinguisher close)** | 17 | 11 | 9 | 298 |
| **Milestone 7 — Near desk (`< 20m`), far extinguisher (`>= 18m`)** | 19 | 13 | 8 | 218 |

Per-object LOD comparison:
- **Fire extinguisher:** `128` tris / `2` meshes close (`130` tris / `3` meshes when active) → **`12` tris / `1` mesh** at `>= 18m` (**−90.6% triangles**, **−1 draw call**).
- **Teacher's desk:** Originally `12` tris / `1` mesh; LOD gives **`48` tris / `4` meshes** close (`< 20m`) and **`12` tris / `1` mesh** far (`>= 20m`).

---

## 3. Distances & Camera Context

`FollowCamera` places the camera at `[0, 8, 10.5]` relative to the player (`~13.2m` away from the player):
- **Spawn (`[-1.6, 0, 6.9]`):** Camera is at `[-1.6, 8, 17.4]` — `~24.1m` from the teacher's desk (`[0, 0.65, -5.5]`, far LOD) and `~12.8m` from the hallway extinguisher (`[8.5, 0.5, 15]`, close LOD).
- **Walking toward the teacher's desk:** Camera crosses `20m` around mid-room so the multi-part desk is active before you reach it.
- **Walking to the back of the classroom:** Camera reaches `18–22m` from the hallway extinguisher, switching it to its 12-triangle box proxy while it is far in the foreground/edge.
- **`hysteresis={1}`** prevents rapid flickering if the player stands near a threshold boundary.

---

## 4. What Helped vs. What Didn't

### What helped
- **Eliminating 60 Hz React re-renders & network spam (Milestone 1)** had by far the biggest impact on frame stability and CPU usage.
- **Merging hallway + classroom walls/floor and sharing window geometries/materials (Milestone 6)** permanently removed 3 draw calls and cut unique geometries/materials in half without any visual trade-off.
- **Capping `dpr={[1, 1.5]}` and `1024` shadow maps (Milestone 6)** meaningfully lowers GPU pixel/shadow workload on Retina screens.
- **LOD on curved multi-mesh props (`FireExtinguisherLOD`)** cleanly cuts triangles (`128 → 12`) and draw calls (`2 → 1`) at long range.

### What didn't help (and why)
- **LOD on an already single-box object (`TeacherDeskLOD`):** Since the original teacher's desk was already 1 box (`12` triangles, 1 draw call), adding a 4-box close-up LOD trades *more* close-up draw calls (`1 → 4`) for visual detail rather than saving GPU work at close range.
- **Classroom LOD overall:** With only ~16–20 static meshes in the classroom, Three.js draw calls are already tiny; LOD yields far bigger wins in dense scenes (e.g., if the 9 student desks are rendered later, or on the multi-building Coastal District map).
