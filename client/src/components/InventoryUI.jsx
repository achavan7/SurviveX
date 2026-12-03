const PLACEHOLDER_SLOTS = [
  { key: "2", label: "First Aid", note: "DEMO" },
  { key: "3", label: "Flashlight", note: "DEMO" },
];

export default function InventoryUI({ activeProp = null, scene }) {
  if (scene !== "classroom") return null;

  const hasExtinguisher = activeProp?.type === "fire-extinguisher";

  return (
    <div
      className="inventory-hud"
      role="region"
      aria-label="Carried items inventory"
    >
      <div
        className={`inventory-slot${hasExtinguisher ? " is-active" : ""}`}
        aria-label={
          hasExtinguisher
            ? `Slot 1: ${activeProp.label || "Fire Extinguisher"} (held)`
            : "Slot 1: Empty"
        }
      >
        <span className="inventory-slot-key">1</span>
        <span className="inventory-slot-name">
          {hasExtinguisher ? activeProp.label || "Extinguisher" : "Empty"}
        </span>
        <span className="inventory-slot-meta">
          {hasExtinguisher ? "HELD" : "[F] Prop"}
        </span>
      </div>

      {PLACEHOLDER_SLOTS.map((slot) => (
        <div
          key={slot.key}
          className="inventory-slot is-placeholder"
          title="Placeholder slot until Aditya adds multi-item inventory[]"
          aria-label={`Slot ${slot.key}: ${slot.label} (placeholder)`}
        >
          <span className="inventory-slot-key">{slot.key}</span>
          <span className="inventory-slot-name">{slot.label}</span>
          <span className="inventory-slot-meta">{slot.note}</span>
        </div>
      ))}
    </div>
  );
}
