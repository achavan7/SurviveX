import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import "./ActionPrompt.css";

const VARIANT_STYLES = {
  pickup: {
    borderColor: "#16a34a",
    background: "rgba(248, 251, 242, 0.95)",
    color: "#14532d",
    keyBg: "#15803d",
  },
  extinguish: {
    borderColor: "#ea580c",
    background: "rgba(255, 247, 237, 0.96)",
    color: "#7c2d12",
    keyBg: "#c2410c",
  },
  cover: {
    borderColor: "#2563eb",
    background: "rgba(239, 246, 255, 0.96)",
    color: "#1e3a8a",
    keyBg: "#1d4ed8",
  },
  warning: {
    borderColor: "#dc2626",
    background: "rgba(254, 242, 242, 0.96)",
    color: "#7f1d1d",
    keyBg: "#b91c1c",
  },
  help: {
    borderColor: "#7c3aed",
    background: "rgba(245, 243, 255, 0.96)",
    color: "#4c1d95",
    keyBg: "#6d28d9",
  },
};

// Contextual 3D action prompt floating above interactive world objects.
export default function ActionPrompt({
  visible = false,
  text = "",
  position = [0, 2, 0],
  color,
  keyLabel = "",
  variant = "pickup",
}) {
  const groupRef = useRef(null);

  // `position` may be a THREE.Vector3 (from hazards) or a plain [x, y, z] tuple.
  const baseY = Array.isArray(position) ? position[1] : (position?.y ?? 0);

  useFrame(({ clock }) => {
    if (groupRef.current) {
      groupRef.current.position.y =
        baseY + Math.sin(clock.getElapsedTime() * 1.5) * 0.05;
    }
  });

  if (!visible || !text) return null;

  const theme = VARIANT_STYLES[variant] || VARIANT_STYLES.pickup;
  const borderColor =
    variant && VARIANT_STYLES[variant]
      ? theme.borderColor
      : color || theme.borderColor;

  return (
    <group ref={groupRef} position={position} name={text || undefined}>
      <Html
        center
        position={[0, 1.45, 0]}
        zIndexRange={[2, 0]}
        pointerEvents="none"
        style={{ pointerEvents: "none" }}
      >
        <div
          className={`action-prompt-pill is-${variant}`}
          role="status"
          style={{
            borderColor,
            background: theme.background,
            color: theme.color,
          }}
        >
          {keyLabel && (
            <kbd
              className="action-prompt-key"
              style={{ background: theme.keyBg }}
            >
              {keyLabel}
            </kbd>
          )}
          <span className="action-prompt-text">{text}</span>
        </div>
      </Html>
    </group>
  );
}
