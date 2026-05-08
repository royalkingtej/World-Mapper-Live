import type { SimulationState, AVGGroup } from "../simulation/types";

interface Props {
  state: SimulationState;
}

export function GroupMetrics({ state }: Props) {
  return (
    <div className="group-metrics-bar">
      {state.groups.map((g) => (
        <GroupCard key={g.id} group={g} tick={state.tick} />
      ))}
    </div>
  );
}

function GroupCard({ group, tick }: { group: AVGGroup; tick: number }) {
  const { C, P, Gamma, T } = group.metrics;
  const total = C + P + Gamma + T;

  return (
    <div className="gcard">
      <div className="gcard-header">
        <span className="gcard-label" style={{ color: group.color }}>{group.label}</span>
        <span className="gcard-count">{group.vehicleIds.length}v</span>
      </div>
      <div className="gcard-metrics">
        <GMetric label="C" value={C} color="#22c55e" title="Contribution Σcₗₖ" />
        <GMetric label="P" value={P} color="#06b6d4" title="Persistence Στ²/2" />
        <GMetric label="Γ" value={Gamma} color="#f59e0b" title="Accessibility Σ(1−χ)δκ" />
        <GMetric label="T" value={T} color="#a855f7" title="Timeliness Σξ/ϕ" />
      </div>
      <div className="gcard-bar">
        {total > 0 && (
          <>
            <div style={{ width: `${(C / total) * 100}%`, background: "#22c55e" }} />
            <div style={{ width: `${(P / total) * 100}%`, background: "#06b6d4" }} />
            <div style={{ width: `${(Gamma / total) * 100}%`, background: "#f59e0b" }} />
            <div style={{ width: `${(T / total) * 100}%`, background: "#a855f7" }} />
          </>
        )}
      </div>
    </div>
  );
}

function GMetric({
  label,
  value,
  color,
  title,
}: {
  label: string;
  value: number;
  color: string;
  title: string;
}) {
  return (
    <div className="gmetric" title={title}>
      <span className="gmetric-label" style={{ color }}>{label}</span>
      <span className="gmetric-val">{value.toFixed(2)}</span>
    </div>
  );
}
