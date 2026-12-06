// Interactive items in the coastal world (first-aid, fire extinguishers, supplies, etc.)
// These are placed inside building interiors and can be picked up with KeyF.

export const COASTAL_INTERACTABLES = [
  // Hospital first-aid supplies
  { id: "hospital-firstaid-1", position: [-292, 0, -74], type: "first-aid", label: "First Aid Kit", range: 1.8 },
  { id: "hospital-firstaid-2", position: [-292, 0, -74], type: "first-aid", label: "First Aid Kit", range: 1.8 },
  { id: "hospital-firstaid-3", position: [-292, 0, -74], type: "first-aid", label: "First Aid Kit", range: 1.8 },
  // Fire station equipment
  { id: "fire-extinguisher-1", position: [-324, 0, -10], type: "fire-extinguisher", label: "Fire Extinguisher", range: 1.8 },
  { id: "fire-extinguisher-2", position: [-324, 0, -10], type: "fire-extinguisher", label: "Fire Extinguisher", range: 1.8 },
  { id: "fire-extinguisher-3", position: [-324, 0, -10], type: "fire-extinguisher", label: "Fire Extinguisher", range: 1.8 },
  // Police station emergency info
  { id: "police-info-1", position: [-215, 0, -90], type: "emergency-info", label: "Emergency Information", range: 1.8 },
  // Response centre supplies
  { id: "response-supplies-1", position: [-275, 0, 40], type: "supplies", label: "Emergency Supplies", range: 1.8 },
  { id: "response-supplies-2", position: [-275, 0, 40], type: "supplies", label: "Emergency Supplies", range: 1.8 },
  // Market food/water
  { id: "market-food-1", position: [-40, 0, 20], type: "food", label: "Food Supplies", range: 1.8 },
  { id: "market-water-1", position: [-40, 0, 20], type: "water", label: "Water Supplies", range: 1.8 },
  // Harbour office supplies
  { id: "harbour-supplies-1", position: [273, 0, -196], type: "supplies", label: "Harbour Supplies", range: 1.8 },
  // Shelter supplies
  { id: "shelter-firstaid-1", position: [-290, 0, 300], type: "first-aid", label: "First Aid Kit", range: 1.8 },
  { id: "shelter-supplies-1", position: [-290, 0, 300], type: "supplies", label: "Emergency Supplies", range: 1.8 },
  { id: "shelter-water-1", position: [-290, 0, 300], type: "water", label: "Water Supplies", range: 1.8 },
];