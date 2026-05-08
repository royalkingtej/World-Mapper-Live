import type { SimulationState } from "../simulation/types";

interface Props {
  state: SimulationState;
}

export function Telemetry({ state }: Props) {
  const selected = state.selectedVehicleId
    ? state.vehicles.find((v) => v.id === state.selectedVehicleId)
    : null;

  const activeAVs = state.vehicles.filter((v) => v.type === "autonomous").length;
  const mannedCount = state.vehicles.filter((v) => v.type === "manned").length;
  const freeVehicles = state.vehicles.filter((v) => v.groupId === null).length;
  const greenLights = state.trafficLights.filter((tl) => tl.state === "green").length;
  const activeLinks = state.cpLinks.filter((l) => l.chi === 1).length;

  return (
    <div className="telemetry-scroll"><div className="telemetry-panel">
      {/* GPS minimap */}
      <div className="telemetry-section">
        <div className="telemetry-title">GPS MAP · Open-SH</div>
        <div className="mini-map">
          <svg width="100%" viewBox="0 0 100 100" style={{ display: "block" }}>
            <rect width="100" height="100" fill="#b0bec5" rx="3" />
            <line x1="26" y1="0" x2="26" y2="100" stroke="#9aabb8" strokeWidth="5" />
            <line x1="50" y1="0" x2="50" y2="100" stroke="#9aabb8" strokeWidth="5" />
            <line x1="74" y1="0" x2="74" y2="100" stroke="#9aabb8" strokeWidth="5" />
            <line x1="0" y1="26" x2="100" y2="26" stroke="#9aabb8" strokeWidth="5" />
            <line x1="0" y1="50" x2="100" y2="50" stroke="#9aabb8" strokeWidth="5" />
            <line x1="0" y1="74" x2="100" y2="74" stroke="#9aabb8" strokeWidth="5" />
            {state.vehicles.map((v) => {
              const mx = (v.x / 780) * 100;
              const my = (v.y / 780) * 100;
              const sel = v.id === state.selectedVehicleId;
              return (
                <circle
                  key={v.id}
                  cx={mx} cy={my}
                  r={sel ? 3.5 : 2}
                  fill={v.type === "autonomous" ? "#1565c0" : "#888"}
                  stroke={sel ? "#ffd700" : "none"}
                  strokeWidth={sel ? 1.5 : 0}
                />
              );
            })}
            {/* Group overlays */}
            {state.groups.map((g) => (
              <ellipse
                key={g.id}
                cx={(g.cx / 780) * 100}
                cy={(g.cy / 780) * 100}
                rx={(g.rx / 780) * 100 * 0.9}
                ry={(g.ry / 780) * 100 * 0.9}
                fill="none"
                stroke="#e91e8c"
                strokeWidth="0.8"
                strokeDasharray="2 1"
              />
            ))}
          </svg>
        </div>
      </div>

      {/* TIFP live metrics for selected vehicle */}
      <div className="telemetry-section">
        <div className="telemetry-title">TIFP OUTPUTS</div>
        {selected && selected.type === "autonomous" ? (
          <div className="tifp-metrics">
            <TRow label="χᵢⱼ  Interrupt prob." value={selected.cpMetrics.chi === 1 ? "0.00 (OK)" : "1.00 (BROKEN)"} accent={selected.cpMetrics.chi === 0 ? "red" : "green"} />
            <TRow label="δᵢⱼ  Perception TX" value={`${selected.cpMetrics.delta.toFixed(2)} Mbps`} />
            <TRow label="κᵢⱼ  Reliability" value={selected.cpMetrics.kappa.toFixed(3)} />
            <TRow label="ϕᵢⱼ  Time delay" value={`${selected.cpMetrics.phi.toFixed(0)} ms`} />
            <TRow label="ξᵢⱼ  Efficiency" value={`${selected.cpMetrics.xi.toFixed(0)} ms`} />
            <TRow label="τᵢⱼ  Duration" value={`${selected.cpMetrics.tau.toFixed(2)} s`} />
            <div className="divider" />
            <TRow label="w(v) Contribution" value={selected.cpMetrics.w.toFixed(1)} />
            <TRow label="r(v) Requirement" value={selected.cpMetrics.r.toFixed(1)} />
          </div>
        ) : selected && selected.type === "manned" ? (
          <div className="telemetry-empty">Manned vehicle — no TIFP</div>
        ) : (
          <div className="telemetry-empty">Select an AV to view TIFP outputs</div>
        )}
      </div>

      {/* Vehicle telemetry */}
      <div className="telemetry-section">
        <div className="telemetry-title">VEHICLE TELEMETRY</div>
        {selected ? (
          <div className="tifp-metrics">
            <TRow label="ID" value={selected.id.toUpperCase()} />
            <TRow label="Type" value={selected.type === "autonomous" ? "Autonomous (AVG)" : "Manned (Human)"} />
            <TRow label="Group" value={selected.groupId ?? "Free vehicle"} />
            <TRow label="Speed" value={`${selected.telemetry.velocity.toFixed(1)} km/h`} />
            <TRow label="Heading" value={`${selected.telemetry.heading.toFixed(0)}°`} />
            <TRow label="Lat" value={selected.telemetry.lat.toFixed(5)} />
            <TRow label="Lng" value={selected.telemetry.lng.toFixed(5)} />
            <TRow label="Percep. R" value={`${selected.perceptionRadius} m`} />
          </div>
        ) : (
          <div className="telemetry-empty">Click a vehicle to view telemetry</div>
        )}
      </div>

      {/* Fleet stats using paper's metrics */}
      <div className="telemetry-section">
        <div className="telemetry-title">FLEET STATS</div>
        <div className="fleet-stats">
          <StatRow label="VEHICLES" value={state.vehicles.length} />
          <StatRow label="AUTONOMOUS" value={activeAVs} />
          <StatRow label="MANNED (10%)" value={mannedCount} />
          <StatRow label="FREE VEH." value={freeVehicles} />
          <StatRow label="GROUPS" value={state.groups.length} />
          <StatRow label="CP LINKS" value={activeLinks} />
          <StatRow label="GREEN LIGHTS" value={greenLights} />
        </div>
      </div>

      {/* Paper metrics ACTS/APTS/AATS/ATTS */}
      <div className="telemetry-section">
        <div className="telemetry-title">AVG METRICS (paper)</div>
        <div className="fleet-stats">
          <StatRow label="ACTS" value={state.stats.ACTS.toFixed(2)} highlight />
          <StatRow label="APTS" value={state.stats.APTS.toFixed(2)} highlight />
          <StatRow label="AATS" value={state.stats.AATS.toFixed(2)} highlight />
          <StatRow label="ATTS" value={state.stats.ATTS.toFixed(2)} highlight />
        </div>
        <div className="metrics-note">
          Average Contribution / Persistence / Accessibility / Timeliness
        </div>
      </div>

      {/* Join events log */}
      {state.joinEvents.length > 0 && (
        <div className="telemetry-section">
          <div className="telemetry-title">JOIN REQUESTS (CPF)</div>
          <div className="join-log">
            {state.joinEvents.slice(-5).map((e, i) => (
              <div key={i} className={`join-row ${e.state}`}>
                <span className="join-vid">{e.vehicleId}</span>
                <span className="join-arrow">→</span>
                <span className="join-gid">{e.groupId}</span>
                <span className={`join-state ${e.state}`}>
                  {e.state === "request" ? "JR" : e.accepted ? "✓" : "✗"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div></div>
  );
}

function TRow({
  label,
  value,
  accent,
}: {
  label: string;
  value: string | number;
  accent?: "red" | "green";
}) {
  return (
    <div className="t-row">
      <span className="t-label">{label}</span>
      <span className={`t-value ${accent ? `accent-${accent}` : ""}`}>{value}</span>
    </div>
  );
}

function StatRow({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string | number;
  highlight?: boolean;
}) {
  return (
    <div className="stat-row">
      <span className="stat-label">{label}</span>
      <span className={`stat-value ${highlight ? "stat-hi" : ""}`}>{value}</span>
    </div>
  );
}
