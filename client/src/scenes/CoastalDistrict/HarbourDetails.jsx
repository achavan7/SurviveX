// Harbour details for Coastal District 001 — M4 Environment and City Details
// Fishing equipment, nets, crates, fish market surroundings, harbour equipment, dockside details.
// All props sample getMeshHeight() from terrain.js.
// Uses deterministic RNG to satisfy React Hook purity rules.

import { useMemo } from "react";
import * as THREE from "three";
import { getMeshHeight } from "./terrain.js";
import { HARBOUR_QUAY } from "./roads.js";

function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export default function HarbourDetails() {
  const elements = useMemo(() => {
    const rng = createRng(202642);
    const els = [];

    // 1. Fishing nets and crates around the harbour basin
    for (let i = 0; i < 12; i++) {
      const x = HARBOUR_QUAY.x + (rng() - 0.5) * 40;
      const z = HARBOUR_QUAY.z + (rng() - 0.5) * 30;
      if (x >= 200 && x <= 360 && z >= -300 && z <= -50) {
        const h = getMeshHeight(x, z);
        const crateSize = rng() > 0.5 ? new THREE.BoxGeometry(0.8, 0.6, 0.8) : new THREE.BoxGeometry(1.2, 0.7, 1.2);
        const crate = new THREE.Mesh(crateSize, new THREE.MeshStandardMaterial({ color: "#8b7a56", roughness: 0.8, metalness: 0 }));
        crate.position.set(x, h + 0.3, z);
        crate.castShadow = true;
        crate.receiveShadow = true;
        crate.rotation.y = rng() * Math.PI;
        els.push(crate);
      }
    }

    // 2. Fishing nets draped on frames or on ground
    for (let i = 0; i < 6; i++) {
      const x = HARBOUR_QUAY.x + (rng() - 0.5) * 50;
      const z = HARBOUR_QUAY.z + (rng() - 0.5) * 40;
      if (x >= 200 && x <= 360 && z >= -300 && z <= -50) {
        const h = getMeshHeight(x, z);
        const net = new THREE.Mesh(new THREE.BoxGeometry(2, 0.1, 2), new THREE.MeshStandardMaterial({ color: "#4a4a4a", roughness: 0.6, metalness: 0.3 }));
        net.position.set(x, h + 0.05, z);
        net.rotation.x = rng() * Math.PI;
        net.rotation.y = rng() * Math.PI * 2;
        net.castShadow = true;
        net.receiveShadow = true;
        const netBunch = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.1, 8, 32), new THREE.MeshStandardMaterial({ color: "#4a4a4a", roughness: 0.6, metalness: 0.3 }));
        netBunch.position.set(x, h + 0.3, z);
        netBunch.rotation.x = rng() * Math.PI / 2;
        els.push(net, netBunch);
      }
    }

    // 3. Small boats near the quay
    for (let i = 0; i < 4; i++) {
      const x = HARBOUR_QUAY.x + (rng() - 0.5) * 30;
      const z = HARBOUR_QUAY.z + 15 + rng() * 20;
      if (x >= 200 && x <= 360) {
        const h = getMeshHeight(x, z);
        const boat = new THREE.Mesh(new THREE.BoxGeometry(2, 0.5, 5), new THREE.MeshStandardMaterial({ color: "#3f6f96", roughness: 0.6, metalness: 0.15 }));
        boat.position.set(x, h - 0.1, z);
        boat.rotation.y = rng() * Math.PI * 2;
        boat.castShadow = true;
        boat.receiveShadow = true;
        els.push(boat);
      }
    }

    // 4. Dock piles / pylons along the quay
    for (let i = 0; i < 8; i++) {
      const angle = (Math.PI * 2 * i) / 8;
      const dist = 15 + rng() * 10;
      const pos = {
        x: HARBOUR_QUAY.x + Math.cos(angle) * dist,
        z: HARBOUR_QUAY.z + Math.sin(angle) * dist,
      };
      if (pos.x >= 200 && pos.x <= 360) {
        const h = getMeshHeight(pos.x, pos.z);
        const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 3, 8), new THREE.MeshStandardMaterial({ color: "#5d8046", roughness: 0.7, metalness: 0.55 }));
        pile.position.set(pos.x, h + 1.5, pos.z);
        pile.castShadow = true;
        pile.receiveShadow = true;
        els.push(pile);
      }
    }

    // 5. Fish market stall surroundings
    for (let i = 0; i < 8; i++) {
      const x = 285 + (rng() - 0.5) * 30;
      const z = -250 + (rng() - 0.5) * 30;
      if (x >= 225 && x <= 360 && z >= -300 && z <= -50) {
        const h = getMeshHeight(x, z);
        const stall = new THREE.Mesh(new THREE.BoxGeometry(3, 1.2, 2), new THREE.MeshStandardMaterial({ color: "#e2765d", roughness: 0.8, metalness: 0 }));
        stall.position.set(x, h + 0.6, z);
        stall.castShadow = true;
        stall.receiveShadow = true;
        const crate = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 0.8), new THREE.MeshStandardMaterial({ color: "#8b7a56", roughness: 0.8, metalness: 0 }));
        crate.position.set(x, h + 0.3, z - 0.8);
        crate.rotation.y = rng() * Math.PI;
        els.push(stall, crate);
      }
    }

    // 6. Harbour equipment — winches near the quay
    for (let i = 0; i < 4; i++) {
      const x = HARBOUR_QUAY.x + (rng() - 0.5) * 30;
      const z = HARBOUR_QUAY.z + (rng() - 0.5) * 20;
      if (x >= 200 && x <= 360) {
        const h = getMeshHeight(x, z);
        const winch = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.2, 0.5), new THREE.MeshStandardMaterial({ color: "#5d8046", roughness: 0.6, metalness: 0.55 }));
        winch.position.set(x, h + 0.6, z);
        winch.castShadow = true;
        winch.receiveShadow = true;
        const drum = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.1, 8, 32), new THREE.MeshStandardMaterial({ color: "#5d8046", roughness: 0.6, metalness: 0.55 }));
        drum.position.set(x, h + 0.9, z);
        drum.rotation.x = Math.PI / 2;
        els.push(winch, drum);
      }
    }

    return els;
  }, []);

  return (
    <group name="harbour-details">
      {elements.map((el, i) => (
        <primitive key={el.uuid || i} object={el} />
      ))}
    </group>
  );
}