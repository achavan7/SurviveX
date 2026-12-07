// Residential details for Coastal District 001 — M4 Environment and City Details
// Compound walls, gardens, small outdoor furniture, shopfront surroundings.
// All props sample getMeshHeight() from terrain.js.

import { useMemo } from "react";
import * as THREE from "three";
import { getMeshHeight } from "./terrain.js";

// --- Shared geometries ---
const WALL_SEGMENT = new THREE.BoxGeometry(2, 1.5, 0.3);
const GARDEN_PATCH = new THREE.PlaneGeometry(4, 4);
const GARDEN_PLANT = new THREE.SphereGeometry(0.4, 12, 12);
const GARDEN_PLANT_TRUNK = new THREE.CylinderGeometry(0.1, 0.1, 0.8, 6);
const CHAIR_SEAT = new THREE.BoxGeometry(0.5, 0.08, 0.5);
const TABLE = new THREE.BoxGeometry(1.2, 0.8, 0.8);
const SHOPFRONT_AWNING = new THREE.BoxGeometry(2, 0.1, 0.8);

// Materials
const WALL_MAT = new THREE.MeshStandardMaterial({ color: "#d2b48c", roughness: 0.8, metalness: 0 });
const GARDEN_MAT = new THREE.MeshStandardMaterial({ color: "#7ebc39", roughness: 0.9, metalness: 0 });
const PLANT_MAT = new THREE.MeshStandardMaterial({ color: "#3d6b3f", roughness: 0.7, metalness: 0 });
const PLANT_TRUNK_MAT = new THREE.MeshStandardMaterial({ color: "#8b5a2b", roughness: 0.8, metalness: 0.05 });
const CHAIR_MAT = new THREE.MeshStandardMaterial({ color: "#8b6b45", roughness: 0.9, metalness: 0 });
const TABLE_MAT = new THREE.MeshStandardMaterial({ color: "#6b5a45", roughness: 0.8, metalness: 0 });
const AWNING_MAT = new THREE.MeshStandardMaterial({ color: "#c9553f", roughness: 0.8, metalness: 0 });

export default function ResidentialDetails() {
  const elements = useMemo(() => {
    const els = [];

    // 1. Compound walls around residential houses
    // North boundary
    for (let x = -130; x <= 60; x += 2) {
      const z = 110;
      if (x >= -150 && x <= 80) {
        const h = getMeshHeight(x, z);
        const wall = new THREE.Mesh(WALL_SEGMENT, WALL_MAT);
        wall.position.set(x, h + 0.75, z);
        wall.castShadow = true;
        wall.receiveShadow = true;
        els.push(wall);
      }
    }
    // South boundary
    for (let x = -130; x <= 60; x += 2) {
      const z = 290;
      if (x >= -150 && x <= 80) {
        const h = getMeshHeight(x, z);
        const wall = new THREE.Mesh(WALL_SEGMENT, WALL_MAT);
        wall.position.set(x, h + 0.75, z);
        wall.castShadow = true;
        wall.receiveShadow = true;
        els.push(wall);
      }
    }
    // East boundary
    for (let z = 110; z <= 290; z += 2) {
      const x = 70;
      if (z >= 100 && z <= 300) {
        const h = getMeshHeight(x, z);
        const wall = new THREE.Mesh(WALL_SEGMENT, WALL_MAT);
        wall.position.set(x, h + 0.75, z);
        wall.rotation.y = Math.PI / 2;
        wall.castShadow = true;
        wall.receiveShadow = true;
        els.push(wall);
      }
    }
    // West boundary
    for (let z = 110; z <= 290; z += 2) {
      const x = -140;
      if (z >= 100 && z <= 300) {
        const h = getMeshHeight(x, z);
        const wall = new THREE.Mesh(WALL_SEGMENT, WALL_MAT);
        wall.position.set(x, h + 0.75, z);
        wall.rotation.y = Math.PI / 2;
        wall.castShadow = true;
        wall.receiveShadow = true;
        els.push(wall);
      }
    }

    // 2. Gardens with plants and furniture
    const gardenPositions = [];
    for (let x = -120; x <= 50; x += 20) {
      for (let z = 120; z <= 280; z += 30) {
        if (x >= -150 && x <= 80 && z >= 100 && z <= 300) {
          gardenPositions.push({ x, z });
        }
      }
    }

    gardenPositions.forEach((pos) => {
      const h = getMeshHeight(pos.x, pos.z);
      // garden patch
      const garden = new THREE.Mesh(GARDEN_PATCH, GARDEN_MAT);
      garden.position.set(pos.x, h + 0.01, pos.z);
      garden.rotation.x = -Math.PI / 2;
      garden.castShadow = false;
      garden.receiveShadow = true;
      els.push(garden);

      // plant
      const trunk = new THREE.Mesh(GARDEN_PLANT_TRUNK, PLANT_TRUNK_MAT);
      trunk.position.set(pos.x, h + 0.4, pos.z);
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      const plant = new THREE.Mesh(GARDEN_PLANT, PLANT_MAT);
      plant.position.set(pos.x, h + 0.9, pos.z);
      plant.castShadow = true;
      plant.receiveShadow = true;
      els.push(trunk, plant);

      // outdoor furniture
      const chair = new THREE.Mesh(CHAIR_SEAT, CHAIR_MAT);
      chair.position.set(pos.x - 1.2, h + 0.3, pos.z + 0.5);
      chair.castShadow = true;
      chair.receiveShadow = true;
      els.push(chair);

      const table = new THREE.Mesh(TABLE, TABLE_MAT);
      table.position.set(pos.x - 1.2, h + 0.4, pos.z - 0.5);
      table.castShadow = true;
      table.receiveShadow = true;
      els.push(table);
    });

    // 3. Shopfront awnings in commercial area
    const shopPositions = [];
    for (let x = -80; x <= 140; x += 20) {
      for (let z = -140; z <= 80; z += 25) {
        if (x >= -90 && x <= 150 && z >= -160 && z <= 100) {
          shopPositions.push({ x, z });
        }
      }
    }

    shopPositions.forEach((pos) => {
      const h = getMeshHeight(pos.x, pos.z);
      const awning = new THREE.Mesh(SHOPFRONT_AWNING, AWNING_MAT);
      awning.position.set(pos.x, h + 3, pos.z);
      awning.castShadow = true;
      awning.receiveShadow = true;
      els.push(awning);
    });

    return els;
  }, []);

  return (
    <group name="residential-details">
      {elements.map((el, i) => (
        <primitive key={el.uuid || i} object={el} />
      ))}
    </group>
  );
}