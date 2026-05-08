import type { SimulationState, Vehicle, AVGGroup, TrafficLight } from "./types";
import { GRID } from "./engine";

const { midX, midY, roadW, canvasW, canvasH } = GRID;

const LEFT_ROAD_X = 200;
const RIGHT_ROAD_X = 580;
const TOP_ROAD_Y = 200;
const BOTTOM_ROAD_Y = 580;
const OUTER_X1 = 60;
const OUTER_X2 = canvasW - 60;
const OUTER_Y1 = 60;
const OUTER_Y2 = canvasH - 60;

function drawRoad(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, w: number) {
  ctx.save();
  ctx.strokeStyle = "#8a9bb0";
  ctx.lineWidth = w;
  ctx.lineCap = "square";
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function drawDashedLine(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  ctx.save();
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([10, 10]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawCrossWalk(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.save();
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  const stripes = 5;
  const sw = w / (stripes * 2 - 1);
  for (let i = 0; i < stripes; i++) {
    ctx.fillRect(x + i * sw * 2, y, sw, h);
  }
  ctx.restore();
}

function drawBuilding(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string, roofColor: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = roofColor;
  ctx.fillRect(x, y, w, 8);
  ctx.strokeStyle = "rgba(0,0,0,0.18)";
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  // windows
  ctx.fillStyle = "rgba(150,200,255,0.4)";
  const cols = Math.floor(w / 16);
  const rows = Math.floor(h / 16);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillRect(x + 4 + c * 16, y + 12 + r * 16, 8, 8);
    }
  }
  ctx.restore();
}

function drawTree(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.save();
  // trunk
  ctx.fillStyle = "#6b4f3a";
  ctx.fillRect(x - 3, y - r * 0.3, 6, r * 0.5);
  // canopy
  ctx.beginPath();
  ctx.arc(x, y - r * 0.2, r, 0, Math.PI * 2);
  ctx.fillStyle = "#2d7a2d";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + r * 0.4, y - r * 0.5, r * 0.6, 0, Math.PI * 2);
  ctx.fillStyle = "#3a9a3a";
  ctx.fill();
  ctx.restore();
}

function drawBlock(ctx: CanvasRenderingContext2D, bx: number, by: number, bw: number, bh: number, idx: number) {
  // grass
  ctx.save();
  ctx.fillStyle = "#6abe45";
  ctx.fillRect(bx, by, bw, bh);
  ctx.restore();

  const pad = 10;
  const configs = [
    // block 0: top-left
    [
      { x: bx + pad, y: by + pad, w: bw * 0.55, h: bh * 0.5, c: "#c8c0b0", rc: "#9a9080" },
      { x: bx + pad, y: by + bh * 0.6, w: bw * 0.35, h: bh * 0.3, c: "#b8b0a0", rc: "#888070" },
    ],
    // block 1: top-right
    [
      { x: bx + bw * 0.2, y: by + pad, w: bw * 0.6, h: bh * 0.55, c: "#c8c0b0", rc: "#9a9080" },
      { x: bx + bw * 0.1, y: by + bh * 0.65, w: bw * 0.4, h: bh * 0.28, c: "#b8b0a0", rc: "#888070" },
    ],
    // block 2: bottom-left
    [
      { x: bx + pad, y: by + pad, w: bw * 0.45, h: bh * 0.55, c: "#c8c0b0", rc: "#9a9080" },
      { x: bx + bw * 0.55, y: by + bh * 0.1, w: bw * 0.35, h: bh * 0.6, c: "#b8b0a0", rc: "#888070" },
    ],
    // block 3: bottom-right
    [
      { x: bx + pad, y: by + pad, w: bw * 0.5, h: bh * 0.5, c: "#c8c0b0", rc: "#9a9080" },
      { x: bx + bw * 0.15, y: by + bh * 0.6, w: bw * 0.7, h: bh * 0.32, c: "#b8b0a0", rc: "#888070" },
    ],
  ];

  const cfg = configs[idx % configs.length];
  for (const b of cfg) {
    drawBuilding(ctx, b.x, b.y, b.w, b.h, b.c, b.rc);
  }

  // trees in corners
  const treePositions = [
    { x: bx + bw * 0.82, y: by + bh * 0.15 },
    { x: bx + bw * 0.15, y: by + bh * 0.8 },
    { x: bx + bw * 0.75, y: by + bh * 0.75 },
  ];
  for (const tp of treePositions) {
    drawTree(ctx, tp.x, tp.y, 12);
  }
}

function drawCityMap(ctx: CanvasRenderingContext2D) {
  // Background
  ctx.fillStyle = "#b0bec5";
  ctx.fillRect(0, 0, canvasW, canvasH);

  // Grass areas
  ctx.fillStyle = "#78a84a";
  ctx.fillRect(0, 0, canvasW, canvasH);

  // Main roads (horizontal + vertical arteries)
  const roads: [number, number, number, number, number][] = [
    // outer perimeter horizontal
    [OUTER_X1, OUTER_Y1, OUTER_X2, OUTER_Y1, roadW],
    [OUTER_X1, OUTER_Y2, OUTER_X2, OUTER_Y2, roadW],
    // outer perimeter vertical
    [OUTER_X1, OUTER_Y1, OUTER_X1, OUTER_Y2, roadW],
    [OUTER_X2, OUTER_Y1, OUTER_X2, OUTER_Y2, roadW],
    // inner grid horizontal
    [OUTER_X1, TOP_ROAD_Y, OUTER_X2, TOP_ROAD_Y, roadW],
    [OUTER_X1, BOTTOM_ROAD_Y, OUTER_X2, BOTTOM_ROAD_Y, roadW],
    [OUTER_X1, midY, OUTER_X2, midY, roadW],
    // inner grid vertical
    [LEFT_ROAD_X, OUTER_Y1, LEFT_ROAD_X, OUTER_Y2, roadW],
    [RIGHT_ROAD_X, OUTER_Y1, RIGHT_ROAD_X, OUTER_Y2, roadW],
    [midX, OUTER_Y1, midX, OUTER_Y2, roadW],
  ];

  for (const r of roads) {
    drawRoad(ctx, r[0], r[1], r[2], r[3], r[4]);
  }

  // Road markings (dashed center lines)
  const dashLines: [number, number, number, number][] = [
    [OUTER_X1, TOP_ROAD_Y, OUTER_X2, TOP_ROAD_Y],
    [OUTER_X1, BOTTOM_ROAD_Y, OUTER_X2, BOTTOM_ROAD_Y],
    [OUTER_X1, midY, OUTER_X2, midY],
    [LEFT_ROAD_X, OUTER_Y1, LEFT_ROAD_X, OUTER_Y2],
    [RIGHT_ROAD_X, OUTER_Y1, RIGHT_ROAD_X, OUTER_Y2],
    [midX, OUTER_Y1, midX, OUTER_Y2],
  ];
  for (const d of dashLines) {
    drawDashedLine(ctx, d[0], d[1], d[2], d[3]);
  }

  // City blocks (between roads)
  const blockPad = 8;
  const blocks = [
    { bx: OUTER_X1 + roadW / 2 + blockPad, by: OUTER_Y1 + roadW / 2 + blockPad, bw: LEFT_ROAD_X - OUTER_X1 - roadW - blockPad * 2, bh: TOP_ROAD_Y - OUTER_Y1 - roadW - blockPad * 2, idx: 0 },
    { bx: LEFT_ROAD_X + roadW / 2 + blockPad, by: OUTER_Y1 + roadW / 2 + blockPad, bw: midX - LEFT_ROAD_X - roadW - blockPad * 2, bh: TOP_ROAD_Y - OUTER_Y1 - roadW - blockPad * 2, idx: 1 },
    { bx: midX + roadW / 2 + blockPad, by: OUTER_Y1 + roadW / 2 + blockPad, bw: RIGHT_ROAD_X - midX - roadW - blockPad * 2, bh: TOP_ROAD_Y - OUTER_Y1 - roadW - blockPad * 2, idx: 2 },
    { bx: RIGHT_ROAD_X + roadW / 2 + blockPad, by: OUTER_Y1 + roadW / 2 + blockPad, bw: OUTER_X2 - RIGHT_ROAD_X - roadW - blockPad * 2, bh: TOP_ROAD_Y - OUTER_Y1 - roadW - blockPad * 2, idx: 3 },

    { bx: OUTER_X1 + roadW / 2 + blockPad, by: TOP_ROAD_Y + roadW / 2 + blockPad, bw: LEFT_ROAD_X - OUTER_X1 - roadW - blockPad * 2, bh: midY - TOP_ROAD_Y - roadW - blockPad * 2, idx: 2 },
    { bx: LEFT_ROAD_X + roadW / 2 + blockPad, by: TOP_ROAD_Y + roadW / 2 + blockPad, bw: midX - LEFT_ROAD_X - roadW - blockPad * 2, bh: midY - TOP_ROAD_Y - roadW - blockPad * 2, idx: 0 },
    { bx: midX + roadW / 2 + blockPad, by: TOP_ROAD_Y + roadW / 2 + blockPad, bw: RIGHT_ROAD_X - midX - roadW - blockPad * 2, bh: midY - TOP_ROAD_Y - roadW - blockPad * 2, idx: 1 },
    { bx: RIGHT_ROAD_X + roadW / 2 + blockPad, by: TOP_ROAD_Y + roadW / 2 + blockPad, bw: OUTER_X2 - RIGHT_ROAD_X - roadW - blockPad * 2, bh: midY - TOP_ROAD_Y - roadW - blockPad * 2, idx: 3 },

    { bx: OUTER_X1 + roadW / 2 + blockPad, by: midY + roadW / 2 + blockPad, bw: LEFT_ROAD_X - OUTER_X1 - roadW - blockPad * 2, bh: BOTTOM_ROAD_Y - midY - roadW - blockPad * 2, idx: 1 },
    { bx: LEFT_ROAD_X + roadW / 2 + blockPad, by: midY + roadW / 2 + blockPad, bw: midX - LEFT_ROAD_X - roadW - blockPad * 2, bh: BOTTOM_ROAD_Y - midY - roadW - blockPad * 2, idx: 3 },
    { bx: midX + roadW / 2 + blockPad, by: midY + roadW / 2 + blockPad, bw: RIGHT_ROAD_X - midX - roadW - blockPad * 2, bh: BOTTOM_ROAD_Y - midY - roadW - blockPad * 2, idx: 0 },
    { bx: RIGHT_ROAD_X + roadW / 2 + blockPad, by: midY + roadW / 2 + blockPad, bw: OUTER_X2 - RIGHT_ROAD_X - roadW - blockPad * 2, bh: BOTTOM_ROAD_Y - midY - roadW - blockPad * 2, idx: 2 },

    { bx: OUTER_X1 + roadW / 2 + blockPad, by: BOTTOM_ROAD_Y + roadW / 2 + blockPad, bw: LEFT_ROAD_X - OUTER_X1 - roadW - blockPad * 2, bh: OUTER_Y2 - BOTTOM_ROAD_Y - roadW - blockPad * 2, idx: 3 },
    { bx: LEFT_ROAD_X + roadW / 2 + blockPad, by: BOTTOM_ROAD_Y + roadW / 2 + blockPad, bw: midX - LEFT_ROAD_X - roadW - blockPad * 2, bh: OUTER_Y2 - BOTTOM_ROAD_Y - roadW - blockPad * 2, idx: 1 },
    { bx: midX + roadW / 2 + blockPad, by: BOTTOM_ROAD_Y + roadW / 2 + blockPad, bw: RIGHT_ROAD_X - midX - roadW - blockPad * 2, bh: OUTER_Y2 - BOTTOM_ROAD_Y - roadW - blockPad * 2, idx: 2 },
    { bx: RIGHT_ROAD_X + roadW / 2 + blockPad, by: BOTTOM_ROAD_Y + roadW / 2 + blockPad, bw: OUTER_X2 - RIGHT_ROAD_X - roadW - blockPad * 2, bh: OUTER_Y2 - BOTTOM_ROAD_Y - roadW - blockPad * 2, idx: 0 },
  ];

  for (const b of blocks) {
    if (b.bw > 10 && b.bh > 10) {
      drawBlock(ctx, b.bx, b.by, b.bw, b.bh, b.idx);
    }
  }

  // Crosswalks at major intersections
  const crosswalkW = roadW - 4;
  const crosswalkH = 12;
  const intersections = [
    { x: LEFT_ROAD_X, y: TOP_ROAD_Y },
    { x: LEFT_ROAD_X, y: BOTTOM_ROAD_Y },
    { x: RIGHT_ROAD_X, y: TOP_ROAD_Y },
    { x: RIGHT_ROAD_X, y: BOTTOM_ROAD_Y },
    { x: midX, y: TOP_ROAD_Y },
    { x: midX, y: BOTTOM_ROAD_Y },
    { x: midX, y: midY },
    { x: LEFT_ROAD_X, y: midY },
    { x: RIGHT_ROAD_X, y: midY },
  ];
  for (const ix of intersections) {
    drawCrossWalk(ctx, ix.x - crosswalkW / 2, ix.y - roadW / 2 - crosswalkH, crosswalkW, crosswalkH);
    drawCrossWalk(ctx, ix.x - crosswalkW / 2, ix.y + roadW / 2, crosswalkW, crosswalkH);
    drawCrossWalk(ctx, ix.x - roadW / 2 - crosswalkH, ix.y - crosswalkW / 2, crosswalkH, crosswalkW);
    drawCrossWalk(ctx, ix.x + roadW / 2, ix.y - crosswalkW / 2, crosswalkH, crosswalkW);
  }
}

function drawTrafficLight(ctx: CanvasRenderingContext2D, tl: TrafficLight) {
  ctx.save();
  ctx.fillStyle = "#222";
  ctx.fillRect(tl.x - 5, tl.y - 10, 10, 20);
  const colors = { red: "#ff2200", yellow: "#ffcc00", green: "#00cc44" };
  ctx.beginPath();
  ctx.arc(tl.x, tl.y - 4, 4, 0, Math.PI * 2);
  ctx.fillStyle = tl.state === "red" ? colors.red : "#333";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(tl.x, tl.y + 4, 4, 0, Math.PI * 2);
  ctx.fillStyle = tl.state === "green" ? colors.green : tl.state === "yellow" ? colors.yellow : "#333";
  ctx.fill();
  ctx.restore();
}

function drawPerceptionArea(ctx: CanvasRenderingContext2D, v: Vehicle) {
  if (v.type !== "autonomous") return;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(v.x, v.y, v.perceptionRadius, v.perceptionRadius * 0.7, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(100, 200, 255, 0.12)";
  ctx.fill();
  ctx.strokeStyle = "rgba(100, 200, 255, 0.35)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function drawGroup(ctx: CanvasRenderingContext2D, g: AVGGroup) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(g.cx, g.cy, g.rx, g.ry, 0, 0, Math.PI * 2);
  ctx.strokeStyle = g.color;
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Group label
  ctx.font = "bold 13px 'Inter', sans-serif";
  ctx.fillStyle = g.color;
  ctx.fillText(g.label, g.cx - g.rx - 18, g.cy - 6);

  if (g.showJoin) {
    ctx.font = "italic 11px 'Inter', sans-serif";
    ctx.fillStyle = "#555";
    ctx.fillText("Join", g.joinX, g.joinY);
    // small arrow
    ctx.beginPath();
    ctx.moveTo(g.joinX + 24, g.joinY - 3);
    ctx.lineTo(g.joinX + 30, g.joinY - 3);
    ctx.strokeStyle = "#555";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(g.joinX + 28, g.joinY - 6);
    ctx.lineTo(g.joinX + 31, g.joinY - 3);
    ctx.lineTo(g.joinX + 28, g.joinY);
    ctx.fillStyle = "#555";
    ctx.fill();
  }
  ctx.restore();
}

function drawPerceptionArrow(ctx: CanvasRenderingContext2D, from: Vehicle, to: Vehicle, type: "req" | "contrib") {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.strokeStyle = type === "req" ? "rgba(220,50,50,0.55)" : "rgba(50,180,80,0.55)";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 4]);
  ctx.stroke();
  ctx.setLineDash([]);
  // arrowhead
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const ax = to.x - Math.cos(angle) * 10;
  const ay = to.y - Math.sin(angle) * 10;
  ctx.beginPath();
  ctx.moveTo(to.x, to.y);
  ctx.lineTo(ax - Math.sin(angle) * 4, ay + Math.cos(angle) * 4);
  ctx.lineTo(ax + Math.sin(angle) * 4, ay - Math.cos(angle) * 4);
  ctx.closePath();
  ctx.fillStyle = type === "req" ? "rgba(220,50,50,0.7)" : "rgba(50,180,80,0.7)";
  ctx.fill();
  ctx.restore();
}

function drawVehicle(ctx: CanvasRenderingContext2D, v: Vehicle, selected: boolean) {
  ctx.save();
  ctx.translate(v.x, v.y);
  ctx.rotate(v.angle);

  const w = 16;
  const h = 26;

  // Shadow
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.fillRect(-w / 2 + 2, -h / 2 + 2, w, h);

  // Body
  ctx.fillStyle = v.type === "autonomous" ? "#1a6fba" : "#555";
  ctx.strokeStyle = v.type === "autonomous" ? "#0a4f8a" : "#333";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 3);
  ctx.fill();
  ctx.stroke();

  // Roof
  ctx.fillStyle = v.type === "autonomous" ? "#3a9fe8" : "#888";
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 2, -h / 2 + 4, w - 4, h * 0.45, 2);
  ctx.fill();

  // Sensor dome for autonomous
  if (v.type === "autonomous") {
    ctx.fillStyle = "#7fd4ff";
    ctx.beginPath();
    ctx.arc(0, -h / 2 + 6, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Headlights
  ctx.fillStyle = "#ffffaa";
  ctx.fillRect(-w / 2 + 2, -h / 2, 4, 3);
  ctx.fillRect(w / 2 - 6, -h / 2, 4, 3);

  // Taillights
  ctx.fillStyle = "#ff4444";
  ctx.fillRect(-w / 2 + 2, h / 2 - 3, 4, 3);
  ctx.fillRect(w / 2 - 6, h / 2 - 3, 4, 3);

  if (selected) {
    ctx.strokeStyle = "#FFD700";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-w / 2 - 3, -h / 2 - 3, w + 6, h + 6, 5);
    ctx.stroke();
  }

  ctx.restore();
}

function drawWaypoint(ctx: CanvasRenderingContext2D, num: number, x: number, y: number) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, 12, 0, Math.PI * 2);
  ctx.fillStyle = "#f5a623";
  ctx.fill();
  ctx.strokeStyle = "#c8851a";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.font = "bold 11px 'Inter', sans-serif";
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(num), x, y);
  ctx.restore();
}

function drawWarningSign(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y - 10);
  ctx.lineTo(x + 9, y + 5);
  ctx.lineTo(x - 9, y + 5);
  ctx.closePath();
  ctx.fillStyle = "#f5a623";
  ctx.fill();
  ctx.strokeStyle = "#c8851a";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = "#000";
  ctx.font = "bold 9px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("!", x, y + 1);
  ctx.restore();
}

function drawGPSIndicator(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(30,144,255,0.18)";
  ctx.fill();
  ctx.strokeStyle = "rgba(30,144,255,0.7)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 3, 0, Math.PI * 2);
  ctx.fillStyle = "#1e90ff";
  ctx.fill();
  ctx.restore();
}

export function renderFrame(ctx: CanvasRenderingContext2D, state: SimulationState) {
  ctx.clearRect(0, 0, canvasW, canvasH);

  drawCityMap(ctx);

  // Perception areas (behind vehicles)
  for (const v of state.vehicles) {
    drawPerceptionArea(ctx, v);
  }

  // Perception arrows between nearby autonomous vehicles
  const avs = state.vehicles.filter((v) => v.type === "autonomous");
  for (let i = 0; i < avs.length; i++) {
    for (let j = i + 1; j < avs.length; j++) {
      const a = avs[i];
      const b = avs[j];
      const d = Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
      if (d < 90 && d > 5) {
        drawPerceptionArrow(ctx, a, b, i % 2 === 0 ? "req" : "contrib");
      }
    }
  }

  // Groups
  for (const g of state.groups) {
    drawGroup(ctx, g);
  }

  // Traffic lights
  for (const tl of state.trafficLights) {
    drawTrafficLight(ctx, tl);
  }

  // Waypoint numbers
  drawWaypoint(ctx, 1, 390, 700);
  drawWaypoint(ctx, 2, 620, 430);
  drawWaypoint(ctx, 4, 390, 110);

  // Warning signs
  drawWarningSign(ctx, 120, 390);
  drawWarningSign(ctx, 430, 660);
  drawWarningSign(ctx, 610, 200);

  // GPS indicator
  drawGPSIndicator(ctx, 65, 680);

  // Vehicles
  for (const v of state.vehicles) {
    drawVehicle(ctx, v, state.selectedVehicleId === v.id);
  }

  // Scan animation
  const pulse = (Date.now() % 2000) / 2000;
  const vi = state.vehicles.find((v) => v.id === "v1");
  if (vi) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(vi.x, vi.y, 20 + pulse * 35, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(100,200,255,${0.5 - pulse * 0.5})`;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }
}
