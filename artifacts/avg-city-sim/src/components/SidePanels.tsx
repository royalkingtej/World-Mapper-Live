import { useEffect, useRef } from "react";

// ── CPF Panel: Agree/Join/Refuse state machine ────────────────────────────
function CPFPanel() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, 224, 120);
    ctx.fillStyle = "#f0f8ff";
    ctx.fillRect(0, 0, 224, 120);

    // Vehicle icons
    function drawVeh(x: number, y: number, color: string, label: string) {
      ctx.save();
      ctx.fillStyle = color;
      ctx.strokeStyle = "#333";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      (ctx as CanvasRenderingContext2D).roundRect(x - 16, y - 10, 32, 20, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.font = "bold 9px 'Inter', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, x, y);
      ctx.restore();
    }

    drawVeh(38, 60, "#1565c0", "AVG");
    drawVeh(190, 35, "#555", "v");
    drawVeh(190, 90, "#1565c0", "vⱼ");

    // Arrows with labels
    type Arrow = { x1: number; y1: number; x2: number; y2: number; label: string; color: string; curved?: boolean };
    const arrows: Arrow[] = [
      { x1: 55, y1: 52, x2: 172, y2: 36, label: "Agree", color: "#2196F3" },
      { x1: 55, y1: 60, x2: 172, y2: 44, label: "Join", color: "#4CAF50" },
      { x1: 174, y1: 60, x2: 55, y2: 64, label: "Join", color: "#4CAF50" },
      { x1: 172, y1: 90, x2: 55, y2: 70, label: "Refuse", color: "#F44336" },
    ];

    for (const a of arrows) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(a.x1, a.y1);
      ctx.lineTo(a.x2, a.y2);
      ctx.strokeStyle = a.color;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      const angle = Math.atan2(a.y2 - a.y1, a.x2 - a.x1);
      ctx.beginPath();
      ctx.moveTo(a.x2, a.y2);
      ctx.lineTo(a.x2 - 8 * Math.cos(angle - 0.4), a.y2 - 8 * Math.sin(angle - 0.4));
      ctx.lineTo(a.x2 - 8 * Math.cos(angle + 0.4), a.y2 - 8 * Math.sin(angle + 0.4));
      ctx.closePath();
      ctx.fillStyle = a.color;
      ctx.fill();
      const mx = (a.x1 + a.x2) / 2;
      const my = (a.y1 + a.y2) / 2 - 8;
      ctx.font = "italic 9px 'Inter', sans-serif";
      ctx.fillStyle = a.color;
      ctx.textAlign = "center";
      ctx.fillText(a.label, mx, my);
      ctx.restore();
    }
  }, []);

  return (
    <div className="panel">
      <div className="panel-title">CPF</div>
      <canvas ref={canvasRef} width={224} height={120} className="w-full" />
    </div>
  );
}

// ── AVG Model: 4-objective optimization formulation from paper ────────────
function AVGModelPanel() {
  return (
    <div className="panel">
      <div className="panel-title">AVG model</div>
      <div className="avg-body">
        {/* Objective function row 1 */}
        <div className="obj-row">
          <span className="rv">c(V̂ᵢ∪V̇)</span>
          <span className="sym">↔</span>
          <span className="bv">p(V̂ᵢ∪V̇)</span>
          <span className="up">↑</span>
        </div>
        {/* Objective function row 2 */}
        <div className="obj-row">
          <span className="rv">z(V̂ᵢ∪V̇)</span>
          <span className="max-box">Max</span>
          <span className="bv">ζ(V̂ᵢ∪V̇)</span>
          <span className="up">↑</span>
        </div>
        {/* 4 objectives note */}
        <div className="four-obj">
          Πᵢ = argmax(Cᵢ, Pᵢ, Γᵢ, Tᵢ) — 4 objectives
        </div>
        <div className="st-label">s.t.</div>
        {/* Constraints */}
        <div className="con-box">
          <div className="con-row">
            <span className="cm">V̂ ⊆ V̇</span>
            <span className="cm">vⱼ‖eᵢ − eⱼ‖=0</span>
          </div>
          <div className="con-row">
            <span className="cm">uᵢ ∈ Vₖ</span>
            <span className="cm">lᵢⱼ &lt; vᵢ·t·cosθ</span>
          </div>
          <div className="con-row">
            <span className="cm">f(vᵢ)=1</span>
            <span className="cm">vᵢ ∈ V̂</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── TIFP Panel: Transformer-based with 6 output factors ───────────────────
function TIFPPanel() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, 224, 130);
    ctx.fillStyle = "#fffef0";
    ctx.fillRect(0, 0, 224, 130);

    // Multi-Head Attention block
    ctx.fillStyle = "#e8f5e9";
    ctx.strokeStyle = "#388e3c";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(10, 10, 28, 110, 3);
    ctx.fill();
    ctx.stroke();
    ctx.save();
    ctx.translate(24, 65);
    ctx.rotate(-Math.PI / 2);
    ctx.font = "8px 'Inter', sans-serif";
    ctx.fillStyle = "#388e3c";
    ctx.textAlign = "center";
    ctx.fillText("Multi-Head Attention", 0, 0);
    ctx.restore();

    // Input feature squares (position-encoded)
    const inputColors = ["#ff9800", "#4caf50", "#2196f3", "#9c27b0", "#f44336"];
    inputColors.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.fillRect(48, 14 + i * 21, 14, 13);
      // connecting line
      ctx.beginPath();
      ctx.moveTo(38, 65);
      ctx.lineTo(48, 20 + i * 21);
      ctx.strokeStyle = "rgba(0,0,0,0.2)";
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // Arrow →
    ctx.beginPath();
    ctx.moveTo(68, 65);
    ctx.lineTo(90, 65);
    ctx.strokeStyle = "#555";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(87, 62);
    ctx.lineTo(91, 65);
    ctx.lineTo(87, 68);
    ctx.closePath();
    ctx.fillStyle = "#555";
    ctx.fill();

    // 6 TIFP outputs from paper
    const outputs = [
      { sym: "χᵢⱼ", label: "Interrupt prob." },
      { sym: "δᵢⱼ", label: "Perception TX" },
      { sym: "κᵢⱼ", label: "Reliability" },
      { sym: "ϕᵢⱼ", label: "Time delay" },
      { sym: "ξᵢⱼ", label: "Efficiency" },
      { sym: "τᵢⱼ", label: "Duration" },
    ];
    outputs.forEach((o, i) => {
      ctx.font = "bold 9px 'Inter', sans-serif";
      ctx.fillStyle = "#1a2a4a";
      ctx.textAlign = "left";
      ctx.fillText(o.sym, 96, 20 + i * 19);
      ctx.font = "8px 'Inter', sans-serif";
      ctx.fillStyle = "#667";
      ctx.fillText(o.label, 115, 20 + i * 19);
    });
  }, []);

  return (
    <div className="panel">
      <div className="panel-title">TIFP (Transformer-based)</div>
      <canvas ref={canvasRef} width={224} height={130} className="w-full" />
    </div>
  );
}

// ── CP Panel: w(v) and r(v) loops ─────────────────────────────────────────
function CPPanel() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, 224, 120);
    ctx.fillStyle = "#fff0f8";
    ctx.fillRect(0, 0, 224, 120);

    function drawVeh(x: number, y: number, color: string, label: string) {
      ctx.save();
      ctx.fillStyle = color;
      ctx.strokeStyle = "#333";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      (ctx as CanvasRenderingContext2D).roundRect(x - 16, y - 10, 32, 20, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.font = "bold 9px 'Inter', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, x, y);
      ctx.restore();
    }

    drawVeh(45, 60, "#1565c0", "vᵢ");
    drawVeh(180, 60, "#555", "vⱼ");

    // w(v) arc top — perception contribution
    ctx.save();
    ctx.beginPath();
    ctx.arc(112, 55, 52, Math.PI * 1.08, Math.PI * 1.92, false);
    ctx.strokeStyle = "#e91e8c";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = "10px 'Inter', sans-serif";
    ctx.fillStyle = "#e91e8c";
    ctx.textAlign = "center";
    ctx.fillText("w(v)", 112, 5);
    // arrowhead
    ctx.beginPath();
    ctx.moveTo(165, 47);
    ctx.lineTo(160, 53);
    ctx.lineTo(168, 55);
    ctx.closePath();
    ctx.fillStyle = "#e91e8c";
    ctx.fill();
    ctx.restore();

    // r(v) arc bottom — perception requirement
    ctx.save();
    ctx.beginPath();
    ctx.arc(112, 65, 52, Math.PI * 0.08, Math.PI * 0.92, false);
    ctx.strokeStyle = "#9c27b0";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = "10px 'Inter', sans-serif";
    ctx.fillStyle = "#9c27b0";
    ctx.textAlign = "center";
    ctx.fillText("r(v)", 112, 117);
    // arrowhead
    ctx.beginPath();
    ctx.moveTo(57, 75);
    ctx.lineTo(52, 70);
    ctx.lineTo(60, 67);
    ctx.closePath();
    ctx.fillStyle = "#9c27b0";
    ctx.fill();
    ctx.restore();

    // cᵢⱼ label
    ctx.save();
    ctx.font = "italic 10px 'Inter', sans-serif";
    ctx.fillStyle = "#333";
    ctx.textAlign = "center";
    ctx.fillText("cᵢⱼ = Σ rᵢ(x)·wⱼ(z)", 112, 60);
    ctx.restore();
  }, []);

  return (
    <div className="panel">
      <div className="panel-title">CP</div>
      <canvas ref={canvasRef} width={224} height={120} className="w-full" />
    </div>
  );
}

export function SidePanels() {
  return (
    <div className="side-panels">
      <CPFPanel />
      <div className="connector-row">
        <span className="connector-arrow-up">▲</span>
        <span className="step-num">3</span>
        <span className="connector-label">AVG model</span>
      </div>
      <AVGModelPanel />
      <TIFPPanel />
      <CPPanel />
    </div>
  );
}
