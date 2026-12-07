// Vegetation for Coastal District 001 — M4 Environment and City Details
// Generates coconut palms, residential trees, hillside vegetation, riverbank plants.
// All positions snap to getMeshHeight() from terrain.js for correct terrain-following.
// Uses deterministic RNG (no Math.random) to satisfy React Hook purity rules.

import { useMemo } from "react";
import * as THREE from "three";
import { getMeshHeight } from "./terrain.js";
import { RIVER } from "./roads.js";

// --- Geometry / material shared instances ---
const PALM_TRUNK = new THREE.CylinderGeometry(0.3, 0.8, 8, 12);
const PALM_LEAF = new THREE.SphereGeometry(1.8, 16, 16, 0, Math.PI * 2);
const TREE_TRUNK = new THREE.CylinderGeometry(0.35, 0.5, 6, 12);
const TREE_CANOPY = new THREE.SphereGeometry(3.5, 24, 24);
const BUSH = new THREE.SphereGeometry(1.2, 12, 12);
const GRASS_PLOT = new THREE.PlaneGeometry(1, 1, 4, 4);

const TRUNK_MAT = new THREE.MeshStandardMaterial({ color: "#8b5a2b", roughness: 0.8, metalness: 0.05 });
const LEAF_MAT = new THREE.MeshStandardMaterial({ color: "#5a6e46", roughness: 0.6, metalness: 0.02 });
const CANOPY_MAT = new THREE.MeshStandardMaterial({ color: "#3d6b3f", roughness: 0.7, metalness: 0.03 });
const BUSH_MAT = new THREE.MeshStandardMaterial({ color: "#6b8c5a", roughness: 0.8, metalness: 0 });
const GRASS_MAT = new THREE.MeshStandardMaterial({ color: "#7ebc39", roughness: 0.9, metalness: 0 });

// Deterministic RNG (LCG) — same pattern as ResidentialArea.jsx
function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export default function Vegetation() {
  const elements = useMemo(() => {
    const rng = createRng(202641);
    const els = [];

    // 1. Beach & promenade coconut palms (D01)
    // Beachfront band: z between -300 and -250, x from -350 to 175
    for (let x = -280; x <= 200; x += 30) {
      for (let z = -260; z <= -240; z += 8) {
        for (let offset = -5; offset <= 5; offset += 4) {
          const px = x + offset;
          const pz = z;
          if (px >= -350 && px <= 175 && pz >= -300 && pz <= -250) {
            const h = getMeshHeight(px, pz);
            const trunk = new THREE.Mesh(PALM_TRUNK, TRUNK_MAT);
            trunk.position.set(px, h / 2, pz);
            trunk.castShadow = true;
            trunk.receiveShadow = true;
            els.push(trunk);

            const leaf = new THREE.Mesh(PALM_LEAF, LEAF_MAT);
            leaf.position.set(px, h + 2.5, pz);
            leaf.castShadow = true;
            leaf.receiveShadow = true;
            els.push(leaf);
          }
        }
      }
    }

    // 2. Residential area trees (D02)
    for (let x = -130; x <= 60; x += 25) {
      for (let z = 120; z <= 280; z += 30) {
        if (x >= -150 && x <= 80 && z >= 100 && z <= 300) {
          const h = getMeshHeight(x, z);
          const trunk = new THREE.Mesh(TREE_TRUNK, TRUNK_MAT);
          trunk.position.set(x, h / 2, z);
          trunk.castShadow = true;
          trunk.receiveShadow = true;
          els.push(trunk);

          const canopy = new THREE.Mesh(TREE_CANOPY, CANOPY_MAT);
          canopy.position.set(x, h + 2.2, z);
          canopy.castShadow = true;
          canopy.receiveShadow = true;
          els.push(canopy);
        }
      }
    }

    // 3. Hillside vegetation (D06)
    for (let i = 0; i < 20; i++) {
      const x = -280 + (rng() - 0.5) * 180;
      const z = 250 + (rng() - 0.5) * 120;
      if (x >= -350 && x <= -150 && z >= 100 && z <= 400) {
        const h = getMeshHeight(x, z);
        const trunk = new THREE.Mesh(TREE_TRUNK, TRUNK_MAT);
        trunk.position.set(x, h / 2, z);
        trunk.castShadow = true;
        trunk.receiveShadow = true;
        els.push(trunk);

        const canopy = new THREE.Mesh(TREE_CANOPY, CANOPY_MAT);
        canopy.position.set(x, h + 2.2, z);
        canopy.castShadow = true;
        canopy.receiveShadow = true;
        els.push(canopy);
      }
    }

    // 4. Riverbank vegetation
    for (let i = 0; i < RIVER.PATH.length - 1; i++) {
      const a = RIVER.PATH[i];
      const b = RIVER.PATH[i + 1];
      const mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
      for (let j = 0; j < 3; j++) {
        const angle = (Math.PI / 2) + (rng() - 0.5) * 0.5;
        const dist = 15 + rng() * 10;
        const bx = mid.x + Math.cos(angle) * dist;
        const bz = mid.z + Math.sin(angle) * dist;
        if (bx >= -350 && bx <= 350 && bz >= -300 && bz <= 400) {
          const h = getMeshHeight(bx, bz);
          const bush = new THREE.Mesh(BUSH, BUSH_MAT);
          bush.position.set(bx, h + 0.6, bz);
          bush.castShadow = true;
          bush.receiveShadow = true;
          els.push(bush);

          const gx = bx + (rng() - 0.5) * 3;
          const gz = bz + (rng() - 0.5) * 3;
          if (gx >= -350 && gx <= 350 && gz >= -300 && gz <= 400) {
            const gh = getMeshHeight(gx, gz);
            const grass = new THREE.Mesh(GRASS_PLOT, GRASS_MAT);
            grass.position.set(gx, gh + 0.02, gz);
            grass.rotation.x = Math.PI / 2;
            grass.castShadow = false;
            grass.receiveShadow = true;
            els.push(grass);
          }
        }
      }
    }

    return els;
  }, []);

  return (
    <group name="vegetation">
      {elements.map((el, i) => (
        <primitive key={el.uuid || i} object={el} />
      ))}
    </group>
  );
}