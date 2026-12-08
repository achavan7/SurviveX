// Reusable interior shell for Coastal District buildings — M5 Building Interiors and Interactions.
// Renders a furnished interior given a building's footprint, position, rotation, and style.
// The interior is positioned INSIDE the building footprint, with walls, floor, and basic furniture.
// When the player enters a building, this component renders; when outside, the exterior building renders.

import { useMemo } from "react";
import * as THREE from "three";
import { getBuildingStyle, getVariantColor } from "./BuildingTypes.js";
import { getMeshHeight } from "./terrain.js";

// --- Shared geometries ---
const WALL_SEGMENT = new THREE.BoxGeometry(2, 3, 0.3);
const FLOOR_PLANE = new THREE.PlaneGeometry(1, 1, 4, 4);
const DESK = new THREE.BoxGeometry(1.6, 0.8, 1.6);
const CHAIR_SEAT = new THREE.BoxGeometry(0.5, 0.08, 0.5);
const TABLE = new THREE.BoxGeometry(1.2, 0.8, 0.8);
const BED = new THREE.BoxGeometry(2, 0.5, 1.8);
const CABINET = new THREE.BoxGeometry(0.8, 2.2, 0.4);
const SHELVES = new THREE.BoxGeometry(1.2, 2.2, 0.2);
const LIGHT_FIXTURE = new THREE.BoxGeometry(0.3, 0.8, 0.3);

// Materials - shared color palettes
const WOOD_MAT = new THREE.MeshStandardMaterial({ color: "#8b6b45", roughness: 0.9, metalness: 0 });
const METAL_MAT = new THREE.MeshStandardMaterial({ color: "#5d8046", roughness: 0.7, metalness: 0.55 });
const CARPET_MAT = new THREE.MeshStandardMaterial({ color: "#5d8046", roughness: 0.9, metalness: 0 });
const GLASS_MAT = new THREE.MeshStandardMaterial({ color: "#b7d8dc", roughness: 0.18, metalness: 0.18, transparent: true, opacity: 0.7 });

function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export default function Interior({ building, position, size, rotation }) {
  const els = useMemo(() => {
    const els = [];
    const rng = createRng(202650);

    if (!building || !position) return els;

    const [width, depth] = building.footprint;
    const storeys = Math.max(1, building.storeys ?? 1);
    const floorHeight = Math.max(1, building.floorHeight ?? 5);
    const height = storeys * floorHeight;
    const family = building.family ?? "house";
    const styleId = building.style ?? "portuguese";
    const palette = getPalette(styleId, rng());

    // Floor covering
    const floorY = 0.02;
    const floor = new THREE.Mesh(FLOOR_PLANE, CARPET_MAT);
    floor.position.set(position.x, floorY, position.z);
    floor.rotation.y = (rotation ?? 0);
    floor.receiveShadow = true;
    els.push(floor);

    // Interior walls (4 walls, with door opening on one wall)
    const wallHeight = height - 0.1;
    const wallThickness = 0.3;
    const doorWidth = 2.2;
    const doorHeight = 2.5;

    // Wall 1: front wall (with door)
    const wall1 = new THREE.Mesh(WALL_SEGMENT, new THREE.MeshStandardMaterial({ color: palette.wallColor ?? "#d2b48c", roughness: 0.8, metalness: 0 }));
    wall1.position.set(position.x, wallHeight / 2, position.z + depth / 2 + wallThickness / 2);
    wall1.scale.set(width + doorWidth + 0.5, wallHeight, wallThickness);
    wall1.castShadow = true;
    wall1.receiveShadow = true;
    els.push(wall1);

    // Wall 2: back wall
    const wall2 = new THREE.Mesh(WALL_SEGMENT, new THREE.MeshStandardMaterial({ color: palette.wallColor ?? "#d2b48c", roughness: 0.8, metalness: 0 }));
    wall2.position.set(position.x, wallHeight / 2, position.z - depth / 2 - wallThickness / 2);
    wall2.scale.set(width + doorWidth + 0.5, wallHeight, wallThickness);
    wall2.castShadow = true;
    wall2.receiveShadow = true;
    els.push(wall2);

    // Wall 3: left wall
    const wall3 = new THREE.Mesh(WALL_SEGMENT, new THREE.MeshStandardMaterial({ color: palette.wallColor ?? "#d2b48c", roughness: 0.8, metalness: 0 }));
    wall3.position.set(position.x - width / 2 - wallThickness / 2, wallHeight / 2, position.z);
    wall3.scale.set(wallThickness, wallHeight, depth + doorWidth + 0.5);
    wall3.castShadow = true;
    wall3.receiveShadow = true;
    els.push(wall3);

    // Wall 4: right wall
    const wall4 = new THREE.Mesh(WALL_SEGMENT, new THREE.MeshStandardMaterial({ color: palette.wallColor ?? "#d2b48c", roughness: 0.8, metalness: 0 }));
    wall4.position.set(position.x + width / 2 + wallThickness / 2, wallHeight / 2, position.z);
    wall4.scale.set(wallThickness, wallHeight, depth + doorWidth + 0.5);
    wall4.castShadow = true;
    wall4.receiveShadow = true;
    els.push(wall4);

    // Door opening in wall1 (we don't render the door here, just the wall with gap)
    // We'll render the door as a separate mesh that can be opened/closed

    // Door itself
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(doorWidth, doorHeight, wallThickness),
      new THREE.MeshStandardMaterial({ color: palette.wallColor ?? "#d2b48c", roughness: 0.8, metalness: 0 })
    );
    door.position.set(position.x, wallHeight / 2 + doorHeight / 2, position.z + depth / 2 + wallThickness / 2 + doorWidth / 2 + 0.01);
    door.castShadow = true;
    door.receiveShadow = true;
    els.push(door);

    // Window (simple glass panel)
    const window = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 1.2, 0.08),
      GLASS_MAT
    );
    window.position.set(position.x, wallHeight / 2 + 0.6, position.z + depth / 2 + 0.1);
    window.castShadow = true;
    window.receiveShadow = true;
    els.push(window);

    // --- Furniture placement ---

    // Desk area (against right wall)
    for (let i = 0; i < 1; i++) {
      const x = position.x + width / 2 - 2 + (rng() - 0.5) * 2;
      const z = position.z - depth / 2 + 2 + (rng() - 0.5) * 2;
      const h = getMeshHeight(x, z);
      const desk = new THREE.Mesh(DESK, WOOD_MAT);
      desk.position.set(x, h + 0.4, z);
      desk.castShadow = true;
      desk.receiveShadow = true;
      els.push(desk);

      // Chair
      const chair = new THREE.Mesh(CHAIR_SEAT, WOOD_MAT);
      chair.position.set(x - 0.8, h + 0.05, z);
      chair.castShadow = true;
      chair.receiveShadow = true;
      els.push(chair);
    }

    // Table in centre
    const tableX = position.x;
    const tableZ = position.z + (rng() - 0.5) * depth / 2;
    const hTable = getMeshHeight(tableX, tableZ);
    const table = new THREE.Mesh(TABLE, WOOD_MAT);
    table.position.set(tableX, hTable + 0.4, tableZ);
    table.castShadow = true;
    table.receiveShadow = true;
    els.push(table);

    // Bookshelves against back wall
    for (let i = 0; i < 2; i++) {
      const x = position.x + (rng() - 0.5) * width / 2;
      const z = position.z - depth / 2 + 1;
      const h = getMeshHeight(x, z);
      const shelf = new THREE.Mesh(SHELVES, METAL_MAT);
      shelf.position.set(x, h + 1.1, z);
      shelf.castShadow = true;
      shelf.receiveShadow = true;
      els.push(shelf);
    }

    // Bed (if hospitality or residential)
    if (family === "hospitality" || family === "house") {
      const bedX = position.x + (rng() - 0.5) * width / 2;
      const bedZ = position.z + depth / 2 - 3;
      const hBed = getMeshHeight(bedX, bedZ);
      const bedFrame = new THREE.Mesh(BED, new THREE.MeshStandardMaterial({ color: "#6b4234", roughness: 0.8, metalness: 0 }));
      bedFrame.position.set(bedX, hBed + 0.25, bedZ);
      bedFrame.castShadow = true;
      bedFrame.receiveShadow = true;
      els.push(bedFrame);

      // Pillows
      for (let i = 0; i < 2; i++) {
        const px = bedX + (rng() - 0.5) * 1.5;
        const pz = bedZ + (rng() - 0.5) * 0.8;
        const hp = getMeshHeight(px, pz);
        const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.2, 0.4), new THREE.MeshStandardMaterial({ color: "#f5f5dc", roughness: 0.7, metalness: 0 }));
        pillow.position.set(px, hp + 1.2, pz);
        pillow.castShadow = false;
        pillow.receiveShadow = true;
        els.push(pillow);
      }
    }

    // Cabinet against wall
    for (let i = 0; i < 1; i++) {
      const x = position.x - width / 2 + 1 + (rng() - 0.5) * 2;
      const z = position.z + depth / 2 - 1;
      const h = getMeshHeight(x, z);
      const cabinet = new THREE.Mesh(CABINET, METAL_MAT);
      cabinet.position.set(x, h + 1.1, z);
      cabinet.castShadow = true;
      cabinet.receiveShadow = true;
      els.push(cabinet);
    }

    // Plants
    for (let i = 0; i < 2; i++) {
      const x = position.x + (rng() - 0.5) * width / 2;
      const z = position.z + (rng() - 0.5) * depth / 2;
      const h = getMeshHeight(x, z);
      const pot = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, 0.4, 0.4),
        new THREE.MeshStandardMaterial({ color: "#5d8046", roughness: 0.9, metalness: 0 })
      );
      pot.position.set(x, h + 0.2, z);
      pot.castShadow = false;
      pot.receiveShadow = true;
      els.push(pot);

      const plant = new THREE.Mesh(
        new THREE.SphereGeometry(0.3, 12, 12),
        new THREE.MeshStandardMaterial({ color: "#3d6b3f", roughness: 0.7, metalness: 0 })
      );
      plant.position.set(x, h + 1.0, z);
      plant.castShadow = false;
      plant.receiveShadow = true;
      els.push(plant);
    }

    // Light fixture
    for (let i = 0; i < 1; i++) {
      const x = position.x + (rng() - 0.5) * width;
      const z = position.z + (rng() - 0.5) * depth / 2;
      const h = getMeshHeight(x, z);
      const light = new THREE.Mesh(LIGHT_FIXTURE, new THREE.MeshStandardMaterial({ color: "#fff8e1", roughness: 0.8, metalness: 0.1 }));
      light.position.set(x, h + 2, z);
      light.castShadow = true;
      light.receiveShadow = true;
      // bulb
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 12), new THREE.MeshStandardMaterial({ emissive: "#ffe9a8", emissiveIntensity: 1.4, roughness: 0.4 }));
      bulb.position.set(x, h + 2.4, z);
      els.push(light, bulb);
    }

    return els;
  }, [building, position, size, rotation]);

  return (
    <group name={`interior-${building?.id ?? "generic"}`}>
      {els.map((el, i) => (
        <primitive key={el.uuid || i} object={el} />
      ))}
    </group>
  );
}

function getPalette(styleId, seed) {
  const style = getBuildingStyle(styleId);
  const wallColor = getVariantColor(style.baseColor, seed);
  const roofColor = getVariantColor(style.roofColor, seed + 7, 0.035);
  return {
    style,
    wall: wallColor,
    roof: roofColor,
    trim: new THREE.MeshStandardMaterial({ color: style.trimColor, roughness: 0.8, metalness: 0.02 }),
    glass: new THREE.MeshStandardMaterial({ color: "#9fbfc9", roughness: 0.22, metalness: 0.28, transparent: true, opacity: 0.72 }),
    dark: new THREE.MeshStandardMaterial({ color: "#30383b", roughness: 0.65, metalness: 0.25 }),
    wood: new THREE.MeshStandardMaterial({ color: "#8b6b45", roughness: 0.9, metalness: 0 }),
    canvas: new THREE.MeshStandardMaterial({ color: style.accentColor, roughness: 0.82, metalness: 0, side: THREE.DoubleSide }),
    sign: new THREE.MeshStandardMaterial({ color: style.accentColor, roughness: 0.58, metalness: 0.12 }),
  };
}