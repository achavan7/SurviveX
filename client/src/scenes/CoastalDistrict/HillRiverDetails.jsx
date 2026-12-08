// Hills and riverfront details for Coastal District 001 — M4 Environment and City Details
// Viewpoint details, walking trail details, riverbank paths, drainage/infrastructure surroundings.
// All props sample getMeshHeight() from terrain.js.
// Uses deterministic RNG to satisfy React Hook purity rules.

import { useMemo } from "react";
import * as THREE from "three";
import { getMeshHeight } from "./terrain.js";
import { RIVER } from "./terrain.js";
import { HILL_WALKING_TRAIL, RIVERFRONT_PATH } from "./roads.js";

// --- Shared geometries ---
const VIEWPOINT_RAILING = new THREE.BoxGeometry(0.1, 0.8, 0.1);
const TRAIL_MARKER = new THREE.BoxGeometry(0.3, 0.6, 0.3);
const RIVERBANK_PATH = new THREE.BoxGeometry(1.2, 0.1, 1.2);
const DRAINAGE_GRATE = new THREE.BoxGeometry(1.2, 0.05, 0.8);
const VIEWPOINT_BENCH = new THREE.BoxGeometry(1.6, 0.15, 0.5);
const VIEWPOINT_PLINTH = new THREE.BoxGeometry(3, 0.4, 3);

// Materials
const RAILING_MAT = new THREE.MeshStandardMaterial({ color: "#5d8046", roughness: 0.7, metalness: 0.55 });
const TRAIL_MAT = new THREE.MeshStandardMaterial({ color: "#7ebc39", roughness: 0.9, metalness: 0 });
const PATH_MAT = new THREE.MeshStandardMaterial({ color: "#cbbf9e", roughness: 0.95, metalness: 0 });
const GRATE_MAT = new THREE.MeshStandardMaterial({ color: "#3a3f42", roughness: 0.6, metalness: 0.4 });
const BENCH_MAT = new THREE.MeshStandardMaterial({ color: "#8b6b45", roughness: 0.9, metalness: 0 });
const PLINTH_MAT = new THREE.MeshStandardMaterial({ color: "#9a8f7c", roughness: 1, metalness: 0 });

function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export default function HillRiverDetails() {
  const elements = useMemo(() => {
    const rng = createRng(202643);
    const els = [];

    // 1. Viewpoint details — railings, benches, plinths at hill viewpoints
    // Viewpoint locations from cityLayout: viewpoint-west (-320, 180), viewpoint-east (-194, 220)
    const viewpointLocations = [
      { x: -320, z: 180 },
      { x: -194, z: 220 },
    ];

    viewpointLocations.forEach((vp) => {
      const h = getMeshHeight(vp.x, vp.z);
      // plinth
      const plinth = new THREE.Mesh(VIEWPOINT_PLINTH, PLINTH_MAT);
      plinth.position.set(vp.x, h + 0.2, vp.z);
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      els.push(plinth);
      // railing posts
      for (let i = 0; i < 4; i++) {
        const angle = (Math.PI * 2 * i) / 4;
        const rx = vp.x + Math.cos(angle) * 1.3;
        const rz = vp.z + Math.sin(angle) * 1.3;
        const rh = getMeshHeight(rx, rz);
        const post = new THREE.Mesh(VIEWPOINT_RAILING, RAILING_MAT);
        post.position.set(rx, rh + 0.4, rz);
        post.castShadow = true;
        post.receiveShadow = true;
        els.push(post);
      }
      // bench
      const bench = new THREE.Mesh(VIEWPOINT_BENCH, BENCH_MAT);
      bench.position.set(vp.x, h + 0.4, vp.z + 2);
      bench.castShadow = true;
      bench.receiveShadow = true;
      els.push(bench);
    });

    // 2. Walking trail details — trail markers along hill walking trail
    if (HILL_WALKING_TRAIL.waypoints) {
      HILL_WALKING_TRAIL.waypoints.forEach((wp) => {
        const h = getMeshHeight(wp.x, wp.z);
        const marker = new THREE.Mesh(TRAIL_MARKER, TRAIL_MAT);
        marker.position.set(wp.x, h + 0.3, wp.z);
        marker.castShadow = true;
        marker.receiveShadow = true;
        els.push(marker);
      });
    }

    // 3. Riverbank paths — visual path along riverfront walking path
    if (RIVERFRONT_PATH.waypoints) {
      RIVERFRONT_PATH.waypoints.forEach((wp) => {
        const h = getMeshHeight(wp.x, wp.z);
        const pathSegment = new THREE.Mesh(RIVERBANK_PATH, PATH_MAT);
        pathSegment.position.set(wp.x, h + 0.05, wp.z);
        pathSegment.castShadow = false;
        pathSegment.receiveShadow = true;
        els.push(pathSegment);
      });
    }

    // 4. Drainage and infrastructure surroundings — grates near outfall
    const outfallX = 174;
    const outfallZ = -120;
    for (let i = 0; i < 3; i++) {
      const x = outfallX + (rng() - 0.5) * 5;
      const z = outfallZ + (rng() - 0.5) * 5;
      const h = getMeshHeight(x, z);
      const grate = new THREE.Mesh(DRAINAGE_GRATE, GRATE_MAT);
      grate.position.set(x, h + 0.02, z);
      grate.castShadow = false;
      grate.receiveShadow = true;
      els.push(grate);
    }

    // 5. Riverbank vegetation — bushes along the river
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
          const bush = new THREE.Mesh(
            new THREE.SphereGeometry(1.2, 12, 12),
            new THREE.MeshStandardMaterial({ color: "#6b8c5a", roughness: 0.8, metalness: 0 })
          );
          bush.position.set(bx, h + 0.6, bz);
          bush.castShadow = true;
          bush.receiveShadow = true;
          els.push(bush);
        }
      }
    }

    // 6. Hillside trees around the communication tower
    const commTowerX = -250;
    const commTowerZ = 330;
    for (let i = 0; i < 6; i++) {
      const x = commTowerX + (rng() - 0.5) * 30;
      const z = commTowerZ + (rng() - 0.5) * 20;
      if (x >= -350 && x <= -150 && z >= 280 && z <= 400) {
        const h = getMeshHeight(x, z);
        const trunk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.35, 0.5, 6, 12),
          new THREE.MeshStandardMaterial({ color: "#8b5a2b", roughness: 0.8, metalness: 0.05 })
        );
        trunk.position.set(x, h + 3, z);
        trunk.castShadow = true;
        trunk.receiveShadow = true;
        const canopy = new THREE.Mesh(
          new THREE.SphereGeometry(3.5, 24, 24),
          new THREE.MeshStandardMaterial({ color: "#3d6b3f", roughness: 0.7, metalness: 0.03 })
        );
        canopy.position.set(x, h + 6, z);
        canopy.castShadow = true;
        canopy.receiveShadow = true;
        els.push(trunk, canopy);
      }
    }

    return els;
  }, []);

  return (
    <group name="hill-river-details">
      {elements.map((el, i) => (
        <primitive key={el.uuid || i} object={el} />
      ))}
    </group>
  );
}