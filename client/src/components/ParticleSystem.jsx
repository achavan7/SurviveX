import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { hazardsRegistry } from "../game/hazards.js";
import { getParticleProfileForIntensity } from "../game/fireSpread.js";

const MAX_SMOKE_INSTANCES = 160;
const MAX_EMBER_INSTANCES = 100;

const smokePuffGeometry = new THREE.IcosahedronGeometry(0.5, 1);
const emberSparkGeometry = new THREE.OctahedronGeometry(0.065, 0);

const lightSmokeColor = new THREE.Color("#94a3b8");
const denseSmokeColor = new THREE.Color("#334155");
const hotEmberColor = new THREE.Color("#fde047");
const coolEmberColor = new THREE.Color("#ea580c");

function createParticlePool(count) {
  const pool = [];
  for (let i = 0; i < count; i++) {
    pool.push({
      active: false,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      age: 0,
      maxLife: 1,
      baseScale: 0.2,
    });
  }
  return pool;
}

/**
 * Dynamic smoke cloud visual for a FireHazard. Scales size, opacity, and soot
 * darkness continuously with `hazard.intensity` from inside `useFrame`.
 */
export function SmokeCloud({ hazard }) {
  const meshRef = useRef();
  const materialRef = useRef();

  useFrame(({ clock }, delta) => {
    const mesh = meshRef.current;
    const material = materialRef.current;
    if (!mesh || !material) return;

    const isActive = Boolean(hazard?.active && hazard.intensity > 0);
    mesh.visible = isActive;
    if (!isActive) return;

    const { opacity, density } = hazard.getSmokeEffect();
    const intensity = Math.max(0, Math.min(1, hazard.intensity));
    const targetScale = 0.55 + density * 0.95;

    // Driven by the frame clock, not React state: re-rendering 60 times a
    // second just to bob a mesh would starve the rest of the game.
    const baseY = hazard.position.y + 1.0 + intensity * 0.35;
    mesh.position.set(
      hazard.position.x,
      baseY + Math.sin(clock.getElapsedTime() * 2) * 0.06,
      hazard.position.z
    );
    mesh.scale.setScalar(targetScale);
    mesh.rotation.y += delta * (0.12 + intensity * 0.2);

    material.opacity = Math.max(0.08, opacity * (0.45 + intensity * 0.55));
    material.color.copy(lightSmokeColor).lerp(denseSmokeColor, intensity);
  });

  if (!hazard) return null;

  return (
    <mesh
      ref={meshRef}
      position={[hazard.position.x, hazard.position.y + 1, hazard.position.z]}
    >
      <sphereGeometry args={[0.55, 8, 6]} />
      <meshStandardMaterial
        ref={materialRef}
        color="#64748b"
        transparent
        opacity={0.35}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </mesh>
  );
}

/**
 * Intensity-driven particle renderer inside the R3F frame loop.
 * Emits rising smoke plumes and glowing embers scaled by each active fire's
 * intensity, and also renders pooled bursts from `hazardsRegistry.particleSystem`.
 */
export default function ParticleSystem({
  hazards = null,
  tickRegistryParticles = false,
} = {}) {
  const smokeMeshRef = useRef(null);
  const emberMeshRef = useRef(null);

  const smokePoolRef = useRef(null);
  if (!smokePoolRef.current) {
    smokePoolRef.current = createParticlePool(MAX_SMOKE_INSTANCES);
  }
  const emberPoolRef = useRef(null);
  if (!emberPoolRef.current) {
    emberPoolRef.current = createParticlePool(MAX_EMBER_INSTANCES);
  }

  const accumulatorsRef = useRef(new Map());
  const scratchRef = useRef(null);
  if (!scratchRef.current) {
    scratchRef.current = {
      dummy: new THREE.Object3D(),
      color: new THREE.Color(),
    };
  }

  const materials = useMemo(() => {
    const smoke = new THREE.MeshStandardMaterial({
      color: "#64748b",
      transparent: true,
      opacity: 0.45,
      roughness: 1,
      depthWrite: false,
    });
    const ember = new THREE.MeshBasicMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { smoke, ember };
  }, []);

  useEffect(() => {
    return () => {
      materials.smoke.dispose();
      materials.ember.dispose();
    };
  }, [materials]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (dt <= 0) return;

    if (tickRegistryParticles && hazardsRegistry.particleSystem.active) {
      hazardsRegistry.particleSystem.update(dt);
    }

    const activeHazards = hazards
      ? hazards.filter((h) => h?.active && h.intensity > 0)
      : hazardsRegistry.getAllActiveHazards();

    const smokePool = smokePoolRef.current;
    const emberPool = emberPoolRef.current;
    const accumulators = accumulatorsRef.current;

    // Spawn rising smoke and embers proportional to each hazard's intensity.
    for (const hazard of activeHazards) {
      if (!hazard?.active || hazard.intensity <= 0 || !hazard.position) continue;
      const profile = getParticleProfileForIntensity(hazard.intensity);

      let acc = accumulators.get(hazard.id);
      if (!acc) {
        acc = { smoke: 0, ember: 0 };
        accumulators.set(hazard.id, acc);
      }

      acc.smoke += profile.smokeRate * dt;
      while (acc.smoke >= 1) {
        acc.smoke -= 1;
        const slot = smokePool.find((p) => !p.active);
        if (!slot) break;
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.random() * profile.spreadRadius;
        slot.active = true;
        slot.age = 0;
        slot.maxLife = 1.6 + Math.random() * 1.4;
        slot.x = hazard.position.x + Math.cos(angle) * radius;
        slot.y = hazard.position.y + 0.35 + Math.random() * 0.25;
        slot.z = hazard.position.z + Math.sin(angle) * radius;
        slot.vx = (Math.random() - 0.5) * 0.35;
        slot.vy = profile.riseSpeed * (0.8 + Math.random() * 0.4);
        slot.vz = (Math.random() - 0.5) * 0.35;
        slot.baseScale = profile.smokeScale * (0.75 + Math.random() * 0.5);
      }

      acc.ember += profile.emberRate * dt;
      while (acc.ember >= 1) {
        acc.ember -= 1;
        const slot = emberPool.find((p) => !p.active);
        if (!slot) break;
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.random() * (profile.spreadRadius * 0.65);
        slot.active = true;
        slot.age = 0;
        slot.maxLife = 0.6 + Math.random() * 0.7;
        slot.x = hazard.position.x + Math.cos(angle) * radius;
        slot.y = hazard.position.y + 0.2 + Math.random() * 0.35;
        slot.z = hazard.position.z + Math.sin(angle) * radius;
        slot.vx = (Math.random() - 0.5) * 0.9;
        slot.vy = profile.emberSpeed * (0.75 + Math.random() * 0.5);
        slot.vz = (Math.random() - 0.5) * 0.9;
        slot.baseScale = 0.7 + hazard.intensity * 0.8;
      }
    }

    const { dummy, color } = scratchRef.current;

    // Update & upload smoke instances (pooled smoke + registry burst particles).
    const smokeMesh = smokeMeshRef.current;
    if (smokeMesh) {
      let instanceIndex = 0;

      for (let i = 0; i < smokePool.length; i++) {
        const p = smokePool[i];
        if (!p.active) continue;
        p.age += dt;
        if (p.age >= p.maxLife) {
          p.active = false;
          continue;
        }
        const lifeRatio = p.age / p.maxLife;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;

        const scale = p.baseScale * (0.65 + lifeRatio * 1.45) * (1 - lifeRatio * 0.35);
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(lifeRatio * 1.4, lifeRatio * 2.1, 0);
        dummy.scale.setScalar(Math.max(0.001, scale));
        dummy.updateMatrix();
        smokeMesh.setMatrixAt(instanceIndex, dummy.matrix);

        color.copy(denseSmokeColor).lerp(lightSmokeColor, lifeRatio);
        smokeMesh.setColorAt(instanceIndex, color);
        instanceIndex++;
      }

      // Also render any burst particles emitted into hazardsRegistry.particleSystem.
      const registryParticles = hazardsRegistry.particleSystem.getActiveParticles();
      for (
        let i = 0;
        i < registryParticles.length && instanceIndex < MAX_SMOKE_INSTANCES;
        i++
      ) {
        const rp = registryParticles[i];
        dummy.position.copy(rp.position);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(Math.max(0.001, rp.size * 1.5));
        dummy.updateMatrix();
        smokeMesh.setMatrixAt(instanceIndex, dummy.matrix);
        smokeMesh.setColorAt(instanceIndex, lightSmokeColor);
        instanceIndex++;
      }

      smokeMesh.count = instanceIndex;
      smokeMesh.instanceMatrix.needsUpdate = true;
      if (smokeMesh.instanceColor) smokeMesh.instanceColor.needsUpdate = true;
    }

    // Update & upload glowing ember instances.
    const emberMesh = emberMeshRef.current;
    if (emberMesh) {
      let instanceIndex = 0;

      for (let i = 0; i < emberPool.length; i++) {
        const p = emberPool[i];
        if (!p.active) continue;
        p.age += dt;
        if (p.age >= p.maxLife) {
          p.active = false;
          continue;
        }
        const lifeRatio = p.age / p.maxLife;
        p.x += (p.vx + Math.sin(p.age * 12 + i) * 0.25) * dt;
        p.y += p.vy * dt;
        p.z += (p.vz + Math.cos(p.age * 11 + i) * 0.25) * dt;

        const scale = p.baseScale * (1 - lifeRatio * 0.85);
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(p.age * 4, p.age * 6, 0);
        dummy.scale.setScalar(Math.max(0.001, scale));
        dummy.updateMatrix();
        emberMesh.setMatrixAt(instanceIndex, dummy.matrix);

        color.copy(hotEmberColor).lerp(coolEmberColor, lifeRatio);
        emberMesh.setColorAt(instanceIndex, color);
        instanceIndex++;
      }

      emberMesh.count = instanceIndex;
      emberMesh.instanceMatrix.needsUpdate = true;
      if (emberMesh.instanceColor) emberMesh.instanceColor.needsUpdate = true;
    }
  });

  return (
    <group name="fire-particle-system">
      <instancedMesh
        ref={smokeMeshRef}
        args={[smokePuffGeometry, materials.smoke, MAX_SMOKE_INSTANCES]}
        count={0}
        frustumCulled={false}
      />
      <instancedMesh
        ref={emberMeshRef}
        args={[emberSparkGeometry, materials.ember, MAX_EMBER_INSTANCES]}
        count={0}
        frustumCulled={false}
      />
    </group>
  );
}
