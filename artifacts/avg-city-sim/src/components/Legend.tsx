export function Legend() {
  return (
    <div className="legend">
      <div className="legend-row">
        <LegendItem icon={<Arrow color="#dc2626" dashed />} label="Perception requirement" />
        <LegendItem icon={<Arrow color="#16a34a" dashed />} label="Perception contribution" />
        <LegendItem icon={<BlueCircle />} label="Pre-perception area" />
        <LegendItem icon={<PedestrianIcon />} label="Pedestrian" />
      </div>
      <div className="legend-row">
        <LegendItem icon={<CarIcon type="autonomous" />} label="Autonomous vehicle" />
        <LegendItem icon={<CarIcon type="manned" />} label="Manned vehicle" />
        <LegendItem icon={<GridIcon />} label="Perception grid (green/red/yellow)" />
        <LegendItem icon={<span className="contrib-marker">ı</span>} label="Contributions in papers" />
      </div>
      <div className="fig-caption">
        Fig. 1. &nbsp; AVGs and their contributed perception in an open scene. &nbsp;
        <span className="paper-ref">IEEE TITS Vol.26 No.11, Nov 2025</span>
      </div>
    </div>
  );
}

function Arrow({ color, dashed }: { color: string; dashed?: boolean }) {
  return (
    <svg width="30" height="12" viewBox="0 0 30 12">
      <line
        x1="0" y1="6" x2="23" y2="6"
        stroke={color} strokeWidth="2"
        strokeDasharray={dashed ? "4 3" : "none"}
      />
      <polygon points="22,3 29,6 22,9" fill={color} />
    </svg>
  );
}

function BlueCircle() {
  return (
    <svg width="24" height="14" viewBox="0 0 24 14">
      <ellipse cx="12" cy="7" rx="11" ry="6"
        fill="rgba(100,200,255,0.2)"
        stroke="rgba(100,200,255,0.7)"
        strokeWidth="1.5"
      />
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
  const fill = type === "autonomous" ? "#1565c0" : "#555";
  const rfill = type === "autonomous" ? "#42a5f5" : "#888";
  return (
    <svg width="24" height="16" viewBox="0 0 24 16">
      <rect x="1" y="3" width="22" height="12" rx="2" fill={fill} stroke={fill === "#1565c0" ? "#0d47a1" : "#333"} strokeWidth="1" />
      <rect x="3" y="1" width="18" height="9" rx="1.5" fill={rfill} />
      {type === "autonomous" && <circle cx="12" cy="4" r="2.5" fill="#90caf9" />}
    </svg>
  );
}

function GridIcon() {
  return (
    <svg width="24" height="16" viewBox="0 0 24 16">
      {[0, 8, 16].map((x) =>
        [0, 8].map((y) => (
          <rect
            key={`${x}-${y}`}
            x={x} y={y} width={7} height={7}
            fill={x === 0 && y === 0 ? "rgba(220,50,50,0.4)" : x === 8 && y === 8 ? "rgba(255,200,0,0.4)" : "rgba(0,200,80,0.35)"}
            stroke="rgba(0,0,0,0.1)" strokeWidth="0.5"
          />
        ))
      )}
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
