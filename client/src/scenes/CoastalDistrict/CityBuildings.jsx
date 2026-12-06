// Coastal District 001 — city landmark renderer.
// Milestone 3: Buildings and Architecture.
//
// CITY_BUILDINGS in buildingCatalog.js joins the 38 planned landmarks and the
// existing evacuation-shelter anchor to footprints and architectural specs.
// Enclosed buildings go through Building.jsx. This module owns the purpose-built
// structures and sites where a box-and-roof factory would be wrong: lighthouse,
// lifeguard towers, bus stop, water point, viewpoints, ambulance bay, parking,
// parks, container yard, outfall, harbour crane and communications tower.

import { useMemo } from "react";

import { CITY_BUILDINGS } from "./buildingCatalog.js";
import Building, { SitePad } from "./Building.jsx";
import { PAD_TOP, getMaterial, getSiteProfile } from "./buildingGeometry.js";

const MAT = {
  concrete: getMaterial("special-concrete", "#a7a396", { roughness: 0.96, metalness: 0 }),
  concreteDark: getMaterial("special-concrete-dark", "#77766d", { roughness: 0.94, metalness: 0.02 }),
  asphalt: getMaterial("special-asphalt", "#555c5e", { roughness: 0.98, metalness: 0 }),
  line: getMaterial("special-line", "#e8e1c8", { roughness: 0.9, metalness: 0 }),
  grass: getMaterial("special-grass", "#66854c", { roughness: 1, metalness: 0 }),
  path: getMaterial("special-path", "#c4b694", { roughness: 0.96, metalness: 0 }),
  steel: getMaterial("special-steel", "#53636a", { roughness: 0.5, metalness: 0.55 }),
  steelDark: getMaterial("special-steel-dark", "#343e42", { roughness: 0.55, metalness: 0.5 }),
  wood: getMaterial("special-wood", "#8a6845", { roughness: 0.9, metalness: 0 }),
  white: getMaterial("special-white", "#ece7dc", { roughness: 0.78, metalness: 0.02 }),
  red: getMaterial("special-red", "#b84132", { roughness: 0.72, metalness: 0.05 }),
  yellow: getMaterial("special-yellow", "#d8a33a", { roughness: 0.7, metalness: 0.08 }),
  navy: getMaterial("special-navy", "#355a73", { roughness: 0.7, metalness: 0.1 }),
  green: getMaterial("special-green", "#3f7158", { roughness: 0.8, metalness: 0.02 }),
  lamp: getMaterial("special-lamp", "#fff1b8", {
    roughness: 0.25,
    metalness: 0,
    emissive: "#ffe9a0",
    emissiveIntensity: 1.4,
  }),
  glass: getMaterial("special-glass", "#b7d8dc", {
    roughness: 0.18,
    metalness: 0.18,
    transparent: true,
    opacity: 0.62,
  }),
};

const CONTAINER_MATERIALS = [
  getMaterial("container-red", "#a64e3d", { roughness: 0.7, metalness: 0.2 }),
  getMaterial("container-blue", "#3d6684", { roughness: 0.7, metalness: 0.2 }),
  getMaterial("container-green", "#4d7357", { roughness: 0.7, metalness: 0.2 }),
  getMaterial("container-yellow", "#b58b3b", { roughness: 0.7, metalness: 0.2 }),
];

function Landmark({ building, children }) {
  const profile = useMemo(
    () => getSiteProfile(building.position, building.footprint, building.rotation ?? 0),
    [building]
  );

  return (
    <group
      name={`landmark-${building.id}`}
      position={[profile.x, profile.high, profile.z]}
      rotation={[0, building.rotation ?? 0, 0]}
    >
      {children(profile)}
    </group>
  );
}

function Lighthouse({ building, profile }) {
  const towerHeight = Math.max(12, (building.height || 22) - 4.5);
  const top = PAD_TOP + towerHeight;

  return (
    <>
      <SitePad profile={profile} width={7} depth={7} material={MAT.concrete} name="foundation" />
      <mesh name="tower" position={[0, PAD_TOP + towerHeight / 2, 0]} material={MAT.white} castShadow receiveShadow>
        <cylinderGeometry args={[1.55, 2.55, towerHeight, 14]} />
      </mesh>
      {[0.28, 0.55].map((fraction) => (
        <mesh
          key={`band-${fraction}`}
          position={[0, PAD_TOP + towerHeight * fraction, 0]}
          material={MAT.red}
        >
          <cylinderGeometry args={[2.25 - fraction * 0.55, 2.32 - fraction * 0.55, 0.55, 14]} />
        </mesh>
      ))}
      <mesh name="gallery" position={[0, top + 0.25, 0]} material={MAT.steelDark} castShadow>
        <cylinderGeometry args={[2.9, 2.9, 0.38, 18]} />
      </mesh>
      <mesh position={[0, top + 0.95, 0]} rotation={[Math.PI / 2, 0, 0]} material={MAT.steelDark}>
        <torusGeometry args={[2.55, 0.07, 8, 24]} />
      </mesh>
      <mesh name="lantern" position={[0, top + 1.55, 0]} material={MAT.glass}>
        <cylinderGeometry args={[1.45, 1.45, 2.3, 12]} />
      </mesh>
      <mesh position={[0, top + 1.55, 0]} material={MAT.lamp}>
        <cylinderGeometry args={[0.8, 0.8, 1.7, 10]} />
      </mesh>
      <mesh position={[0, top + 3.05, 0]} material={MAT.red} castShadow>
        <coneGeometry args={[1.9, 1.5, 12]} />
      </mesh>
      <mesh position={[0, top + 3.95, 0]} material={MAT.steelDark}>
        <cylinderGeometry args={[0.08, 0.08, 0.9, 6]} />
      </mesh>
    </>
  );
}

function LifeguardTower({ profile }) {
  return (
    <>
      <SitePad profile={profile} width={4.4} depth={4.4} material={MAT.concrete} name="foundation" />
      <group name="structure">
        {[-1, 1].flatMap((sx) =>
          [-1, 1].map((sz) => (
            <mesh
              key={`leg-${sx}-${sz}`}
              position={[sx * 1.45, 1.45, sz * 1.45]}
              material={MAT.wood}
              castShadow
            >
              <cylinderGeometry args={[0.1, 0.14, 2.9, 7]} />
            </mesh>
          ))
        )}
        <mesh position={[0, 3.05, 0]} material={MAT.wood} castShadow receiveShadow>
          <boxGeometry args={[3.7, 0.24, 3.7]} />
        </mesh>
        <mesh position={[0, 4.15, 0]} material={MAT.white} castShadow receiveShadow>
          <boxGeometry args={[2.7, 2.1, 2.7]} />
        </mesh>
        <mesh position={[0, 4.35, -1.38]} material={MAT.glass}>
          <boxGeometry args={[2.1, 0.9, 0.08]} />
        </mesh>
        <mesh position={[0, 5.6, 0]} rotation={[0, Math.PI / 4, 0]} material={MAT.red} castShadow>
          <coneGeometry args={[2.25, 1.0, 4]} />
        </mesh>
        <mesh position={[1.7, 5.9, 0]} material={MAT.steelDark}>
          <cylinderGeometry args={[0.05, 0.05, 2.3, 6]} />
        </mesh>
        <mesh position={[2.15, 6.65, 0]} material={MAT.yellow}>
          <boxGeometry args={[0.85, 0.48, 0.05]} />
        </mesh>
        {[-0.65, 0.65].map((x) => (
          <mesh key={`ladder-${x}`} position={[x, 1.55, -2.0]} material={MAT.steel}>
            <boxGeometry args={[0.08, 3.0, 0.08]} />
          </mesh>
        ))}
        {[0.7, 1.35, 2.0, 2.65].map((y) => (
          <mesh key={`rung-${y}`} position={[0, y, -2.0]} material={MAT.steel}>
            <boxGeometry args={[1.35, 0.06, 0.06]} />
          </mesh>
        ))}
      </group>
    </>
  );
}

function BusStop({ profile }) {
  return (
    <>
      <SitePad profile={profile} width={4} depth={2} material={MAT.concrete} name="foundation" />
      <group name="structure" position={[0, PAD_TOP, 0]}>
        <mesh position={[0, 0.9, 0.72]} material={MAT.glass}>
          <boxGeometry args={[3.5, 1.7, 0.08]} />
        </mesh>
        {[-1.65, 1.65].map((x) => (
          <mesh key={`post-${x}`} position={[x, 1.35, 0.72]} material={MAT.steel}>
            <cylinderGeometry args={[0.06, 0.06, 2.7, 6]} />
          </mesh>
        ))}
        <mesh position={[0, 2.72, 0.2]} material={MAT.steel} castShadow>
          <boxGeometry args={[4.0, 0.14, 2.1]} />
        </mesh>
        <mesh position={[0, 0.65, 0.2]} material={MAT.wood} castShadow>
          <boxGeometry args={[2.8, 0.14, 0.55]} />
        </mesh>
        {[-1.1, 1.1].map((x) => (
          <mesh key={`bench-leg-${x}`} position={[x, 0.3, 0.2]} material={MAT.steelDark}>
            <boxGeometry args={[0.12, 0.6, 0.45]} />
          </mesh>
        ))}
        <mesh position={[1.95, 1.4, -0.3]} material={MAT.steelDark}>
          <cylinderGeometry args={[0.045, 0.045, 2.8, 6]} />
        </mesh>
        <mesh position={[1.95, 2.55, -0.3]} material={MAT.navy}>
          <boxGeometry args={[0.62, 0.62, 0.08]} />
        </mesh>
      </group>
    </>
  );
}

function WaterPoint({ profile }) {
  return (
    <>
      <SitePad profile={profile} width={3} depth={3} material={MAT.concrete} name="foundation" />
      <group name="structure" position={[0, PAD_TOP, 0]}>
        <mesh position={[0, 0.85, 0]} material={MAT.steel} castShadow>
          <cylinderGeometry args={[0.32, 0.42, 1.7, 10]} />
        </mesh>
        <mesh position={[0.38, 1.35, 0]} rotation={[0, 0, Math.PI / 2]} material={MAT.steelDark}>
          <cylinderGeometry args={[0.09, 0.09, 0.8, 8]} />
        </mesh>
        <mesh position={[0, 1.15, 0]} material={MAT.red}>
          <cylinderGeometry args={[0.12, 0.12, 0.3, 8]} />
        </mesh>
        <mesh position={[0, 0.12, 0.85]} material={MAT.concreteDark}>
          <boxGeometry args={[1.8, 0.24, 0.75]} />
        </mesh>
      </group>
    </>
  );
}

function Viewpoint({ building, profile }) {
  const [width, depth] = building.footprint;

  return (
    <>
      <SitePad profile={profile} width={width} depth={depth} material={MAT.path} name="foundation" />
      <group name="structure" position={[0, PAD_TOP, 0]}>
        <mesh position={[0, 0.08, 0]} material={MAT.wood} receiveShadow>
          <boxGeometry args={[width - 0.5, 0.16, depth - 0.5]} />
        </mesh>
        {[-1, 1].flatMap((sx) =>
          [-1, 1].map((sz) => (
            <mesh
              key={`viewpost-${sx}-${sz}`}
              position={[sx * (width / 2 - 0.35), 0.65, sz * (depth / 2 - 0.35)]}
              material={MAT.steelDark}
            >
              <cylinderGeometry args={[0.05, 0.05, 1.1, 6]} />
            </mesh>
          ))
        )}
        {[-1, 1].map((side) => (
          <mesh key={`rail-${side}`} position={[0, 1.15, side * (depth / 2 - 0.35)]} material={MAT.steelDark}>
            <boxGeometry args={[width - 0.5, 0.07, 0.07]} />
          </mesh>
        ))}
        <mesh position={[0, 0.62, 0.3]} material={MAT.wood} castShadow>
          <boxGeometry args={[Math.min(width - 1.2, 4.2), 0.14, 0.65]} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={`viewbench-${side}`} position={[side * 1.25, 0.3, 0.3]} material={MAT.steelDark}>
            <boxGeometry args={[0.12, 0.55, 0.5]} />
          </mesh>
        ))}
        <mesh position={[width * 0.32, 1.9, 0]} material={MAT.steelDark}>
          <cylinderGeometry args={[0.06, 0.06, 3.6, 6]} />
        </mesh>
        <mesh position={[width * 0.32, 3.55, 0]} material={MAT.yellow}>
          <boxGeometry args={[0.75, 0.45, 0.06]} />
        </mesh>
      </group>
    </>
  );
}

function AmbulanceBay({ building, profile }) {
  const [width, depth] = building.footprint;

  return (
    <>
      <SitePad profile={profile} width={width} depth={depth} material={MAT.concrete} name="foundation" />
      <group name="structure" position={[0, PAD_TOP, 0]}>
        <mesh position={[0, 1.65, depth / 2 - 0.4]} material={MAT.white} castShadow receiveShadow>
          <boxGeometry args={[width, 3.3, 0.5]} />
        </mesh>
        <mesh position={[0, 3.25, 0]} material={MAT.white} castShadow>
          <boxGeometry args={[width + 0.4, 0.28, depth + 0.4]} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={`bay-column-${side}`} position={[side * (width / 2 - 0.55), 1.65, -depth / 2 + 0.5]} material={MAT.white}>
            <cylinderGeometry args={[0.16, 0.18, 3.3, 8]} />
          </mesh>
        ))}
        {[-2.4, 2.4].map((x) => (
          <mesh key={`bay-door-${x}`} position={[x, 1.35, depth / 2 - 0.68]} material={MAT.glass}>
            <boxGeometry args={[3.2, 2.5, 0.06]} />
          </mesh>
        ))}
        <mesh position={[0, 2.55, depth / 2 - 0.72]} material={MAT.red}>
          <boxGeometry args={[1.0, 0.28, 0.07]} />
        </mesh>
        <mesh position={[0, 2.55, depth / 2 - 0.72]} material={MAT.red}>
          <boxGeometry args={[0.28, 1.0, 0.07]} />
        </mesh>
      </group>
    </>
  );
}

function Parking({ building, profile }) {
  const [width, depth] = building.footprint;
  const stallCount = Math.max(3, Math.floor(width / 3.2));
  const markings = [];

  for (let index = 0; index <= stallCount; index += 1) {
    markings.push(-width / 2 + (index * width) / stallCount);
  }

  return (
    <>
      <SitePad profile={profile} width={width} depth={depth} material={MAT.concreteDark} name="foundation" />
      <mesh name="surface" position={[0, PAD_TOP + 0.05, 0]} material={MAT.asphalt} receiveShadow>
        <boxGeometry args={[width, 0.1, depth]} />
      </mesh>
      <group name="kerb">
        {[-1, 1].map((side) => (
          <mesh key={`kerb-x-${side}`} position={[side * width / 2, PAD_TOP + 0.14, 0]} material={MAT.concrete}>
            <boxGeometry args={[0.22, 0.22, depth]} />
          </mesh>
        ))}
        {[-1, 1].map((side) => (
          <mesh key={`kerb-z-${side}`} position={[0, PAD_TOP + 0.14, side * depth / 2]} material={MAT.concrete}>
            <boxGeometry args={[width, 0.22, 0.22]} />
          </mesh>
        ))}
      </group>
      <group name="markings">
        {markings.map((x, index) => (
          <mesh key={`stall-line-${index}`} position={[x, PAD_TOP + 0.13, 0]} material={MAT.line}>
            <boxGeometry args={[0.14, 0.04, depth * 0.72]} />
          </mesh>
        ))}
      </group>
    </>
  );
}

function Park({ building, profile }) {
  const [width, depth] = building.footprint;

  return (
    <>
      <SitePad profile={profile} width={width} depth={depth} material={MAT.concreteDark} name="foundation" />
      <mesh name="surface" position={[0, PAD_TOP + 0.05, 0]} material={MAT.grass} receiveShadow>
        <boxGeometry args={[width, 0.12, depth]} />
      </mesh>
      <group name="paths">
        <mesh position={[0, PAD_TOP + 0.13, 0]} material={MAT.path}>
          <boxGeometry args={[width * 0.92, 0.06, 1.1]} />
        </mesh>
        <mesh position={[0, PAD_TOP + 0.13, 0]} material={MAT.path}>
          <boxGeometry args={[1.1, 0.06, depth * 0.92]} />
        </mesh>
      </group>
      <group name="benches">
        {[-1, 1].map((side) => (
          <group key={`park-bench-${side}`} position={[side * width * 0.26, PAD_TOP, 0]}>
            <mesh position={[0, 0.55, 0]} material={MAT.wood} castShadow>
              <boxGeometry args={[2.1, 0.14, 0.52]} />
            </mesh>
            {[-0.75, 0.75].map((x) => (
              <mesh key={`bench-leg-${x}`} position={[x, 0.28, 0]} material={MAT.steelDark}>
                <boxGeometry args={[0.1, 0.55, 0.42]} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
      {[
        [-width * 0.34, -depth * 0.28],
        [width * 0.34, -depth * 0.3],
        [-width * 0.34, depth * 0.3],
        [width * 0.34, depth * 0.3],
      ].map(([x, z], index) => (
        <group key={`tree-${index}`} position={[x, PAD_TOP, z]}>
          <mesh position={[0, 0.85, 0]} material={MAT.wood} castShadow>
            <cylinderGeometry args={[0.1, 0.14, 1.7, 6]} />
          </mesh>
          <mesh position={[0, 2.05, 0]} material={MAT.green} castShadow>
            <sphereGeometry args={[0.9, 8, 6]} />
          </mesh>
        </group>
      ))}
    </>
  );
}

function ContainerYard({ building, profile }) {
  const [width, depth] = building.footprint;
  const containers = [
    [-6.6, -1.2, 0],
    [-2.1, -1.2, 0],
    [2.4, -1.2, 0],
    [6.9, -1.2, 0],
    [-4.4, 1.5, 1],
    [0.1, 1.5, 1],
    [4.6, 1.5, 1],
  ];

  return (
    <>
      <SitePad profile={profile} width={width} depth={depth} material={MAT.concreteDark} name="foundation" />
      <mesh name="surface" position={[0, PAD_TOP + 0.05, 0]} material={MAT.asphalt} receiveShadow>
        <boxGeometry args={[width, 0.1, depth]} />
      </mesh>
      <group name="containers">
        {containers.map(([x, z, level], index) => (
          <mesh
            key={`container-${index}`}
            position={[x, PAD_TOP + 1.45 + level * 2.7, z]}
            material={CONTAINER_MATERIALS[index % CONTAINER_MATERIALS.length]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[3.9, 2.55, 2.25]} />
          </mesh>
        ))}
      </group>
      <group name="kerb">
        {[-1, 1].map((side) => (
          <mesh key={`yard-kerb-x-${side}`} position={[side * width / 2, PAD_TOP + 0.14, 0]} material={MAT.concrete}>
            <boxGeometry args={[0.24, 0.22, depth]} />
          </mesh>
        ))}
      </group>
    </>
  );
}

function Outfall({ building, profile }) {
  const [width] = building.footprint;

  return (
    <>
      <SitePad profile={profile} width={width} depth={5} material={MAT.concreteDark} name="foundation" />
      <mesh name="apron" position={[0, PAD_TOP + 0.08, -1.8]} material={MAT.concrete} receiveShadow>
        <boxGeometry args={[width - 1, 0.14, 3.2]} />
      </mesh>
      <mesh name="headwall" position={[0, 1.05, 0.85]} material={MAT.concrete} castShadow receiveShadow>
        <boxGeometry args={[width - 1.2, 2.0, 0.85]} />
      </mesh>
      <mesh name="pipe" position={[0, 0.9, -1.8]} rotation={[Math.PI / 2, 0, 0]} material={MAT.steelDark}>
        <cylinderGeometry args={[0.72, 0.72, 3.1, 12]} />
      </mesh>
      <mesh position={[0, 0.9, -3.25]} rotation={[Math.PI / 2, 0, 0]} material={MAT.steelDark}>
        <cylinderGeometry args={[0.86, 0.86, 0.2, 12]} />
      </mesh>
    </>
  );
}

function HarbourCrane({ building, profile }) {
  const mastHeight = Math.max(16, (building.height || 26) - 5);

  return (
    <>
      <SitePad profile={profile} width={6} depth={6} material={MAT.concrete} name="foundation" />
      <group name="platform" position={[0, PAD_TOP, 0]}>
        <mesh position={[0, 0.65, 0]} material={MAT.steelDark} castShadow>
          <boxGeometry args={[3.6, 1.3, 3.6]} />
        </mesh>
        <mesh position={[0, mastHeight / 2 + 1.25, 0]} material={MAT.yellow} castShadow>
          <boxGeometry args={[1.15, mastHeight, 1.15]} />
        </mesh>
        <mesh position={[4.2, mastHeight + 1.35, 0]} material={MAT.yellow} castShadow>
          <boxGeometry args={[11.2, 0.65, 0.65]} />
        </mesh>
        <mesh position={[-3.2, mastHeight + 1.35, 0]} material={MAT.steelDark} castShadow>
          <boxGeometry args={[4.0, 0.9, 1.1]} />
        </mesh>
        <mesh position={[9.4, mastHeight - 2.2, 0]} material={MAT.steelDark}>
          <boxGeometry args={[0.08, 7.2, 0.08]} />
        </mesh>
        <mesh position={[9.4, mastHeight - 5.9, 0]} material={MAT.red}>
          <boxGeometry args={[0.8, 0.5, 0.5]} />
        </mesh>
        <mesh position={[0, mastHeight + 1.35, 0]} material={MAT.steelDark}>
          <boxGeometry args={[1.8, 0.35, 1.8]} />
        </mesh>
      </group>
    </>
  );
}

function CommunicationsTower({ building, profile }) {
  const height = Math.max(26, (building.height || 36) - 3);
  const legs = [-1.45, 1.45];

  return (
    <>
      <SitePad profile={profile} width={5} depth={5} material={MAT.concrete} name="foundation" />
      <group name="mast" position={[0, PAD_TOP, 0]}>
        {legs.flatMap((x) =>
          legs.map((z) => (
            <mesh key={`tower-leg-${x}-${z}`} position={[x, height / 2, z]} material={MAT.steel} castShadow>
              <cylinderGeometry args={[0.09, 0.13, height, 6]} />
            </mesh>
          ))
        )}
        {Array.from({ length: Math.floor(height / 5) }).map((_, index) => {
          const y = 3 + index * 5;
          if (y > height - 2) return null;
          return (
            <group key={`brace-${index}`}>
              <mesh position={[0, y, -1.45]} material={MAT.steelDark}>
                <boxGeometry args={[3.1, 0.07, 0.07]} />
              </mesh>
              <mesh position={[0, y, 1.45]} material={MAT.steelDark}>
                <boxGeometry args={[3.1, 0.07, 0.07]} />
              </mesh>
              <mesh position={[-1.45, y, 0]} material={MAT.steelDark}>
                <boxGeometry args={[0.07, 0.07, 3.1]} />
              </mesh>
              <mesh position={[1.45, y, 0]} material={MAT.steelDark}>
                <boxGeometry args={[0.07, 0.07, 3.1]} />
              </mesh>
            </group>
          );
        })}
        <mesh name="platform" position={[0, height + 0.2, 0]} material={MAT.steelDark}>
          <cylinderGeometry args={[1.35, 1.35, 0.28, 10]} />
        </mesh>
        <mesh position={[0, height + 1.35, 0]} material={MAT.steel} castShadow>
          <cylinderGeometry args={[0.12, 0.2, 2.3, 8]} />
        </mesh>
        <mesh position={[0, height + 2.65, 0]} material={MAT.red}>
          <sphereGeometry args={[0.22, 8, 6]} />
        </mesh>
        <mesh position={[1.0, height - 2.0, 0]} rotation={[0, 0, -0.35]} material={MAT.white}>
          <cylinderGeometry args={[0.62, 0.74, 0.16, 12]} />
        </mesh>
        <mesh position={[-1.0, height - 4.2, 0]} rotation={[0, 0, 0.3]} material={MAT.white}>
          <cylinderGeometry args={[0.5, 0.62, 0.14, 12]} />
        </mesh>
      </group>
    </>
  );
}

function LandmarkRenderer({ building }) {
  switch (building.render) {
    case "building":
      return <Building building={building} />;
    case "lighthouse":
      return (
        <Landmark building={building}>
          {(profile) => <Lighthouse building={building} profile={profile} />}
        </Landmark>
      );
    case "lifeguard-tower":
      return (
        <Landmark building={building}>
          {(profile) => <LifeguardTower profile={profile} />}
        </Landmark>
      );
    case "bus-stop":
      return (
        <Landmark building={building}>
          {(profile) => <BusStop profile={profile} />}
        </Landmark>
      );
    case "water-point":
      return (
        <Landmark building={building}>
          {(profile) => <WaterPoint profile={profile} />}
        </Landmark>
      );
    case "viewpoint":
      return (
        <Landmark building={building}>
          {(profile) => <Viewpoint building={building} profile={profile} />}
        </Landmark>
      );
    case "ambulance-bay":
      return (
        <Landmark building={building}>
          {(profile) => <AmbulanceBay building={building} profile={profile} />}
        </Landmark>
      );
    case "parking":
      return (
        <Landmark building={building}>
          {(profile) => <Parking building={building} profile={profile} />}
        </Landmark>
      );
    case "park":
      return (
        <Landmark building={building}>
          {(profile) => <Park building={building} profile={profile} />}
        </Landmark>
      );
    case "container-yard":
      return (
        <Landmark building={building}>
          {(profile) => <ContainerYard building={building} profile={profile} />}
        </Landmark>
      );
    case "outfall":
      return (
        <Landmark building={building}>
          {(profile) => <Outfall building={building} profile={profile} />}
        </Landmark>
      );
    case "crane":
      return (
        <Landmark building={building}>
          {(profile) => <HarbourCrane building={building} profile={profile} />}
        </Landmark>
      );
    case "communications-tower":
      return (
        <Landmark building={building}>
          {(profile) => <CommunicationsTower building={building} profile={profile} />}
        </Landmark>
      );
    default:
      return null;
  }
}

export default function CityBuildings() {
  return (
    <group name="city-buildings">
      {CITY_BUILDINGS.map((building) => (
        <LandmarkRenderer key={building.id} building={building} />
      ))}
    </group>
  );
}
