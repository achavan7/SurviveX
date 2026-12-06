// Disaster manager for Coastal District — M7 Disaster-Ready City Architecture.
// Coordinates disaster events (earthquake, fire, flood, tsunami) with building
// damage, player safety, and evacuation routing.

import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { hazardsRegistry } from "../../game/hazards.js";
import { applyEarthquakeDamage, applyFireDamage, resetAllDamage } from "./damage.js";
import { CITY_BUILDINGS } from "./buildingCatalog.js";

function applyDamageInZone(zone, damageType = "fire") {
  let anyDamage = false;
  for (const building of CITY_BUILDINGS) {
    const dx = building.position.x - zone.position.x;
    const dz = building.position.z - zone.position.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    if (dist <= zone.radius) {
      if (damageType === "fire" && applyFireDamage(building.id, zone.intensity)) anyDamage = true;
      else if (damageType === "earthquake" && applyEarthquakeDamage(building.id, zone.intensity)) anyDamage = true;
    }
  }
  return anyDamage;
}

// Main disaster manager component
export default function DisasterManager({ disasterState, onDamageUpdate }) {
  const prevDisasterStateRef = useRef(disasterState);

  useEffect(() => {
    if (disasterState !== prevDisasterStateRef.current) {
      if (disasterState === "earthquake") {
        for (const building of CITY_BUILDINGS) {
          applyEarthquakeDamage(building.id, 0.5);
        }
      } else if (disasterState === "none") {
        resetAllDamage();
      }
      prevDisasterStateRef.current = disasterState;
    }
  }, [disasterState]);

  useFrame(() => {
    const activeHazards = hazardsRegistry.getAllActiveHazards();
    for (const hazard of activeHazards) {
      if (!hazard.active) continue;
      const zone = {
        position: hazard.position,
        radius: hazard.intensity > 0.5 ? 8 : 4,
        intensity: hazard.intensity,
      };
      if (applyDamageInZone(zone, hazard.type || "fire")) {
        onDamageUpdate?.();
      }
    }
  });

  return null;
}