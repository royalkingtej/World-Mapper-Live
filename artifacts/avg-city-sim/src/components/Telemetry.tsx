import type { SimulationState } from "../simulation/types";

interface Props {
  state: SimulationState;
}

export function Telemetry({ state }: Props) {
  const selected = state.selectedVehicleId
    ? state.vehicles.find((v) => v.id === state.selectedVehicleId)
    : null;

  const activeCount = state.vehicles.filter((v) => v.speed > 0).length;
  const avgSpeed = state.vehicles.reduce((s, v) => s + v.telemetry.velocity, 0) / state.vehicles.length;
  const greenLights = state.trafficLights.filter((tl) => tl.state === "green").length;

  return (
    <div className="telemetry-panel">
      <div className="telemetry-section">
        <div className="telemetry-title">GPS MAP</div>
        <div className="mini-map">
          <svg width="100%" viewBox="0 0 100 100">
            <rect width="100" height="100" fill="#b0bec5" rx="4" />
            <line x1="30" y1="0" x2="30" y2="100" stroke="#8a9bb0" strokeWidth="6" />
            <line x1="70" y1="0" x2="70" y2="100" stroke="#8a9bb0" strokeWidth="6" />
            <line x1="0" y1="30" x2="100" y2="30" stroke="#8a9bb0" strokeWidth="6" />
            <line x1="0" y1="70" x2="100" y2="70" stroke="#8a9bb0" strokeWidth="6" />
            <rect x="4" y="4" width="22" height="22" fill="#6abe45" />
            <rect x="34" y="4" width="32" height="22" fill="#6abe45" />
            <rect x="4" y="34" width="22" height="32" fill="#6abe45" />
            {state.vehicles.map((v) => {
              const mx = (v.x / 780) * 100;
              const my = (v.y / 780) * 100;
              return (
                <circle
                  key={v.id}
                  cx={mx}
                  cy={my}
                  r={v.id === state.selectedVehicleId ? 3 : 2}
                  fill={v.type === "autonomous" ? "#1a6fba" : "#888"}
                  stroke={v.id === state.selectedVehicleId ? "#FFD700" : "none"}
                  strokeWidth={1}
                />
              );
            })}
          </svg>
        </div>
      </div>

      <div className="telemetry-section">
        <div className="telemetry-title">TELEMETRY</div>
        {selected ? (
          <div className="telemetry-data">
            <TRow label="Vehicle" value={selected.id.toUpperCase()} />
            <TRow label="Type" value={selected.type === "autonomous" ? "AVG" : "Manned"} />
            <TRow label="Group" value={selected.groupId ?? "None"} />
            <TRow label="Speed" value={`${selected.telemetry.velocity.toFixed(1)} km/h`} />
            <TRow label="Heading" value={`${selected.telemetry.heading.toFixed(0)}°`} />
            <TRow label="Lat" value={selected.telemetry.lat.toFixed(5)} />
            <TRow label="Lng" value={selected.telemetry.lng.toFixed(5)} />
            <TRow label="Perception R" value={`${selected.perceptionRadius}m`} />
          </div>
        ) : (
          <div className="telemetry-empty">Click a vehicle to view telemetry</div>
        )}
      </div>

      <div className="telemetry-section">
        <div className="telemetry-title">FLEET STATS</div>
        <div className="fleet-stats">
          <StatRow label="VEHICLES" value={state.vehicles.length} />
          <StatRow label="ACTIVE" value={activeCount} />
          <StatRow label="AVG SPEED" value={`${avgSpeed.toFixed(1)}`} />
          <StatRow label="GREEN LIGHTS" value={greenLights} />
          <StatRow label="GROUPS" value={state.groups.length} />
          <StatRow label="STATUS" value={state.running ? "RUNNING" : "PAUSED"} highlight={state.running} />
        </div>
      </div>
    </div>
  );
}

function TRow({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="t-row">
      <span className="t-label">{label}</span>
      <span className="t-value">{value}</span>
    </div>
  );
}

function StatRow({ label, value, highlight }: { label: string; value: string | number; highlight?: boolean }) {
  return (
    <div className="stat-row">
      <span className="stat-label">{label}</span>
      <span className={`stat-value ${highlight ? "stat-running" : ""}`}>{value}</span>
    </div>
  );
}
