import {
  CLASSROOM_COLORS,
  CLASSROOM_DIMENSIONS,
  EMERGENCY_PROPS,
  ROOM,
  TEACHER_DESK,
} from "./classroomLayout.js";
import { useState } from "react";
import * as THREE from "three";
import { hazardsRegistry } from "../game/hazards.js";
import { SmokeCloud } from "../components/ParticleSystem.jsx";

const TOTAL_DEPTH = ROOM.depth + ROOM.hallwayDepth;
const COMBINED_CENTER_Z = ROOM.hallwayDepth / 2;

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

export default function Classroom({ activeProp = null } = {}) {
  const halfWidth = ROOM.width / 2;
  const halfDepth = ROOM.depth / 2;
  // The registry is the source of truth. Initializing lazily avoids a state
  // update in an effect and keeps StrictMode's double render from adding a
  // second fire with the same id.
  const [fireHazard] = useState(() => {
    const extinguisher = EMERGENCY_PROPS.find(
      (prop) => prop.type === "fire-extinguisher"
    );
    if (!extinguisher) return null;

    return (
      hazardsRegistry.getHazard("fire-hallway") ??
      hazardsRegistry.addHazard(
        "fire-hallway",
        new THREE.Vector3(...extinguisher.position),
        { maxSpreadZones: 2, baseIntensity: 0.8 }
      )
    );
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
      <mesh
        position={TEACHER_DESK.position}
        castShadow
        receiveShadow
      >
        <boxGeometry args={TEACHER_DESK.size} />
        <meshStandardMaterial color={CLASSROOM_COLORS.teacherDesk} />
      </mesh>

      {/* Windows on the left wall */}
      {CLASSROOM_DIMENSIONS.windowPositions.map((pos, idx) => (
        <Window key={idx} position={pos} />
      ))}

      {/* Emergency Props (e.g. Fire Extinguishers) */}
      {EMERGENCY_PROPS.map((prop) => {
        const isActive = prop.id === activeProp?.id;
        return (
          <group key={prop.id} position={prop.position}>
            <mesh castShadow emissive={isActive ? CLASSROOM_COLORS.extinguisherEmissiveActive : "#000000"} emissiveIntensity={isActive ? 0.3 : 0}>
              <cylinderGeometry args={[isActive ? 0.22 : 0.2, isActive ? 0.22 : 0.2, isActive ? 0.95 : 0.9, 16]} />
              <meshStandardMaterial color={isActive ? CLASSROOM_COLORS.extinguisherBodyActive : CLASSROOM_COLORS.extinguisherBody} roughness={isActive ? 0.2 : 0.3} />
            </mesh>
            <mesh position={[0, isActive ? 0.55 : 0.5, 0]}>
              <cylinderGeometry args={[isActive ? 0.1 : 0.1, isActive ? 0.22 : 0.2, isActive ? 0.25 : 0.2, 16]} />
              <meshStandardMaterial color={CLASSROOM_COLORS.extinguisherNozzle} />
            </mesh>
            {isActive && (
              <mesh position={[0.6, 0, 0]}>
                <planeGeometry args={[1.2, 0.25]} />
                <meshBasicMaterial color={CLASSROOM_COLORS.extinguisherTag} transparent opacity={0.8} />
              </mesh>
            )}
          </group>
        );
      })}

      {/* Fire hazard in hallway - emits smoke when active */}
      {fireHazard && (
        <SmokeCloud hazard={fireHazard} />
      )}
    </>
  );
}
