import { useRef, useEffect, useCallback } from "react";
import type { SimulationState } from "../simulation/types";
import { renderFrame } from "../simulation/renderer";
import { GRID } from "../simulation/engine";

interface Props {
  state: SimulationState;
  onVehicleClick: (id: string | null) => void;
}

export function SimulationCanvas({ state, onVehicleClick }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    renderFrame(ctx, state);
  }, [state]);

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const scaleX = GRID.canvasW / rect.width;
      const scaleY = GRID.canvasH / rect.height;
      const mx = (e.clientX - rect.left) * scaleX;
      const my = (e.clientY - rect.top) * scaleY;

      const s = stateRef.current;
      let clicked: string | null = null;
      for (const v of s.vehicles) {
        const d = Math.sqrt((v.x - mx) ** 2 + (v.y - my) ** 2);
        if (d < 18) {
          clicked = v.id;
          break;
        }
      }
      onVehicleClick(clicked);
    },
    [onVehicleClick]
  );

  return (
    <canvas
      ref={canvasRef}
      width={GRID.canvasW}
      height={GRID.canvasH}
      onClick={handleClick}
      className="w-full h-full cursor-pointer"
      style={{ imageRendering: "crisp-edges" }}
    />
  );
}
