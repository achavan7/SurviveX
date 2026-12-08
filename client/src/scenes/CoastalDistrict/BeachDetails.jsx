// Beachfront details for Coastal District 001 — M4 Environment and City Details
// Sunbeds, promenade lighting, beach access details, parking area details.
// All props sample getMeshHeight() for terrain-following.
// Uses deterministic RNG to satisfy React Hook purity rules.

import { useMemo } from "react";
import * as THREE from "three";
import { getMeshHeight } from "./terrain.js";

// --- Shared geometries ---
const SUNBED = new THREE.BoxGeometry(1.8, 0.1, 0.6);
const UMbrella_POLE = new THREE.CylinderGeometry(0.05, 0.05, 2.2, 8);
const UMBRELLA_CANOPY = new THREE.ConeGeometry(1.2, 1.8, 10, 1, true);
const PROMO_LIGHT = new THREE.CylinderGeometry(0.1, 0.15, 3, 8);
const PARKING_LINE = new THREE.BoxGeometry(8, 0.1, 0.1);
const PARKING_BARRIER = new THREE.BoxGeometry(0.3, 0.8, 0.3);
const STONE_MARKER = new THREE.BoxGeometry(0.5, 0.1, 0.5);

// Materials
const SUNBED_MAT = new THREE.MeshStandardMaterial({ color: "#d4a574", roughness: 0.9, metalness: 0 });
const POLE_MAT = new THREE.MeshStandardMaterial({ color: "#8b6b45", roughness: 0.9, metalness: 0 });
const CANOPY_MAT = new THREE.MeshStandardMaterial({ color: "#c9553f", roughness: 0.8, metalness: 0 });
const LIGHT_MAT = new THREE.MeshStandardMaterial({ color: "#fff1b8", roughness: 0.25, metalness: 0, emissive: "#ffe9a0", emissiveIntensity: 1.4 });
const ASPHALT_MAT = new THREE.MeshStandardMaterial({ color: "#3f4245", roughness: 0.88, metalness: 0.05 });
const BARRIER_MAT = new THREE.MeshStandardMaterial({ color: "#5d8046", roughness: 0.7, metalness: 0 });
const STONE_MAT = new THREE.MeshStandardMaterial({ color: "#8c7a56", roughness: 0.9, metalness: 0 });

export default function BeachDetails() {
  const elements = useMemo(() => {
    const els = [];

    // 1. Beach sunbeds near the promenade
    for (let x = -280; x <= 160; x += 2.5) {
      for (let z = -295; z <= -255; z += 1.8) {
        if (x >= -350 && x <= 175 && z >= -300 && z <= -250) {
          const h = getMeshHeight(x, z);
          const sunbed = new THREE.Mesh(SUNBED, SUNBED_MAT);
          sunbed.position.set(x, h + 0.02, z);
          sunbed.castShadow = false;
          sunbed.receiveShadow = true;
          els.push(sunbed);
        }
      }
    }

    // 2. Additional beach umbrellas
    for (let x = -270; x <= 200; x += 22) {
      for (let z = -280; z <= -260; z += 1) {
        if (x >= -350 && x <= 175 && z >= -300 && z <= -250) {
          const h = getMeshHeight(x, z);
          const pole = new THREE.Mesh(UMbrella_POLE, POLE_MAT);
          pole.position.set(x, h + 1.1, z);
          pole.castShadow = true;
          pole.receiveShadow = true;
          els.push(pole);

          const canopy = new THREE.Mesh(UMBRELLA_CANOPY, CANOPY_MAT);
          canopy.position.set(x, h + 2.3, z);
          canopy.rotation.set(Math.PI / 8, 0, 0);
          canopy.castShadow = true;
          canopy.receiveShadow = true;
          els.push(canopy);
        }
      }
    }

    // 3. Promenade lighting
    for (let x = -300; x <= 140; x += 25) {
      const z = -248;
      if (x >= -350 && x <= 175) {
        const h = getMeshHeight(x, z);
        const pipe = new THREE.Mesh(PROMO_LIGHT, POLE_MAT);
        pipe.position.set(x, h + 1.5, z);
        pipe.rotation.x = -Math.PI / 2;
        pipe.castShadow = true;
        pipe.receiveShadow = true;
        els.push(pipe);

        const glow = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 12), LIGHT_MAT);
        glow.position.set(x, h + 3.2, z);
        els.push(glow);
      }
    }

    // 4. Beach parking area details
    for (let x = -300; x <= -240; x += 6) {
      for (let z = -212; z <= -208; z += 1) {
        if (x >= -350 && x <= 175) {
          const h = getMeshHeight(x, z);
          const line = new THREE.Mesh(PARKING_LINE, ASPHALT_MAT);
          line.position.set(x, h + 0.01, z);
          line.rotation.z = Math.PI / 2;
          line.castShadow = false;
          line.receiveShadow = true;
          els.push(line);

          const barrier = new THREE.Mesh(PARKING_BARRIER, BARRIER_MAT);
          barrier.position.set(x + 3, h + 0.4, z);
          barrier.castShadow = true;
          barrier.receiveShadow = true;
          els.push(barrier);
        }
      }
    }

    // 5. Beach access details — stone markers near beach entries
    const beachEntries = [-240, -120, 90];
    beachEntries.forEach((entryX) => {
      for (let z = -250; z <= -240; z += 3) {
        if (entryX >= -350 && entryX <= 175) {
          const h = getMeshHeight(entryX, z);
          const marker = new THREE.Mesh(STONE_MARKER, STONE_MAT);
          marker.position.set(entryX, h + 0.02, z);
          marker.castShadow = false;
          marker.receiveShadow = true;
          els.push(marker);
        }
      }
    });

    return els;
  }, []);

  return (
    <group name="beach-details">
      {elements.map((el, i) => (
        <primitive key={el.uuid || i} object={el} />
      ))}
    </group>
  );
}