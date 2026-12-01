import { Detailed } from "@react-three/drei";
import * as THREE from "three";
import { CLASSROOM_COLORS } from "../scenes/classroomLayout.js";

// Shared materials & far-LOD box geometry for classroom LOD objects.
const teacherDeskMaterial = new THREE.MeshStandardMaterial({
  color: CLASSROOM_COLORS.teacherDesk,
});
const farExtinguisherGeometry = new THREE.BoxGeometry(0.4, 1.0, 0.4);
const farExtinguisherMaterial = new THREE.MeshStandardMaterial({
  color: CLASSROOM_COLORS.extinguisherBody,
  roughness: 0.3,
});

/**
 * Teacher's desk with two detail levels:
 * - < 20m: multi-part desk (desktop, pedestals, front panel)
 * - >= 20m: single 12-triangle box matching the original silhouette
 */
export function TeacherDeskLOD({ position, size }) {
  const [width, height, depth] = size;

  return (
    <Detailed distances={[0, 20]} hysteresis={1} position={position}>
      {/* Level 0: close-up multi-part desk */}
      <group>
        <mesh position={[0, height / 2 - 0.08, 0]} material={teacherDeskMaterial} castShadow receiveShadow>
          <boxGeometry args={[width, 0.16, depth]} />
        </mesh>
        <mesh position={[-width / 2 + 0.25, -0.08, 0]} material={teacherDeskMaterial} castShadow receiveShadow>
          <boxGeometry args={[0.45, height - 0.16, depth - 0.12]} />
        </mesh>
        <mesh position={[width / 2 - 0.25, -0.08, 0]} material={teacherDeskMaterial} castShadow receiveShadow>
          <boxGeometry args={[0.45, height - 0.16, depth - 0.12]} />
        </mesh>
        <mesh position={[0, 0.05, depth / 2 - 0.14]} material={teacherDeskMaterial} castShadow receiveShadow>
          <boxGeometry args={[width - 0.9, height * 0.65, 0.08]} />
        </mesh>
      </group>

      {/* Level 1: far-distance single box */}
      <mesh material={teacherDeskMaterial} castShadow receiveShadow>
        <boxGeometry args={size} />
      </mesh>
    </Detailed>
  );
}

/**
 * Fire extinguisher prop with two detail levels:
 * - < 18m: 16-segment cylinder body, nozzle, and active pickup indicator
 * - >= 18m: single 12-triangle low-poly box
 */
export function FireExtinguisherLOD({ prop, isActive }) {
  return (
    <Detailed distances={[0, 18]} hysteresis={1} position={prop.position}>
      {/* Level 0: close-up detailed cylinder assembly */}
      <group>
        <mesh castShadow>
          <cylinderGeometry
            args={[
              isActive ? 0.22 : 0.2,
              isActive ? 0.22 : 0.2,
              isActive ? 0.95 : 0.9,
              16,
            ]}
          />
          <meshStandardMaterial
            color={
              isActive
                ? CLASSROOM_COLORS.extinguisherBodyActive
                : CLASSROOM_COLORS.extinguisherBody
            }
            emissive={
              isActive ? CLASSROOM_COLORS.extinguisherEmissiveActive : "#000000"
            }
            emissiveIntensity={isActive ? 0.3 : 0}
            roughness={isActive ? 0.2 : 0.3}
          />
        </mesh>
        <mesh position={[0, isActive ? 0.55 : 0.5, 0]}>
          <cylinderGeometry
            args={[0.1, isActive ? 0.22 : 0.2, isActive ? 0.25 : 0.2, 16]}
          />
          <meshStandardMaterial color={CLASSROOM_COLORS.extinguisherNozzle} />
        </mesh>
        {isActive && (
          <mesh position={[0.6, 0, 0]}>
            <planeGeometry args={[1.2, 0.25]} />
            <meshBasicMaterial
              color={CLASSROOM_COLORS.extinguisherTag}
              transparent
              opacity={0.8}
            />
          </mesh>
        )}
      </group>

      {/* Level 1: far-distance low-poly proxy */}
      <mesh
        castShadow
        geometry={farExtinguisherGeometry}
        material={farExtinguisherMaterial}
      />
    </Detailed>
  );
}
