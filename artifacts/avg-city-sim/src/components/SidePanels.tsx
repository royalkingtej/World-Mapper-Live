import { useEffect, useRef } from "react";

function CPFPanel() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, 220, 120);

    // Background
    ctx.fillStyle = "#f0f8ff";
    ctx.fillRect(0, 0, 220, 120);

    // Vehicles (circles)
    const drawVehicleIcon = (x: number, y: number, color: string) => {
      ctx.save();
      ctx.fillStyle = color;
      ctx.strokeStyle = "#333";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x - 14, y - 9, 28, 18, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.roundRect(x - 10, y - 6, 20, 11, 2);
      ctx.fill();
      ctx.restore();
    };

    drawVehicleIcon(35, 55, "#1a6fba");
    drawVehicleIcon(185, 40, "#555");
    drawVehicleIcon(185, 85, "#1a6fba");

    // Arrows with labels
    const arrows: { x1: number; y1: number; x2: number; y2: number; label: string; color: string }[] = [
      { x1: 50, y1: 48, x2: 170, y2: 38, label: "Agree", color: "#2196F3" },
      { x1: 50, y1: 55, x2: 170, y2: 48, label: "Join", color: "#4CAF50" },
      { x1: 170, y1: 65, x2: 50, y2: 62, label: "Join", color: "#4CAF50" },
      { x1: 170, y1: 82, x2: 60, y2: 65, label: "Refuse", color: "#F44336" },
    ];

    for (const a of arrows) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(a.x1, a.y1);
      ctx.lineTo(a.x2, a.y2);
      ctx.strokeStyle = a.color;
      ctx.lineWidth = 1.5;
      const angle = Math.atan2(a.y2 - a.y1, a.x2 - a.x1);
      ctx.stroke();

      // arrowhead
      ctx.beginPath();
      ctx.moveTo(a.x2, a.y2);
      ctx.lineTo(a.x2 - 8 * Math.cos(angle - 0.4), a.y2 - 8 * Math.sin(angle - 0.4));
      ctx.lineTo(a.x2 - 8 * Math.cos(angle + 0.4), a.y2 - 8 * Math.sin(angle + 0.4));
      ctx.closePath();
      ctx.fillStyle = a.color;
      ctx.fill();

      // label
      const mx = (a.x1 + a.x2) / 2;
      const my = (a.y1 + a.y2) / 2 - 8;
      ctx.font = "italic 10px 'Inter', sans-serif";
      ctx.fillStyle = a.color;
      ctx.textAlign = "center";
      ctx.fillText(a.label, mx, my);
      ctx.restore();
    }
  }, []);

  return (
    <div className="panel">
      <div className="panel-title">CPF</div>
      <canvas ref={canvasRef} width={220} height={120} className="w-full" />
    </div>
  );
}

function AVGModelPanel() {
  return (
    <div className="panel">
      <div className="panel-title">AVG model</div>
      <div className="avg-model-content">
        <div className="objective">
          <span className="var red">c(V̂ᵢ∪V̇)</span>
          <span className="arrow">↔</span>
          <span className="var blue">p(V̂ᵢ∪V̇)</span>
          <span className="up-arrow">↑</span>
        </div>
        <div className="objective">
          <span className="var red">z(V̂ᵢ∪V̇)</span>
          <span className="max-label">Max</span>
          <span className="var blue">ζ(V̂ᵢ∪V̇)</span>
          <span className="up-arrow">↑</span>
        </div>
        <div className="constraints-label">s.t.</div>
        <div className="constraints">
          <div className="constraint-box">
            <div className="c-row">
              <span className="cv">V̂ ⊆ V̇</span>
              <span className="cv ml">vⱼ‖eᵢ − eⱼ‖=0</span>
            </div>
            <div className="c-row">
              <span className="cv">uᵢ ∈ Vₖ</span>
              <span className="cv ml">lᵢⱼ &lt; vᵢ · t · cosθ</span>
            </div>
            <div className="c-row">
              <span className="cv">f(vᵢ)=1</span>
              <span className="cv ml">vᵢ ∈ V̂</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TIFPPanel() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, 220, 110);
    ctx.fillStyle = "#fffef0";
    ctx.fillRect(0, 0, 220, 110);

    // Multi-Head Attention block (rotated label)
    ctx.save();
    ctx.fillStyle = "#e8f5e9";
    ctx.strokeStyle = "#388e3c";
    ctx.lineWidth = 1.5;
    ctx.fillRect(12, 10, 30, 90);
    ctx.strokeRect(12, 10, 30, 90);
    ctx.restore();

    ctx.save();
    ctx.translate(27, 55);
    ctx.rotate(-Math.PI / 2);
    ctx.font = "9px 'Inter', sans-serif";
    ctx.fillStyle = "#388e3c";
    ctx.textAlign = "center";
    ctx.fillText("Multi-Head Attention", 0, 0);
    ctx.restore();

    // Input nodes
    const colors = ["#ff9800", "#4caf50", "#2196f3", "#9c27b0", "#f44336"];
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.fillStyle = colors[i];
      ctx.fillRect(55, 12 + i * 18, 14, 10);
      ctx.restore();
    }

    // Connecting lines
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.strokeStyle = "#aaa";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(42, 55);
      ctx.lineTo(55, 17 + i * 18);
      ctx.stroke();
      ctx.restore();
    }

    // Arrow →
    ctx.save();
    ctx.strokeStyle = "#555";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(75, 55);
    ctx.lineTo(95, 55);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(92, 52);
    ctx.lineTo(96, 55);
    ctx.lineTo(92, 58);
    ctx.closePath();
    ctx.fillStyle = "#555";
    ctx.fill();
    ctx.restore();

    // Output vars
    const outputs = ["X₀", "δ₀", "ε₀", "v₀", "ξ₀", "τ₀"];
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.font = "bold 9px 'Inter', sans-serif";
      ctx.fillStyle = "#333";
      ctx.textAlign = "left";
      ctx.fillText(outputs[i], 100, 20 + i * 15);
      ctx.restore();
    }
  }, []);

  return (
    <div className="panel">
      <div className="panel-title">TIFP</div>
      <canvas ref={canvasRef} width={220} height={110} className="w-full" />
    </div>
  );
}

function CPPanel() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, 220, 110);
    ctx.fillStyle = "#fff0f8";
    ctx.fillRect(0, 0, 220, 110);

    const cx = 110;
    const cy = 58;

    // Left vehicle
    ctx.save();
    ctx.fillStyle = "#1a6fba";
    ctx.strokeStyle = "#0a4f8a";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(28, 48, 30, 18, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.font = "8px 'Inter', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("v", 43, 59);
    ctx.restore();

    // Right vehicle
    ctx.save();
    ctx.fillStyle = "#555";
    ctx.strokeStyle = "#333";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(162, 48, 30, 18, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // w(v) arc (top)
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy - 10, 50, Math.PI * 1.1, Math.PI * 1.9, false);
    ctx.strokeStyle = "#e91e8c";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.font = "10px 'Inter', sans-serif";
    ctx.fillStyle = "#e91e8c";
    ctx.textAlign = "center";
    ctx.fillText("w(v)", cx, cy - 65);
    ctx.restore();

    // r(v) arc (bottom)
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy + 5, 50, Math.PI * 0.05, Math.PI * 0.95, false);
    ctx.strokeStyle = "#9c27b0";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.font = "10px 'Inter', sans-serif";
    ctx.fillStyle = "#9c27b0";
    ctx.textAlign = "center";
    ctx.fillText("r(v)", cx, cy + 65);
    ctx.restore();

    // Arrowhead on w(v) arc
    ctx.save();
    ctx.fillStyle = "#e91e8c";
    ctx.beginPath();
    ctx.moveTo(163, 42);
    ctx.lineTo(158, 48);
    ctx.lineTo(167, 48);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Arrowhead on r(v) arc
    ctx.save();
    ctx.fillStyle = "#9c27b0";
    ctx.beginPath();
    ctx.moveTo(57, 55);
    ctx.lineTo(52, 60);
    ctx.lineTo(60, 62);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }, []);

  return (
    <div className="panel">
      <div className="panel-title">CP</div>
      <canvas ref={canvasRef} width={220} height={110} className="w-full" />
    </div>
  );
}

export function SidePanels() {
  return (
    <div className="side-panels">
      <CPFPanel />
      <div className="connector-arrow">▲ <span>3</span></div>
      <AVGModelPanel />
      <TIFPPanel />
      <CPPanel />
    </div>
  );
}
