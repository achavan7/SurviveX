import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { hazardsRegistry } from "../game/hazards.js";
import { FIRE_STATES, fireSpreadController, getFireState } from "../game/fireSpread.js";
import { multiplayerClient } from "../services/multiplayer.js";

// Shared geometries across all FireHazard instances to minimize GPU buffers.
const outerFlameGeometry = new THREE.ConeGeometry(0.45, 1.35, 10, 1, true);
outerFlameGeometry.translate(0, 0.675, 0);

const sideFlameGeometry = new THREE.ConeGeometry(0.32, 1.0, 8, 1, true);
sideFlameGeometry.translate(0, 0.5, 0);

const innerFlameGeometry = new THREE.ConeGeometry(0.24, 0.85, 8);
innerFlameGeometry.translate(0, 0.425, 0);

const emberPoolGeometry = new THREE.CircleGeometry(0.75, 20);
emberPoolGeometry.rotateX(-Math.PI / 2);

const heatHaloGeometry = new THREE.TorusGeometry(0.55, 0.045, 8, 24);
heatHaloGeometry.rotateX(Math.PI / 2);

function hashSeed(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h % 1000) * 0.017;
}

/**
 * Interactive 3D fire entity bound to a `FireHazard` instance in `hazardsRegistry`.
 * All per-frame flame flicker, light pulsing, heat shimmer, and trigger-zone
 * checks run inside `useFrame` via refs so React never re-renders at 60 Hz.
 */
export default function FireHazard({
  hazard: externalHazard = null,
  id = "fire-hazard",
  position = [0, 0, 0],
  intensity = 0.8,
  maxSpreadZones = 3,
  triggerRadius = 2.5,
  playerRef = null,
  interactive = true,
  showTriggerZone = true,
  onInteract = null,
  onExtinguish = null,
  onEnterTriggerZone = null,
  onLeaveTriggerZone = null,
}) {
  const [px, py, pz] = Array.isArray(position)
    ? position
    : [position?.x ?? 0, position?.y ?? 0, position?.z ?? 0];

  const resolvedId = externalHazard?.id ?? id;
  const phaseOffset = useMemo(() => hashSeed(resolvedId), [resolvedId]);

  const rootRef = useRef(null);
  const flameGroupRef = useRef(null);
  const outerFlameRef = useRef(null);
  const sideFlameARef = useRef(null);
  const sideFlameBRef = useRef(null);
  const innerFlameRef = useRef(null);
  const emberPoolRef = useRef(null);
  const heatHaloRef = useRef(null);
  const triggerRingRef = useRef(null);
  const lightRef = useRef(null);

  const hoveredRef = useRef(false);
  const inZoneRef = useRef(false);
  const wasActiveRef = useRef(true);
  const hazardRef = useRef(externalHazard);

  // Sync external hazard or register in shared hazardsRegistry.
  useEffect(() => {
    if (externalHazard) {
      hazardRef.current = externalHazard;
      fireSpreadController.registerHazard(externalHazard);
      wasActiveRef.current = Boolean(externalHazard.active);
      return undefined;
    }

    let hazard = hazardsRegistry.getHazard(id);
    if (!hazard) {
      hazard = hazardsRegistry.addHazard(id, new THREE.Vector3(px, py, pz), {
        maxSpreadZones,
        baseIntensity: intensity,
      });
      hazard.intensity = intensity;
      hazard.updateSmokeState();
    }
    hazardRef.current = hazard;
    fireSpreadController.registerHazard(hazard);
    wasActiveRef.current = Boolean(hazard.active);
    return undefined;
  }, [externalHazard, id, intensity, maxSpreadZones, px, py, pz]);

  // Per-instance materials so each fire can fade & recolor independently.
  const materials = useMemo(() => {
    const outer = new THREE.MeshBasicMaterial({
      color: "#ea580c",
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const inner = new THREE.MeshBasicMaterial({
      color: "#fde047",
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const ember = new THREE.MeshBasicMaterial({
      color: "#dc2626",
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const heat = new THREE.MeshBasicMaterial({
      color: "#fb923c",
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const triggerRing = new THREE.MeshBasicMaterial({
      color: "#f97316",
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    return { outer, inner, ember, heat, triggerRing };
  }, []);

  const triggerRingGeometry = useMemo(
    () => new THREE.RingGeometry(Math.max(0.2, triggerRadius - 0.08), triggerRadius, 32),
    [triggerRadius]
  );

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((mat) => mat.dispose());
      triggerRingGeometry.dispose();
    };
  }, [materials, triggerRingGeometry]);

  // Reset pointer cursor if unmounted while hovered.
  useEffect(() => {
    return () => {
      if (hoveredRef.current && typeof document !== "undefined") {
        document.body.style.cursor = "auto";
      }
    };
  }, []);

  useFrame(({ clock }) => {
    const hazard = hazardRef.current;
    if (!hazard) return;

    const isActive = Boolean(hazard.active && hazard.intensity > 0);
    if (wasActiveRef.current && !isActive) {
      wasActiveRef.current = false;
      if (inZoneRef.current) {
        inZoneRef.current = false;
        onLeaveTriggerZone?.(hazard);
      }
      if (hoveredRef.current && typeof document !== "undefined") {
        hoveredRef.current = false;
        document.body.style.cursor = "auto";
      }
      onExtinguish?.(hazard);
    } else if (!wasActiveRef.current && isActive) {
      wasActiveRef.current = true;
    }

    if (flameGroupRef.current) {
      flameGroupRef.current.visible = isActive;
    }
    if (triggerRingRef.current) {
      triggerRingRef.current.visible = isActive && showTriggerZone;
    }
    if (lightRef.current) {
      lightRef.current.visible = isActive;
    }

    if (!isActive) return;

    const t = clock.getElapsedTime() + phaseOffset;
    const norm = Math.max(0.05, Math.min(1.2, hazard.intensity));
    const fireState = getFireState(norm);
    const flickerSpeed = fireState === FIRE_STATES.SPREADING ? 11.5 : 8.5;
    const flicker =
      0.88 +
      Math.sin(t * flickerSpeed) * 0.08 +
      Math.cos(t * (flickerSpeed * 1.73)) * 0.06;

    const baseScale = (0.4 + norm * 0.85) * flicker;
    const widthScale = 0.55 + norm * 0.65;

    if (outerFlameRef.current) {
      outerFlameRef.current.scale.set(widthScale, baseScale, widthScale);
      outerFlameRef.current.rotation.z = Math.sin(t * 5.2) * 0.08;
      outerFlameRef.current.rotation.x = Math.cos(t * 4.7) * 0.06;
    }
    if (sideFlameARef.current) {
      sideFlameARef.current.scale.set(widthScale * 0.85, baseScale * 0.85, widthScale * 0.85);
      sideFlameARef.current.rotation.z = 0.22 + Math.sin(t * 6.4) * 0.1;
    }
    if (sideFlameBRef.current) {
      sideFlameBRef.current.scale.set(widthScale * 0.85, baseScale * 0.8, widthScale * 0.85);
      sideFlameBRef.current.rotation.z = -0.22 + Math.cos(t * 6.1) * 0.1;
    }
    if (innerFlameRef.current) {
      const coreScale = baseScale * (0.75 + norm * 0.35);
      innerFlameRef.current.scale.set(widthScale * 0.85, coreScale, widthScale * 0.85);
    }

    if (emberPoolRef.current) {
      const poolScale = 0.6 + norm * 0.8 + (hazard.coverage || 0) * 0.5;
      emberPoolRef.current.scale.set(poolScale, 1, poolScale);
    }

    if (heatHaloRef.current) {
      const cycle = (t * 0.9) % 1;
      heatHaloRef.current.position.y = 0.25 + cycle * (0.9 + norm * 0.7);
      const haloScale = 0.7 + cycle * (0.5 + norm * 0.4);
      heatHaloRef.current.scale.set(haloScale, haloScale, 1);
      materials.heat.opacity = (1 - cycle) * 0.32 * norm;
    }

    materials.outer.opacity = 0.45 + norm * 0.45;
    materials.inner.opacity = 0.5 + norm * 0.45;
    materials.ember.opacity = 0.25 + norm * 0.45;

    if (lightRef.current) {
      lightRef.current.intensity = (1.2 + norm * 2.6) * flicker;
    }

    // Trigger-zone player detection
    const playerPos = playerRef?.current?.position;
    if (playerPos) {
      const dx = playerPos.x - hazard.position.x;
      const dz = playerPos.z - hazard.position.z;
      const inside = dx * dx + dz * dz <= triggerRadius * triggerRadius;
      if (inside !== inZoneRef.current) {
        inZoneRef.current = inside;
        if (inside) {
          onEnterTriggerZone?.(hazard);
        } else {
          onLeaveTriggerZone?.(hazard);
        }
      }
    }

    if (triggerRingRef.current && showTriggerZone) {
      const pulse = 0.25 + Math.sin(t * 3.5) * 0.08;
      materials.triggerRing.opacity =
        inZoneRef.current || hoveredRef.current ? 0.65 : pulse;
      materials.triggerRing.color.set(
        inZoneRef.current ? "#ef4444" : hoveredRef.current ? "#fbbf24" : "#f97316"
      );
    }
  });

  const handlePointerOver = (event) => {
    if (!interactive || !hazardRef.current?.active) return;
    event.stopPropagation();
    hoveredRef.current = true;
    if (typeof document !== "undefined") {
      document.body.style.cursor = "pointer";
    }
  };

  const handlePointerOut = () => {
    hoveredRef.current = false;
    if (typeof document !== "undefined") {
      document.body.style.cursor = "auto";
    }
  };

  const handleClick = (event) => {
    const hazard = hazardRef.current;
    if (!interactive || !hazard?.active) return;
    event.stopPropagation();

    if (onInteract) {
      onInteract(hazard);
      return;
    }

    const strength = 0.35;
    fireSpreadController.dampenHazard(hazard.id, 3.0);
    const extinguished = hazard.extinguish(strength);
    if (!extinguished) {
      hazardsRegistry.particleSystem.emit(hazard.position, 6);
    }
    multiplayerClient.sendExtinguishFire(hazard.id, strength);
  };

  const groupPosition = externalHazard
    ? [externalHazard.position.x, externalHazard.position.y, externalHazard.position.z]
    : [px, py, pz];

  return (
    <group ref={rootRef} position={groupPosition} name={`fire-hazard-${resolvedId}`}>
      <group
        ref={flameGroupRef}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        {/* Glowing ember base */}
        <mesh
          ref={emberPoolRef}
          position={[0, 0.02, 0]}
          geometry={emberPoolGeometry}
          material={materials.ember}
        />

        {/* Primary and secondary flame cones */}
        <mesh
          ref={outerFlameRef}
          geometry={outerFlameGeometry}
          material={materials.outer}
        />
        <mesh
          ref={sideFlameARef}
          position={[0.18, 0, 0.1]}
          geometry={sideFlameGeometry}
          material={materials.outer}
        />
        <mesh
          ref={sideFlameBRef}
          position={[-0.18, 0, -0.08]}
          geometry={sideFlameGeometry}
          material={materials.outer}
        />

        {/* Bright inner core */}
        <mesh
          ref={innerFlameRef}
          geometry={innerFlameGeometry}
          material={materials.inner}
        />

        {/* Rising heat distortion shimmer ring */}
        <mesh
          ref={heatHaloRef}
          position={[0, 0.4, 0]}
          geometry={heatHaloGeometry}
          material={materials.heat}
        />
      </group>

      {/* Trigger zone floor ring */}
      {showTriggerZone && (
        <mesh
          ref={triggerRingRef}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.015, 0]}
          geometry={triggerRingGeometry}
          material={materials.triggerRing}
        />
      )}

      {/* Dynamic fire light illuminating surrounding classroom/hallway */}
      <pointLight
        ref={lightRef}
        position={[0, 0.9, 0]}
        color="#ff7a18"
        intensity={2.4}
        distance={8.5}
        decay={2}
      />
    </group>
  );
}
