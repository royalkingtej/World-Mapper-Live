import type { SimulationState } from "../simulation/types";

interface Props {
  state: SimulationState;
  onTogglePause: () => void;
  onReset: () => void;
  onSpeedChange: (s: number) => void;
}

export function Controls({ state, onTogglePause, onReset, onSpeedChange }: Props) {
  return (
    <div className="controls-bar">
      <div className="live-badge">
        <span className="live-dot" />
        LIVE
      </div>
      <span className="vehicle-count">{state.vehicles.length}V</span>

      <div className="control-buttons">
        <button className="ctrl-btn" onClick={onTogglePause}>
          {state.running ? "⏸ PAUSE" : "▶ RESUME"}
        </button>
        <button className="ctrl-btn" onClick={onReset}>
          ↺ RESET
        </button>
      </div>

      <div className="speed-control">
        <span className="speed-label">SPEED {state.speed.toFixed(1)}x</span>
        <input
          type="range"
          min={0.25}
          max={3}
          step={0.25}
          value={state.speed}
          onChange={(e) => onSpeedChange(Number(e.target.value))}
          className="speed-slider"
        />
      </div>

      <div className="sim-tick">SIM TICK #{state.tick}</div>
    </div>
  );
}
