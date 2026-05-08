import { useEffect, useRef, useState, useCallback } from "react";
import { SimulationCanvas } from "./components/SimulationCanvas";
import { SidePanels } from "./components/SidePanels";
import { Legend } from "./components/Legend";
import { Controls } from "./components/Controls";
import { Telemetry } from "./components/Telemetry";
import { createInitialState, stepSimulation } from "./simulation/engine";
import type { SimulationState } from "./simulation/types";

export default function App() {
  const [state, setState] = useState<SimulationState>(createInitialState);
  const stateRef = useRef(state);
  stateRef.current = state;

  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  const tick = useCallback((timestamp: number) => {
    const elapsed = timestamp - lastTimeRef.current;
    if (elapsed > 30) {
      lastTimeRef.current = timestamp;
      setState((prev) => stepSimulation(prev));
    }
    rafRef.current = requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [tick]);

  const handleTogglePause = useCallback(() => {
    setState((s) => ({ ...s, running: !s.running }));
  }, []);

  const handleReset = useCallback(() => {
    setState(createInitialState());
  }, []);

  const handleSpeedChange = useCallback((speed: number) => {
    setState((s) => ({ ...s, speed }));
  }, []);

  const handleVehicleClick = useCallback((id: string | null) => {
    setState((s) => ({ ...s, selectedVehicleId: s.selectedVehicleId === id ? null : id }));
  }, []);

  return (
    <div className="app-container">
      <div className="app-header">
        <div className="header-title">
          <span className="header-badge">3D WORLD SIMULATOR</span>
          <span className="header-subtitle">· AVG City</span>
        </div>
        <Controls
          state={state}
          onTogglePause={handleTogglePause}
          onReset={handleReset}
          onSpeedChange={handleSpeedChange}
        />
      </div>

      <div className="main-layout">
        <div className="left-panel">
          <Telemetry state={state} />
        </div>

        <div className="center-panel">
          <div className="simulation-frame">
            <SimulationCanvas state={state} onVehicleClick={handleVehicleClick} />
          </div>
          <Legend />
        </div>

        <div className="right-panel">
          <SidePanels />
        </div>
      </div>
    </div>
  );
}
