import { useEffect, useRef, useState, useCallback } from "react";
import { SimulationCanvas } from "./components/SimulationCanvas";
import { SidePanels } from "./components/SidePanels";
import { Legend } from "./components/Legend";
import { Controls } from "./components/Controls";
import { Telemetry } from "./components/Telemetry";
import { InfoPanel } from "./components/InfoPanel";
import { GroupMetrics } from "./components/GroupMetrics";
import { createInitialState, stepSimulation } from "./simulation/engine";
import type { SimulationState } from "./simulation/types";

export default function App() {
  const [state, setState] = useState<SimulationState>(createInitialState);
  const [infoCollapsed, setInfoCollapsed] = useState(false);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  const tick = useCallback((timestamp: number) => {
    const elapsed = timestamp - lastTimeRef.current;
    if (elapsed > 28) {
      lastTimeRef.current = timestamp;
      setState((prev) => stepSimulation(prev));
    }
    rafRef.current = requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    rafRef.current = requestAnimationFrame(tick);
    return () => { if (rafRef.current !== null) cancelAnimationFrame(rafRef.current); };
  }, [tick]);

  const handleTogglePause = useCallback(() => setState((s) => ({ ...s, running: !s.running })), []);
  const handleReset = useCallback(() => setState(createInitialState()), []);
  const handleSpeedChange = useCallback((speed: number) => setState((s) => ({ ...s, speed })), []);
  const handleVehicleClick = useCallback((id: string | null) => {
    setState((s) => ({ ...s, selectedVehicleId: s.selectedVehicleId === id ? null : id }));
  }, []);

  return (
    <div className="app-container">
      {/* ── Top header ── */}
      <div className="app-header">
        <div className="header-brand">
          <div className="brand-dot" />
          <span className="brand-title">AVG City Sim</span>
          <span className="brand-sep">·</span>
          <span className="brand-sub">Contributed Perception in Open Scenes</span>
        </div>
        <Controls
          state={state}
          onTogglePause={handleTogglePause}
          onReset={handleReset}
          onSpeedChange={handleSpeedChange}
        />
        <div className="header-right">
          <span className="ieee-badge">IEEE TITS 2025</span>
        </div>
      </div>

      {/* ── Sub-header: group metrics bar ── */}
      <div className="subheader">
        <div className="subheader-label">AVG Group Performance</div>
        <GroupMetrics state={state} />
        <div className="subheader-stats">
          <StatChip label="ACTS" value={state.stats.ACTS.toFixed(2)} color="#22c55e" />
          <StatChip label="APTS" value={state.stats.APTS.toFixed(2)} color="#06b6d4" />
          <StatChip label="AATS" value={state.stats.AATS.toFixed(2)} color="#f59e0b" />
          <StatChip label="ATTS" value={state.stats.ATTS.toFixed(2)} color="#a855f7" />
        </div>
      </div>

      {/* ── Main layout ── */}
      <div className="main-layout">
        {/* Left: info panel + telemetry */}
        <div className="left-column">
          <InfoPanel collapsed={infoCollapsed} onToggle={() => setInfoCollapsed((v) => !v)} />
          <Telemetry state={state} />
        </div>

        {/* Center: map + legend */}
        <div className="center-panel">
          <div className="simulation-frame">
            <SimulationCanvas state={state} onVehicleClick={handleVehicleClick} />
          </div>
          <Legend />
        </div>

        {/* Right: model panels */}
        <div className="right-panel">
          <SidePanels />
        </div>
      </div>
    </div>
  );
}

function StatChip({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="stat-chip">
      <span className="sc-label" style={{ color }}>{label}</span>
      <span className="sc-value">{value}</span>
    </div>
  );
}
