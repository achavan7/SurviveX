// Coastal District 001 — building catalog.
// Milestone 3: Buildings and Architecture.
//
// This file joins the authoritative landmark anchors in cityLayout.js to the
// architectural data needed by the renderer and later damage/collision systems:
//
//   - stable landmark ID and district;
//   - footprint, rotation and floor count;
//   - style, roof family and facade features;
//   - structural part names for Milestone 7 damage state.
//
// Coordinates stay in cityLayout.js. This catalog only adds the building
// dimensions and architectural choices around those anchors.

import { LANDMARKS, getDistrictById } from "./cityLayout.js";

// The 13 enclosed/structural building families used by the city. This is the
// vocabulary later milestones should use for damage and interaction rules.
export const BUILDING_FAMILIES = Object.freeze({
  house: {
    label: "Residential house",
    structuralParts: ["foundation", "walls", "roof", "windows", "door"],
  },
  apartment: {
    label: "Apartment block",
    structuralParts: ["foundation", "walls", "roof", "windows", "balconies", "door"],
  },
  shop: {
    label: "Shopfront",
    structuralParts: ["foundation", "walls", "roof", "shopfront", "windows", "door"],
  },
  hospitality: {
    label: "Hospitality building",
    structuralParts: ["foundation", "walls", "roof", "awning", "windows", "door"],
  },
  office: {
    label: "Office building",
    structuralParts: ["foundation", "walls", "roof", "windows", "entrance"],
  },
  market: {
    label: "Market hall",
    structuralParts: ["foundation", "walls", "roof", "market-bays", "signage"],
  },
  hospital: {
    label: "Hospital",
    structuralParts: ["foundation", "walls", "roof", "wings", "entrance"],
  },
  emergency: {
    label: "Emergency station",
    structuralParts: ["foundation", "walls", "roof", "apparatus-bays", "signage"],
  },
  warehouse: {
    label: "Warehouse",
    structuralParts: ["foundation", "walls", "roof", "loading-doors"],
  },
  industrial: {
    label: "Industrial utility building",
    structuralParts: ["foundation", "walls", "roof", "equipment"],
  },
  lighthouse: {
    label: "Lighthouse",
    structuralParts: ["foundation", "tower", "gallery", "lantern"],
  },
  communications: {
    label: "Communications or lifting structure",
    structuralParts: ["foundation", "mast", "platform"],
  },
  shelter: {
    label: "Small shelter or public structure",
    structuralParts: ["foundation", "structure", "roof"],
  },
});

export const SITE_TYPES = Object.freeze({
  parking: {
    label: "Parking area",
    structuralParts: ["surface", "kerb", "markings"],
  },
  park: {
    label: "Public park",
    structuralParts: ["surface", "paths", "benches"],
  },
  containerYard: {
    label: "Container yard",
    structuralParts: ["surface", "containers", "kerb"],
  },
  outfall: {
    label: "Drainage outfall",
    structuralParts: ["headwall", "pipe", "apron"],
  },
});

// Render families implemented by Building.jsx and CityBuildings.jsx. The
// headless check uses this list to catch a catalog entry with no renderer.
export const BUILDING_RENDER_TYPES = Object.freeze([
  "building",
  "lighthouse",
  "lifeguard-tower",
  "bus-stop",
  "water-point",
  "viewpoint",
  "ambulance-bay",
  "parking",
  "park",
  "container-yard",
  "outfall",
  "crane",
  "communications-tower",
]);

// Structural vocabulary shared by the renderer and the future damage system.
export const SUPPORTED_STRUCTURAL_PARTS = Object.freeze([
  "foundation",
  "walls",
  "roof",
  "windows",
  "door",
  "balconies",
  "shopfront",
  "awning",
  "entrance",
  "market-bays",
  "signage",
  "wings",
  "apparatus-bays",
  "loading-doors",
  "equipment",
  "tower",
  "gallery",
  "lantern",
  "mast",
  "platform",
  "structure",
  "surface",
  "kerb",
  "markings",
  "paths",
  "benches",
  "containers",
  "headwall",
  "pipe",
  "apron",
]);

// Dimensions are in metres. `rotation` is radians around Y; footprint bounds
// account for it. `floorHeight` is metres per storey.
const SPECS = {
  // --- District 01: Beachfront -------------------------------------------
  "lifeguard-west": {
    family: "shelter",
    render: "lifeguard-tower",
    footprint: [4.4, 4.4],
    storeys: 1,
    floorHeight: 3.4,
    style: "resort",
    roof: "flat",
  },
  "lifeguard-east": {
    family: "shelter",
    render: "lifeguard-tower",
    footprint: [4.4, 4.4],
    storeys: 1,
    floorHeight: 3.4,
    style: "resort",
    roof: "flat",
  },
  "beach-restaurant": {
    family: "hospitality",
    render: "building",
    footprint: [12, 8],
    storeys: 2,
    floorHeight: 3.1,
    style: "resort",
    roof: "hip",
    balconies: 1,
    awning: true,
  },
  "beach-cafe": {
    family: "hospitality",
    render: "building",
    footprint: [9, 7],
    storeys: 1,
    floorHeight: 3.4,
    style: "resort",
    roof: "hip",
    awning: true,
  },
  "beach-parking": {
    siteType: "parking",
    render: "parking",
    footprint: [24, 14],
    style: "utility",
  },

  // --- District 02: Residential ------------------------------------------
  "community-water": {
    family: "shelter",
    render: "water-point",
    footprint: [3, 3],
    style: "utility",
    roof: "flat",
  },
  "neighbourhood-shop": {
    family: "shop",
    render: "building",
    footprint: [8, 7],
    storeys: 1,
    floorHeight: 3.5,
    style: "portuguese",
    roof: "hip",
    awning: true,
  },
  "apartment-block": {
    family: "apartment",
    render: "building",
    footprint: [16, 11],
    storeys: 4,
    floorHeight: 3.0,
    style: "modern",
    roof: "flat",
    balconies: 3,
    signage: true,
  },

  // --- District 03: Commercial -------------------------------------------
  "market-hall": {
    family: "market",
    render: "building",
    footprint: [20, 12],
    storeys: 1,
    floorHeight: 5.6,
    style: "market",
    roof: "gable",
    largeDoors: 3,
    signage: true,
  },
  grocery: {
    family: "shop",
    render: "building",
    footprint: [10, 8],
    storeys: 1,
    floorHeight: 3.6,
    style: "market",
    roof: "flat",
    awning: true,
    signage: true,
  },
  pharmacy: {
    family: "shop",
    render: "building",
    footprint: [8, 8],
    storeys: 1,
    floorHeight: 3.4,
    style: "modern",
    roof: "flat",
    awning: true,
    signage: true,
  },
  "bank-atm": {
    family: "office",
    render: "building",
    footprint: [11, 8],
    storeys: 2,
    floorHeight: 3.2,
    style: "modern",
    roof: "flat",
    signage: true,
  },
  "commercial-cafe": {
    family: "hospitality",
    render: "building",
    footprint: [9, 7],
    storeys: 1,
    floorHeight: 3.4,
    style: "portuguese",
    roof: "hip",
    awning: true,
  },
  "bus-stop": {
    family: "shelter",
    render: "bus-stop",
    footprint: [4, 2],
    style: "utility",
    roof: "flat",
  },
  "commercial-parking": {
    siteType: "parking",
    render: "parking",
    footprint: [24, 16],
    style: "utility",
  },
  "office-block": {
    family: "office",
    render: "building",
    footprint: [14, 11],
    storeys: 4,
    floorHeight: 3.3,
    style: "modern",
    roof: "flat",
    signage: true,
  },

  // --- District 04: Fishing Harbour --------------------------------------
  "harbour-office": {
    family: "office",
    render: "building",
    footprint: [10, 8],
    storeys: 2,
    floorHeight: 3.2,
    style: "maritime",
    roof: "flat",
    signage: true,
  },
  "warehouse-a": {
    family: "warehouse",
    render: "building",
    footprint: [24, 14],
    storeys: 1,
    floorHeight: 7.2,
    style: "industrial",
    roof: "sawtooth",
    largeDoors: 3,
  },
  "warehouse-b": {
    family: "warehouse",
    render: "building",
    footprint: [22, 13],
    storeys: 1,
    floorHeight: 7.0,
    style: "industrial",
    roof: "sawtooth",
    largeDoors: 2,
  },
  lighthouse: {
    family: "lighthouse",
    render: "lighthouse",
    footprint: [7, 7],
    storeys: 1,
    floorHeight: 22,
    style: "maritime",
    roof: "none",
  },
  "container-yard": {
    siteType: "containerYard",
    render: "container-yard",
    footprint: [20, 14],
    style: "industrial",
  },
  "harbour-crane": {
    family: "communications",
    render: "crane",
    footprint: [6, 6],
    storeys: 1,
    floorHeight: 26,
    style: "utility",
    roof: "none",
  },

  // --- District 05: Emergency Services -----------------------------------
  hospital: {
    family: "hospital",
    render: "building",
    footprint: [26, 18],
    storeys: 3,
    floorHeight: 3.6,
    style: "civic",
    roof: "flat",
    canopy: true,
    signage: true,
  },
  "ambulance-bay": {
    family: "shelter",
    render: "ambulance-bay",
    footprint: [10, 6],
    style: "emergency",
    roof: "flat",
  },
  "fire-station": {
    family: "emergency",
    render: "building",
    footprint: [20, 14],
    storeys: 2,
    floorHeight: 3.6,
    style: "emergency",
    roof: "flat",
    largeDoors: 3,
    signage: true,
  },
  "police-station": {
    family: "emergency",
    render: "building",
    footprint: [14, 11],
    storeys: 2,
    floorHeight: 3.4,
    style: "civic",
    roof: "flat",
    signage: true,
  },
  "response-centre": {
    family: "emergency",
    render: "building",
    footprint: [18, 12],
    storeys: 2,
    floorHeight: 3.4,
    style: "modern",
    roof: "flat",
    signage: true,
  },
  "emergency-parking": {
    siteType: "parking",
    render: "parking",
    footprint: [22, 14],
    style: "utility",
  },

  // --- District 06: Hills & Evacuation -----------------------------------
  "communication-tower": {
    family: "communications",
    render: "communications-tower",
    footprint: [5, 5],
    storeys: 1,
    floorHeight: 36,
    style: "utility",
    roof: "none",
  },
  "viewpoint-west": {
    family: "shelter",
    render: "viewpoint",
    footprint: [8, 5],
    style: "utility",
    roof: "flat",
  },
  "viewpoint-east": {
    family: "shelter",
    render: "viewpoint",
    footprint: [6, 4],
    style: "utility",
    roof: "flat",
  },
  "hillside-house-a": {
    family: "house",
    render: "building",
    footprint: [9, 7],
    storeys: 2,
    floorHeight: 3.0,
    style: "residential",
    roof: "hip",
    balconies: 1,
  },
  "hillside-house-b": {
    family: "house",
    render: "building",
    footprint: [8, 7],
    storeys: 2,
    floorHeight: 3.0,
    style: "portuguese",
    roof: "hip",
    balconies: 1,
  },
  "evacuation-shelter": {
    family: "shelter",
    render: "building",
    footprint: [20, 14],
    storeys: 2,
    floorHeight: 3.5,
    style: "civic",
    roof: "flat",
    canopy: true,
    signage: true,
    structuralParts: ["foundation", "walls", "roof", "entrance", "signage"],
  },

  // --- District 07: River & Infrastructure -------------------------------
  "pumping-station": {
    family: "industrial",
    render: "building",
    footprint: [10, 8],
    storeys: 1,
    floorHeight: 5.0,
    style: "utility",
    roof: "flat",
    largeDoors: 1,
  },
  "drainage-outfall": {
    siteType: "outfall",
    render: "outfall",
    footprint: [8, 5],
    style: "utility",
  },
  "electrical-substation": {
    family: "industrial",
    render: "building",
    footprint: [10, 8],
    storeys: 1,
    floorHeight: 4.0,
    style: "utility",
    roof: "flat",
  },
  "river-park-west": {
    siteType: "park",
    render: "park",
    footprint: [10, 8],
    style: "resort",
  },
  "river-park-east": {
    siteType: "park",
    render: "park",
    footprint: [10, 8],
    style: "resort",
  },
};

export const BUILDING_SPECS = Object.freeze(SPECS);

export const PLANNED_LANDMARKS = Object.freeze(
  LANDMARKS.filter((landmark) => landmark.status === "planned")
);

// The evacuation shelter is an existing coordinate anchor whose model was
// explicitly left for Milestone 3. It is included alongside the planned
// landmarks, but keeps its existing status.
export const CATALOG_LANDMARKS = Object.freeze(
  LANDMARKS.filter(
    (landmark) => landmark.status === "planned" || landmark.id === "evacuation-shelter"
  )
);

export function getFootprintBounds({ position, footprint, rotation = 0 }) {
  const [width, depth] = footprint;
  const c = Math.abs(Math.cos(rotation));
  const s = Math.abs(Math.sin(rotation));
  const halfX = (width * c + depth * s) / 2;
  const halfZ = (width * s + depth * c) / 2;
  return {
    minX: position.x - halfX,
    maxX: position.x + halfX,
    minZ: position.z - halfZ,
    maxZ: position.z + halfZ,
  };
}

export function getFootprintCorners({ position, footprint, rotation = 0 }) {
  const [width, depth] = footprint;
  const c = Math.cos(rotation);
  const s = Math.sin(rotation);
  const local = [
    [-width / 2, -depth / 2],
    [width / 2, -depth / 2],
    [width / 2, depth / 2],
    [-width / 2, depth / 2],
  ];
  return local.map(([x, z]) => ({
    x: position.x + x * c - z * s,
    z: position.z + x * s + z * c,
  }));
}

export const CITY_BUILDINGS = Object.freeze(
  CATALOG_LANDMARKS.map((landmark, index) => {
    const spec = BUILDING_SPECS[landmark.id];
    if (!spec) {
      throw new Error(`Missing building spec for landmark: ${landmark.id}`);
    }

    const family = spec.family ? BUILDING_FAMILIES[spec.family] : null;
    const siteType = spec.siteType ? SITE_TYPES[spec.siteType] : null;
    if (spec.family && !family) {
      throw new Error(`Unknown building family "${spec.family}" for ${landmark.id}`);
    }
    if (spec.siteType && !siteType) {
      throw new Error(`Unknown site type "${spec.siteType}" for ${landmark.id}`);
    }

    const storeys = spec.storeys ?? 0;
    const floorHeight = spec.floorHeight ?? 0;
    const rotation = spec.rotation ?? 0;
    const structuralParts = Object.freeze(
      spec.structuralParts ?? siteType?.structuralParts ?? family?.structuralParts ?? []
    );
    const district = getDistrictById(landmark.districtId);

    return Object.freeze({
      ...landmark,
      ...spec,
      rotation,
      storeys,
      floorHeight,
      height: storeys * floorHeight,
      familyLabel: family?.label ?? siteType?.label ?? "Structure",
      structuralParts,
      footprintBounds: getFootprintBounds({
        position: landmark.position,
        footprint: spec.footprint,
        rotation,
      }),
      exposure: district?.exposure ?? [],
      catalogIndex: index,
      isBuilding: spec.render === "building" || spec.render === "lighthouse",
      isSite: Boolean(siteType),
    });
  })
);

export function getBuildingById(id) {
  return CITY_BUILDINGS.find((building) => building.id === id) ?? null;
}

export function getBuildingsByDistrict(districtId) {
  return CITY_BUILDINGS.filter((building) => building.districtId === districtId);
}

export function getBuildingCounts() {
  return {
    structures: CITY_BUILDINGS.length,
    planned: CITY_BUILDINGS.filter((building) => building.status === "planned").length,
    existing: CITY_BUILDINGS.filter((building) => building.status === "existing").length,
    enclosed: CITY_BUILDINGS.filter((building) => building.isBuilding).length,
    sites: CITY_BUILDINGS.filter((building) => building.isSite).length,
  };
}
