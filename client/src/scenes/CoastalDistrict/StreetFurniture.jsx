// Street furniture for Coastal District 001 — M4 Environment and City Details
// Streetlights, benches, dustbins, road signs, traffic signs, electricity poles.
// All positions derive from road waypoints and snap to getMeshHeight().
// Uses deterministic RNG to satisfy React Hook purity rules.

import { useMemo } from "react";
import * as THREE from "three";
import { getMeshHeight } from "./terrain.js";
import {
  ALL_ROADS,
  COASTAL_HIGHWAY,
  TOWN_SPINE,
  MARKET_STREET,
  HARBOUR_ROAD,
} from "./roads.js";

// --- Shared geometries ---
const LAMP_POST = new THREE.CylinderGeometry(0.08, 0.12, 5, 8);
const LAMP_BULB = new THREE.SphereGeometry(0.28, 12, 12);
const BENCH_SEAT = new THREE.BoxGeometry(1.8, 0.2, 0.5);
const BENCH_LEG = new THREE.CylinderGeometry(0.08, 0.08, 0.6, 6);
const DUSTBIN = new THREE.BoxGeometry(0.6, 0.9, 0.6);
const SIGN_POST = new THREE.BoxGeometry(0.1, 2.2, 0.1);
const TRAFFIC_SIGN = new THREE.BoxGeometry(0.6, 0.6, 0.02);


// Materials
const LAMP_MAT = new THREE.MeshStandardMaterial({ color: "#3a3f42", roughness: 0.6, metalness: 0.4 });
const BULB_MAT = new THREE.MeshStandardMaterial({ emissive: "#ffe9a8", emissiveIntensity: 1.4, roughness: 0.4 });
const WOOD_MAT = new THREE.MeshStandardMaterial({ color: "#8b6b45", roughness: 0.9, metalness: 0 });
const METAL_MAT = new THREE.MeshStandardMaterial({ color: "#5d8046", roughness: 0.8, metalness: 0.55 });
const SIGN_MAT = new THREE.MeshStandardMaterial({ color: "#e8e1c8", roughness: 0.9, metalness: 0 });

const WIRE_MAT = new THREE.MeshStandardMaterial({ color: "#5d8046", roughness: 0.8, metalness: 0.5 });



export default function StreetFurniture() {
  const elements = useMemo(() => {
    const els = [];

    // 1. Streetlights along arterial roads
    const arterialRoads = [COASTAL_HIGHWAY, TOWN_SPINE, MARKET_STREET];
    arterialRoads.forEach((road) => {
      if (!road.waypoints) return;
      for (let i = 0; i < road.waypoints.length - 1; i++) {
        const a = road.waypoints[i];
        const b = road.waypoints[i + 1];
        const count = Math.max(1, Math.floor(Math.hypot(b.x - a.x, b.z - a.z) / 40));
        for (let k = 0; k <= count; k++) {
          const t = k / count;
          const x = a.x + (b.x - a.x) * t;
          const z = a.z + (b.z - a.z) * t;
          const h = getMeshHeight(x, z);
          const post = new THREE.Mesh(LAMP_POST, LAMP_MAT);
          post.position.set(x, h + 2.5, z);
          post.castShadow = true;
          post.receiveShadow = true;
          els.push(post);

          const bulb = new THREE.Mesh(LAMP_BULB, BULB_MAT);
          bulb.position.set(x, h + 4.95, z);
          bulb.castShadow = true;
          els.push(bulb);
        }
      }
    });

    // 2. Benches along residential segment of Town Spine
    if (TOWN_SPINE.waypoints) {
      for (let i = 0; i < TOWN_SPINE.waypoints.length - 1; i++) {
        const a = TOWN_SPINE.waypoints[i];
        const b = TOWN_SPINE.waypoints[i + 1];
        const midX = (a.x + b.x) / 2;
        const midZ = (a.z + b.z) / 2;
        if (midZ > 80 && midZ < 260) {
          // lamp
          const h = getMeshHeight(midX, midZ);
          const post = new THREE.Mesh(LAMP_POST, LAMP_MAT);
          post.position.set(midX, h + 2.5, midZ);
          post.castShadow = true;
          post.receiveShadow = true;
          els.push(post);

          const bulb = new THREE.Mesh(LAMP_BULB, BULB_MAT);
          bulb.position.set(midX, h + 4.95, midZ);
          bulb.castShadow = true;
          els.push(bulb);

          // bench every ~80m
          if (i % 4 === 0) {
            const legMaterial = new THREE.MeshStandardMaterial({ color: "#3a3f42", roughness: 0.6, metalness: 0.4 });
            const seat = new THREE.Mesh(BENCH_SEAT, WOOD_MAT);
            seat.position.set(midX, h + 0.3, midZ);
            seat.castShadow = true;
            seat.receiveShadow = true;
            els.push(seat);

            [-1, 1].flatMap((sx) => [-1, 1].map((sz) => {
              const leg = new THREE.Mesh(BENCH_LEG, legMaterial);
              leg.position.set(midX + sx * 0.45, h + 0.15, midZ + sz * 0.25);
              leg.castShadow = true;
              leg.receiveShadow = true;
              els.push(leg);
            }));

            const back = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.15, 0.3), WOOD_MAT);
            back.position.set(midX, h + 0.7, midZ + 0.15);
            back.castShadow = true;
            back.receiveShadow = true;
            els.push(back);
          }
        }
      }
    }

    // 3. Dustbins at road segments
    ALL_ROADS.forEach((road) => {
      if (!road.waypoints) return;
      for (let i = 0; i < road.waypoints.length - 1; i++) {
        const a = road.waypoints[i];
        const b = road.waypoints[i + 1];
        const midX = (a.x + b.x) / 2;
        const midZ = (a.z + b.z) / 2;
        const h = getMeshHeight(midX, midZ);
        const bin = new THREE.Mesh(DUSTBIN, METAL_MAT);
        bin.position.set(midX, h + 0.45, midZ);
        bin.castShadow = true;
        bin.receiveShadow = true;
        els.push(bin);
      }
    });

    // 4. Road signs at key junctions
    const signLocations = [
      { x: 0, z: 0 },
      { x: MARKET_STREET.waypoints[MARKET_STREET.waypoints.length - 1].x, z: MARKET_STREET.waypoints[MARKET_STREET.waypoints.length - 1].z },
      { x: HARBOUR_ROAD.waypoints[HARBOUR_ROAD.waypoints.length - 1].x, z: HARBOUR_ROAD.waypoints[HARBOUR_ROAD.waypoints.length - 1].z },
    ];
    signLocations.forEach((loc) => {
      const h = getMeshHeight(loc.x, loc.z);
      const post = new THREE.Mesh(SIGN_POST, METAL_MAT);
      post.position.set(loc.x, h + 1.1, loc.z);
      post.castShadow = true;
      post.receiveShadow = true;
      els.push(post);

      const signFace = new THREE.Mesh(TRAFFIC_SIGN, SIGN_MAT);
      signFace.position.set(loc.x, h + 2.2, loc.z + 0.01);
      signFace.castShadow = true;
      els.push(signFace);
    });

    // 5. Electricity poles along coastal highway
    if (COASTAL_HIGHWAY.waypoints) {
      for (let i = 0; i < COASTAL_HIGHWAY.waypoints.length - 1; i++) {
        const a = COASTAL_HIGHWAY.waypoints[i];
        const b = COASTAL_HIGHWAY.waypoints[i + 1];
        const midX = (a.x + b.x) / 2;
        const midZ = (a.z + b.z) / 2;
        const h = getMeshHeight(midX, midZ);
        const pole = new THREE.Mesh(LAMP_POST, METAL_MAT);
        pole.position.set(midX, h + 3, midZ);
        pole.castShadow = true;
        pole.receiveShadow = true;
        els.push(pole);

        const wire1 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 6, 0.02), WIRE_MAT);
        wire1.position.set(midX, h + 4.5, midZ);
        wire1.rotation.z = Math.PI / 4;
        els.push(wire1);

        const wire2 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 6, 0.02), WIRE_MAT);
        wire2.position.set(midX, h + 4.5, midZ);
        wire2.rotation.z = -Math.PI / 4;
        els.push(wire2);
      }
    }

    return els;
  }, []);

  return (
    <group name="street-furniture">
      {elements.map((el, i) => (
        <primitive key={el.uuid || i} object={el} />
      ))}
    </group>
  );
}