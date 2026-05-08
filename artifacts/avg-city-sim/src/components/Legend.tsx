export function Legend() {
  return (
    <div className="legend">
      <div className="legend-items">
        <LegendItem
          icon={<Arrow color="#dc2626" />}
          label="Perception requirement"
        />
        <LegendItem
          icon={<Arrow color="#16a34a" />}
          label="Perception contribution"
        />
        <LegendItem
          icon={<BlueCircle />}
          label="Pre-perception area"
        />
        <LegendItem
          icon={<PedestrianIcon />}
          label="Pedestrian"
        />
      </div>
      <div className="legend-items">
        <LegendItem
          icon={<CarIcon type="autonomous" />}
          label="Autonomous vehicle"
        />
        <LegendItem
          icon={<CarIcon type="manned" />}
          label="Manned vehicle"
        />
        <LegendItem
          icon={<span className="text-gray-600 text-xs font-bold">ı</span>}
          label="Contributions in papers"
        />
      </div>
      <div className="fig-caption">
        Fig. 1. &nbsp; AVGs and their contributed perception in an open scene.
      </div>
    </div>
  );
}

function Arrow({ color }: { color: string }) {
  return (
    <svg width="28" height="10" viewBox="0 0 28 10">
      <line x1="0" y1="5" x2="22" y2="5" stroke={color} strokeWidth="2" />
      <polygon points="22,2 28,5 22,8" fill={color} />
    </svg>
  );
}

function BlueCircle() {
  return (
    <svg width="20" height="14" viewBox="0 0 20 14">
      <ellipse cx="10" cy="7" rx="9" ry="5" fill="rgba(100,200,255,0.25)" stroke="rgba(100,180,255,0.7)" strokeWidth="1.5" />
    </svg>
  );
}

function PedestrianIcon() {
  return (
    <svg width="14" height="18" viewBox="0 0 14 18">
      <circle cx="7" cy="3" r="2.5" fill="#555" />
      <line x1="7" y1="5.5" x2="7" y2="12" stroke="#555" strokeWidth="2" />
      <line x1="7" y1="8" x2="3" y2="11" stroke="#555" strokeWidth="1.5" />
      <line x1="7" y1="8" x2="11" y2="11" stroke="#555" strokeWidth="1.5" />
      <line x1="7" y1="12" x2="4" y2="17" stroke="#555" strokeWidth="1.5" />
      <line x1="7" y1="12" x2="10" y2="17" stroke="#555" strokeWidth="1.5" />
    </svg>
  );
}

function CarIcon({ type }: { type: "autonomous" | "manned" }) {
  const fill = type === "autonomous" ? "#1a6fba" : "#555";
  const stroke = type === "autonomous" ? "#0a4f8a" : "#333";
  return (
    <svg width="22" height="16" viewBox="0 0 22 16">
      <rect x="1" y="3" width="20" height="12" rx="2" fill={fill} stroke={stroke} strokeWidth="1" />
      <rect x="3" y="1" width="16" height="8" rx="1" fill={type === "autonomous" ? "#3a9fe8" : "#888"} />
      {type === "autonomous" && <circle cx="11" cy="3" r="2.5" fill="#7fd4ff" />}
    </svg>
  );
}

function LegendItem({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="legend-item">
      <span className="legend-icon">{icon}</span>
      <span className="legend-label">{label}</span>
    </div>
  );
}
