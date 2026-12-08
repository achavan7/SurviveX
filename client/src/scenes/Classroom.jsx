import {
  CLASSROOM_COLORS,
  CLASSROOM_DIMENSIONS,
  EMERGENCY_PROPS,
  ROOM,
  TEACHER_DESK,
} from "./classroomLayout.js";
import { useCallback, useEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { hazardsRegistry } from "../game/hazards.js";
import { fireSpreadController } from "../game/fireSpread.js";
import { multiplayerClient } from "../services/multiplayer.js";
import ParticleSystem, { SmokeCloud } from "../components/ParticleSystem.jsx";
import FireHazard from "../components/FireHazard.jsx";
import {
  FireExtinguisherLOD,
  TeacherDeskLOD,
} from "../components/ClassroomLOD.jsx";

const TOTAL_DEPTH = ROOM.depth + ROOM.hallwayDepth;
const COMBINED_CENTER_Z = ROOM.hallwayDepth / 2;

const HALLWAY_FIRE_POSITION = [6.5, 0, 15];
const HALLWAY_FIRE_TRIGGER_ZONE = {
  id: "hallway-fire-zone",
  minX: 1.5,
  maxX: 8.8,
  minZ: 10.5,
  maxZ: 19.5,
};
const TRIGGER_ZONE_WIDTH = HALLWAY_FIRE_TRIGGER_ZONE.maxX - HALLWAY_FIRE_TRIGGER_ZONE.minX;
const TRIGGER_ZONE_DEPTH = HALLWAY_FIRE_TRIGGER_ZONE.maxZ - HALLWAY_FIRE_TRIGGER_ZONE.minZ;
const TRIGGER_ZONE_CENTER = [
  (HALLWAY_FIRE_TRIGGER_ZONE.minX + HALLWAY_FIRE_TRIGGER_ZONE.maxX) / 2,
  0.012,
  (HALLWAY_FIRE_TRIGGER_ZONE.minZ + HALLWAY_FIRE_TRIGGER_ZONE.maxZ) / 2,
];

const triggerZoneBoxGeometry = new THREE.PlaneGeometry(TRIGGER_ZONE_WIDTH, TRIGGER_ZONE_DEPTH);
const triggerZoneEdgeTempBox = new THREE.BoxGeometry(TRIGGER_ZONE_WIDTH, 0.02, TRIGGER_ZONE_DEPTH);
const triggerZoneEdgeGeometry = new THREE.EdgesGeometry(triggerZoneEdgeTempBox);
triggerZoneEdgeTempBox.dispose();

function isInsideFireTriggerZone(pos) {
  if (!pos) return false;
  return (
    pos.x >= HALLWAY_FIRE_TRIGGER_ZONE.minX &&
    pos.x <= HALLWAY_FIRE_TRIGGER_ZONE.maxX &&
    pos.z >= HALLWAY_FIRE_TRIGGER_ZONE.minZ &&
    pos.z <= HALLWAY_FIRE_TRIGGER_ZONE.maxZ
  );
}

// Shared geometries & materials so repeated walls and windows reuse GPU resources.
const sideWallGeometry = new THREE.BoxGeometry(
  CLASSROOM_DIMENSIONS.wallThickness,
  ROOM.height,
  TOTAL_DEPTH
);
const sideWallMaterial = new THREE.MeshStandardMaterial({
  color: CLASSROOM_COLORS.sideWall,
});

const windowGlassGeometry = new THREE.BoxGeometry(...CLASSROOM_DIMENSIONS.windowGlassSize);
const windowVFrameGeometry = new THREE.BoxGeometry(
  ...CLASSROOM_DIMENSIONS.windowVerticalFrameSize
);
const windowHFrameGeometry = new THREE.BoxGeometry(
  ...CLASSROOM_DIMENSIONS.windowHorizontalFrameSize
);
const windowGlassMaterial = new THREE.MeshStandardMaterial({
  color: CLASSROOM_COLORS.windowGlass,
  emissive: CLASSROOM_COLORS.windowGlassEmissive,
  emissiveIntensity: 0.25,
});
const windowFrameMaterial = new THREE.MeshStandardMaterial({
  color: CLASSROOM_COLORS.windowFrame,
});

function Window({ position }) {
  return (
    <group position={position}>
      <mesh geometry={windowGlassGeometry} material={windowGlassMaterial} />
      <mesh
        position={[0.08, 0, 0]}
        geometry={windowVFrameGeometry}
        material={windowFrameMaterial}
      />
      <mesh
        position={[0.08, 0, 0]}
        geometry={windowHFrameGeometry}
        material={windowFrameMaterial}
      />
    </group>
  );
}

export default function Classroom({
  activeProp = null,
  playerRef = null,
  phase = "playing",
  paused = false,
  onFireTriggerZoneEnter = null,
  onFireExtinguished = null,
} = {}) {
  const halfWidth = ROOM.width / 2;
  const halfDepth = ROOM.depth / 2;
  const outbreakTriggeredRef = useRef(false);
  const playerInFireZoneRef = useRef(false);
  const triggerZoneGroupRef = useRef(null);
  const triggerZoneFillRef = useRef(null);
  const triggerZoneBorderRef = useRef(null);

  // The registry is the source of truth. Initializing lazily avoids a state
  // update in an effect and keeps StrictMode's double render from adding a
  // second fire with the same id.
  const [fireHazard] = useState(() => {
    const existing = hazardsRegistry.getHazard("fire-hallway");
    if (existing) {
      fireSpreadController.registerHazard(existing);
      return existing;
    }

    const created = hazardsRegistry.addHazard(
      "fire-hallway",
      new THREE.Vector3(...HALLWAY_FIRE_POSITION),
      {
        maxSpreadZones: 2,
        baseIntensity: 0.45,
      }
    );
    created.intensity = 0.45;
    created.updateSmokeState();
    fireSpreadController.registerHazard(created);
    return created;
  });

  const [hazards, setHazards] = useState(() =>
    Array.from(hazardsRegistry.hazards.values())
  );

  const syncHazards = useCallback(() => {
    setHazards(Array.from(hazardsRegistry.hazards.values()));
  }, []);

  // Re-arm hallway hazard on re-entry and clear spread children on unmount.
  useEffect(() => {
    const existing = hazardsRegistry.getHazard("fire-hallway");
    if (existing) {
      fireSpreadController.registerHazard(existing);
    }
    return () => {
      fireSpreadController.reset({ clearSpreadChildren: true });
    };
  }, []);

  // Connect to server-side fireEventController broadcasts via multiplayerClient.
  useEffect(() => {
    const unsubscribe = multiplayerClient.onDisasterEvent((event) => {
      if (!event) return;
      if (
        event.type === "FIRE_START" ||
        event.type === "FIRE_SPREAD" ||
        event.type === "FIRE_OUT" ||
        event.type === "FIRE_CLEARED" ||
        event.type === "fireExtinguished"
      ) {
        fireSpreadController.handleServerEvent(event);
        syncHazards();
      } else if (event.messageType === "disasterEnd" && event.type === "fire") {
        fireSpreadController.reset({ clearSpreadChildren: true });
        syncHazards();
      }
    });
    return unsubscribe;
  }, [syncHazards]);

  // Monitor hallway fire trigger zone & drive fire spread propagation.
  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const activeHazards = hazardsRegistry.getAllActiveHazards();
    const hasActiveFire = activeHazards.length > 0;

    // Trigger zone check against player position
    const playerPos = playerRef?.current?.position;
    if (!paused && playerPos && phase === "playing" && hasActiveFire) {
      const inside = isInsideFireTriggerZone(playerPos);
      if (inside && !playerInFireZoneRef.current) {
        playerInFireZoneRef.current = true;
        if (!outbreakTriggeredRef.current) {
          outbreakTriggeredRef.current = true;
          if (fireHazard && fireHazard.active) {
            fireHazard.intensity = Math.max(fireHazard.intensity, 0.8);
            fireHazard.updateSmokeState();
          }
          multiplayerClient.triggerDisaster("fire");
          onFireTriggerZoneEnter?.(fireHazard);
        }
      } else if (!inside && playerInFireZoneRef.current) {
        playerInFireZoneRef.current = false;
      }
    }

    // Advance fire propagation once triggered (or when fire reaches spreading intensity).
    if (
      !paused &&
      hasActiveFire &&
      (outbreakTriggeredRef.current || (fireHazard?.active && fireHazard.intensity >= 0.7))
    ) {
      fireSpreadController.update(dt, {
        onSpawn: () => {
          syncHazards();
        },
      });
    }

    // Animate trigger zone floor warning opacity without React re-renders.
    const t = clock.getElapsedTime();
    if (triggerZoneGroupRef.current) {
      triggerZoneGroupRef.current.visible = hasActiveFire;
    }
    if (triggerZoneFillRef.current && hasActiveFire) {
      triggerZoneFillRef.current.opacity = playerInFireZoneRef.current
        ? 0.22 + Math.sin(t * 5) * 0.06
        : 0.1 + Math.sin(t * 2) * 0.03;
    }
    if (triggerZoneBorderRef.current && hasActiveFire) {
      triggerZoneBorderRef.current.opacity = playerInFireZoneRef.current ? 0.85 : 0.45;
    }
  });

  return (
    <>
      {/* Lighting: soft fill plus one shadow-casting "sun" through the windows. */}
      <ambientLight intensity={0.6} />
      <hemisphereLight args={["#DCEEFF", "#B7AE9C", 0.45]} />
      <directionalLight
        position={[-6, 12, 6]}
        intensity={1.7}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-camera-near={0.5}
        shadow-camera-far={40}
      />

      {/* Combined classroom + hallway floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.01, COMBINED_CENTER_Z]}
        receiveShadow
      >
        <planeGeometry args={[ROOM.width, TOTAL_DEPTH]} />
        <meshStandardMaterial color={CLASSROOM_COLORS.floor} roughness={0.9} />
      </mesh>

      {/* Back wall */}
      <mesh position={[0, ROOM.height / 2, -halfDepth]} receiveShadow>
        <boxGeometry args={[ROOM.width, ROOM.height, CLASSROOM_DIMENSIONS.wallThickness]} />
        <meshStandardMaterial color={CLASSROOM_COLORS.backWall} />
      </mesh>

      {/* Combined classroom + hallway side walls */}
      <mesh
        position={[-halfWidth, ROOM.height / 2, COMBINED_CENTER_Z]}
        geometry={sideWallGeometry}
        material={sideWallMaterial}
        receiveShadow
      />
      <mesh
        position={[halfWidth, ROOM.height / 2, COMBINED_CENTER_Z]}
        geometry={sideWallGeometry}
        material={sideWallMaterial}
        receiveShadow
      />

      {/* Whiteboard */}
      <mesh position={CLASSROOM_DIMENSIONS.whiteboardPosition}>
        <boxGeometry args={CLASSROOM_DIMENSIONS.whiteboardSize} />
        <meshStandardMaterial color={CLASSROOM_COLORS.whiteboard} roughness={0.25} />
      </mesh>

      {/* Teacher's desk */}
      <TeacherDeskLOD position={TEACHER_DESK.position} size={TEACHER_DESK.size} />

      {/* Windows on the left wall */}
      {CLASSROOM_DIMENSIONS.windowPositions.map((pos, idx) => (
        <Window key={idx} position={pos} />
      ))}

      {/* Emergency Props (e.g. Fire Extinguishers) */}
      {EMERGENCY_PROPS.map((prop) => {
        const isActive = prop.id === activeProp?.id;
        return <FireExtinguisherLOD key={prop.id} prop={prop} isActive={isActive} />;
      })}

      {/* Hallway fire trigger zone floor indicator */}
      <group ref={triggerZoneGroupRef} name="hallway-fire-trigger-zone">
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={TRIGGER_ZONE_CENTER}
          geometry={triggerZoneBoxGeometry}
        >
          <meshBasicMaterial
            ref={triggerZoneFillRef}
            color="#f97316"
            transparent
            opacity={0.12}
            depthWrite={false}
          />
        </mesh>
        <lineSegments
          position={TRIGGER_ZONE_CENTER}
          geometry={triggerZoneEdgeGeometry}
        >
          <lineBasicMaterial
            ref={triggerZoneBorderRef}
            color="#ef4444"
            transparent
            opacity={0.45}
          />
        </lineSegments>
      </group>

      {/* Interactive 3D fire hazards + intensity-driven smoke & embers */}
      {hazards.map((hazard) => (
        <group key={hazard.id}>
          <FireHazard
            hazard={hazard}
            playerRef={playerRef}
            triggerRadius={2.5}
            onExtinguish={(extinguishedHazard) => {
              syncHazards();
              onFireExtinguished?.(extinguishedHazard?.id);
            }}
          />
          <SmokeCloud hazard={hazard} />
        </group>
      ))}
      <ParticleSystem />
    </>
  );
}
