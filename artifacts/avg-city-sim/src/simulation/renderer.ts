import type { SimulationState, Vehicle, AVGGroup, TrafficLight, CPLink, JoinEvent } from "./types";
import { GRID } from "./engine";

const { midX, midY, roadW, canvasW, canvasH } = GRID;

const LEFT_X = 200, RIGHT_X = 580, TOP_Y = 200, BOT_Y = 580;
const OX1 = 60, OX2 = 720, OY1 = 60, OY2 = 720;

// ── City map ───────────────────────────────────────────────────────────────
function drawRoad(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  ctx.save();
  ctx.strokeStyle = "#9aabb8";
  ctx.lineWidth = roadW;
  ctx.lineCap = "square";
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function drawDash(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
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
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  const stripes = 5;
  if (w > h) {
    const sw = w / (stripes * 2 - 1);
    for (let i = 0; i < stripes; i++) ctx.fillRect(x + i * sw * 2, y, sw, h);
  } else {
    const sw = h / (stripes * 2 - 1);
    for (let i = 0; i < stripes; i++) ctx.fillRect(x, y + i * sw * 2, w, sw);
  }
  ctx.restore();
}

function drawBuilding(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, shade: number) {
  ctx.save();
  const base = `hsl(${30 + shade * 10}, ${10 + shade * 5}%, ${68 + shade * 5}%)`;
  ctx.fillStyle = base;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = `hsl(${30 + shade * 10}, ${10 + shade * 5}%, ${55 + shade * 3}%)`;
  ctx.fillRect(x, y, w, 7);
  ctx.strokeStyle = "rgba(0,0,0,0.12)";
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = "rgba(170,215,255,0.35)";
  const cols = Math.max(1, Math.floor(w / 16));
  const rows = Math.max(1, Math.floor(h / 16));
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      ctx.fillRect(x + 3 + c * 16, y + 10 + r * 16, 9, 8);
  ctx.restore();
}

function drawTree(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.save();
  ctx.fillStyle = "#5a3a28";
  ctx.fillRect(x - 2, y, 4, r * 0.5);
  const shades = ["#2a7a2a", "#349a34", "#3dbb3d"];
  for (let i = 0; i < shades.length; i++) {
    ctx.beginPath();
    ctx.arc(x + (i - 1) * r * 0.35, y - r * 0.1, r * (0.65 + i * 0.12), 0, Math.PI * 2);
    ctx.fillStyle = shades[i];
    ctx.fill();
  }
  ctx.restore();
}

function drawBlock(ctx: CanvasRenderingContext2D, bx: number, by: number, bw: number, bh: number, idx: number) {
  if (bw < 12 || bh < 12) return;
  ctx.save();
  ctx.fillStyle = "#6abe45";
  ctx.fillRect(bx, by, bw, bh);
  ctx.restore();

  const configs = [
    [{ x: 0.05, y: 0.05, w: 0.55, h: 0.52 }, { x: 0.05, y: 0.62, w: 0.35, h: 0.32 }, { x: 0.5, y: 0.12, w: 0.4, h: 0.35 }],
    [{ x: 0.12, y: 0.06, w: 0.6, h: 0.5 }, { x: 0.08, y: 0.64, w: 0.4, h: 0.28 }, { x: 0.54, y: 0.58, w: 0.35, h: 0.35 }],
    [{ x: 0.05, y: 0.06, w: 0.48, h: 0.55 }, { x: 0.58, y: 0.1, w: 0.36, h: 0.6 }, { x: 0.1, y: 0.68, w: 0.4, h: 0.26 }],
    [{ x: 0.06, y: 0.06, w: 0.5, h: 0.5 }, { x: 0.12, y: 0.62, w: 0.7, h: 0.32 }, { x: 0.6, y: 0.06, w: 0.32, h: 0.5 }],
  ];
  const cfg = configs[idx % configs.length];
  cfg.forEach((b, si) => {
    const bxr = bx + b.x * bw, byr = by + b.y * bh;
    const bwr = b.w * bw, bhr = b.h * bh;
    if (bwr > 8 && bhr > 8) drawBuilding(ctx, bxr, byr, bwr, bhr, si);
  });

  const trees = [
    { fx: 0.82, fy: 0.15 }, { fx: 0.15, fy: 0.82 }, { fx: 0.78, fy: 0.76 },
  ];
  trees.forEach((t) => drawTree(ctx, bx + t.fx * bw, by + t.fy * bh, 11));
}

function drawCityMap(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = "#78a84a";
  ctx.fillRect(0, 0, canvasW, canvasH);

  const roads: [number, number, number, number][] = [
    [OX1, OY1, OX2, OY1], [OX1, OY2, OX2, OY2],
    [OX1, OY1, OX1, OY2], [OX2, OY1, OX2, OY2],
    [OX1, TOP_Y, OX2, TOP_Y], [OX1, BOT_Y, OX2, BOT_Y],
    [OX1, midY, OX2, midY],
    [LEFT_X, OY1, LEFT_X, OY2], [RIGHT_X, OY1, RIGHT_X, OY2],
    [midX, OY1, midX, OY2],
  ];
  roads.forEach((r) => drawRoad(ctx, r[0], r[1], r[2], r[3]));

  const dashes: [number, number, number, number][] = [
    [OX1, TOP_Y, OX2, TOP_Y], [OX1, BOT_Y, OX2, BOT_Y], [OX1, midY, OX2, midY],
    [LEFT_X, OY1, LEFT_X, OY2], [RIGHT_X, OY1, RIGHT_X, OY2], [midX, OY1, midX, OY2],
  ];
  dashes.forEach((d) => drawDash(ctx, d[0], d[1], d[2], d[3]));

  const p = 8, h = roadW / 2;
  const xs = [OX1 + h, LEFT_X - h, LEFT_X + h, midX - h, midX + h, RIGHT_X - h, RIGHT_X + h, OX2 - h];
  const ys = [OY1 + h, TOP_Y - h, TOP_Y + h, midY - h, midY + h, BOT_Y - h, BOT_Y + h, OY2 - h];

  let idx = 0;
  for (let yi = 0; yi < ys.length - 1; yi++) {
    for (let xi = 0; xi < xs.length - 1; xi++) {
      const bx = xs[xi] + p, by = ys[yi] + p;
      const bw = xs[xi + 1] - xs[xi] - p * 2;
      const bh = ys[yi + 1] - ys[yi] - p * 2;
      drawBlock(ctx, bx, by, bw, bh, idx++);
    }
  }

  const cw = roadW - 6, ch = 10;
  const ixs = [LEFT_X, midX, RIGHT_X];
  const iys = [TOP_Y, midY, BOT_Y];
  for (const ix of ixs) {
    for (const iy of iys) {
      drawCrossWalk(ctx, ix - cw / 2, iy - h - ch, cw, ch);
      drawCrossWalk(ctx, ix - cw / 2, iy + h, cw, ch);
      drawCrossWalk(ctx, ix - h - ch, iy - cw / 2, ch, cw);
      drawCrossWalk(ctx, ix + h, iy - cw / 2, ch, cw);
    }
  }
}

// ── Perception grid (green/red/yellow cells) ───────────────────────────────
function drawPerceptionGrid(ctx: CanvasRenderingContext2D, v: Vehicle, others: Vehicle[]) {
  if (v.type !== "autonomous") return;
  const R = v.perceptionRadius;
  const gridSide = R / 7;

  ctx.save();
  for (let i = -7; i <= 7; i++) {
    for (let j = -7; j <= 7; j++) {
      const cx = v.x + i * gridSide;
      const cy = v.y + j * gridSide;
      const d = Math.sqrt((cx - v.x) ** 2 + (cy - v.y) ** 2);
      if (d > R) continue;

      let occluded = false;
      for (const o of others) {
        if (o.id === v.id) continue;
        const od = Math.sqrt((o.x - cx) ** 2 + (o.y - cy) ** 2);
        if (od < 18) { occluded = true; break; }
      }

      // Color: green=clear, red=occupied, yellow=uncertain
      const isNearBoundary = Math.abs(d - R) < gridSide;
      if (occluded) {
        ctx.fillStyle = "rgba(220,50,50,0.18)";
      } else if (isNearBoundary) {
        ctx.fillStyle = "rgba(255,200,0,0.12)";
      } else {
        ctx.fillStyle = "rgba(0,200,80,0.08)";
      }
      ctx.fillRect(cx - gridSide / 2, cy - gridSide / 2, gridSide - 0.5, gridSide - 0.5);
    }
  }
  ctx.restore();
}

// ── Pre-perception area (circle ahead of vehicle based on speed) ───────────
function drawPrePerceptionArea(ctx: CanvasRenderingContext2D, v: Vehicle) {
  if (v.type !== "autonomous") return;
  const vel = v.telemetry.velocity / 3.6;
  const brakingTime = v.telemetry.velocity / (9.8 * 0.7 * 3.6);
  const preR = vel * brakingTime * 0.45;
  if (preR < 5) return;

  const aheadX = v.x + Math.cos(v.angle) * preR * 0.6;
  const aheadY = v.y + Math.sin(v.angle) * preR * 0.6;

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(aheadX, aheadY, Math.max(preR * 0.8, 18), Math.max(preR * 0.5, 12), v.angle, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(100,200,255,0.13)";
  ctx.fill();
  ctx.strokeStyle = "rgba(100,200,255,0.4)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

// ── CP arrows (perception requirement = red dashed, contribution = green dashed) ──
function drawCPLink(ctx: CanvasRenderingContext2D, link: CPLink, vehicles: Vehicle[]) {
  const from = vehicles.find((v) => v.id === link.fromId);
  const to = vehicles.find((v) => v.id === link.toId);
  if (!from || !to) return;
  if (link.chi === 0) return; // link broken — don't draw

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.strokeStyle =
    link.type === "req"
      ? "rgba(220,50,50,0.6)"
      : "rgba(50,185,80,0.6)";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 4]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Arrowhead at target
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const ax = to.x - Math.cos(angle) * 12;
  const ay = to.y - Math.sin(angle) * 12;
  ctx.beginPath();
  ctx.moveTo(to.x, to.y);
  ctx.lineTo(ax - Math.sin(angle) * 5, ay + Math.cos(angle) * 5);
  ctx.lineTo(ax + Math.sin(angle) * 5, ay - Math.cos(angle) * 5);
  ctx.closePath();
  ctx.fillStyle = link.type === "req" ? "rgba(220,50,50,0.8)" : "rgba(50,185,80,0.8)";
  ctx.fill();
  ctx.restore();
}

// ── AVG Group ellipse ──────────────────────────────────────────────────────
function drawGroup(ctx: CanvasRenderingContext2D, g: AVGGroup, tick: number) {
  ctx.save();

  // Dashed ellipse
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
  ctx.fillText(g.label, g.cx - g.rx - 22, g.cy - 4);

  // Join annotation
  if (g.showJoin) {
    const jx = g.cx - 20;
    const jy = g.cy - g.ry - 10;
    ctx.font = "italic 11px 'Inter', sans-serif";
    ctx.fillStyle = "#444";
    ctx.fillText("Join", jx, jy);
    // Curved arrow suggesting JR
    ctx.beginPath();
    ctx.moveTo(jx + 26, jy - 3);
    ctx.bezierCurveTo(jx + 38, jy - 10, jx + 50, jy - 5, jx + 46, jy + 3);
    ctx.strokeStyle = "#555";
    ctx.lineWidth = 1;
    ctx.stroke();
    // arrowhead
    ctx.beginPath();
    ctx.moveTo(jx + 44, jy + 6);
    ctx.lineTo(jx + 48, jy + 2);
    ctx.lineTo(jx + 50, jy + 7);
    ctx.fillStyle = "#555";
    ctx.fill();
  }
  ctx.restore();
}

// ── Join event overlays ────────────────────────────────────────────────────
function drawJoinEvents(ctx: CanvasRenderingContext2D, events: JoinEvent[], vehicles: Vehicle[], groups: AVGGroup[]) {
  for (const e of events) {
    if (e.state === "none") continue;
    const v = vehicles.find((x) => x.id === e.vehicleId);
    const g = groups.find((x) => x.id === e.groupId);
    if (!v || !g) continue;

    ctx.save();
    const label = e.state === "request" ? "JR →" : e.accepted ? "✓ Agree" : "✗ Refuse";
    const color = e.state === "request" ? "#f59e0b" : e.accepted ? "#22c55e" : "#ef4444";

    ctx.font = "bold 10px 'Inter', sans-serif";
    ctx.fillStyle = color;
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 3;
    ctx.strokeText(label, v.x + 14, v.y - 14);
    ctx.fillText(label, v.x + 14, v.y - 14);

    // Line from vehicle to group
    ctx.beginPath();
    ctx.moveTo(v.x, v.y);
    ctx.lineTo(g.cx, g.cy);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
}

// ── Traffic light ──────────────────────────────────────────────────────────
function drawTrafficLight(ctx: CanvasRenderingContext2D, tl: TrafficLight) {
  ctx.save();
  ctx.fillStyle = "#1a1a1a";
  ctx.fillRect(tl.x - 5, tl.y - 12, 10, 22);
  ctx.beginPath();
  ctx.arc(tl.x, tl.y - 6, 4, 0, Math.PI * 2);
  ctx.fillStyle = tl.state === "red" ? "#ff2200" : "#330000";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(tl.x, tl.y + 4, 4, 0, Math.PI * 2);
  ctx.fillStyle =
    tl.state === "green" ? "#00cc44" : tl.state === "yellow" ? "#ffcc00" : "#004400";
  ctx.fill();
  ctx.restore();
}

// ── Vehicle ────────────────────────────────────────────────────────────────
function drawVehicle(ctx: CanvasRenderingContext2D, v: Vehicle, selected: boolean) {
  ctx.save();
  ctx.translate(v.x, v.y);
  ctx.rotate(v.angle + Math.PI / 2);

  const w = 14, h = 24;

  // Shadow
  ctx.fillStyle = "rgba(0,0,0,0.15)";
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 2, -h / 2 + 2, w, h, 3);
  ctx.fill();

  // Body
  ctx.fillStyle = v.type === "autonomous" ? "#1565c0" : "#555";
  ctx.strokeStyle = v.type === "autonomous" ? "#0d47a1" : "#333";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 3);
  ctx.fill();
  ctx.stroke();

  // Roof / cabin
  ctx.fillStyle = v.type === "autonomous" ? "#42a5f5" : "#888";
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 2, -h / 2 + 4, w - 4, h * 0.42, 2);
  ctx.fill();

  // LiDAR dome for AVs
  if (v.type === "autonomous") {
    ctx.beginPath();
    ctx.arc(0, -h / 2 + 5, 4, 0, Math.PI * 2);
    ctx.fillStyle = "#90caf9";
    ctx.fill();
    // spinning sensor line
    const angle = (Date.now() * 0.004) % (Math.PI * 2);
    ctx.beginPath();
    ctx.moveTo(0, -h / 2 + 5);
    ctx.lineTo(Math.cos(angle) * 4, -h / 2 + 5 + Math.sin(angle) * 4);
    ctx.strokeStyle = "#00e5ff";
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Headlights
  ctx.fillStyle = "#ffffaa";
  ctx.fillRect(-w / 2 + 1, -h / 2, 4, 3);
  ctx.fillRect(w / 2 - 5, -h / 2, 4, 3);

  // Taillights
  ctx.fillStyle = "#ff4444";
  ctx.fillRect(-w / 2 + 1, h / 2 - 3, 4, 3);
  ctx.fillRect(w / 2 - 5, h / 2 - 3, 4, 3);

  // Selection ring
  if (selected) {
    ctx.strokeStyle = "#ffd700";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8, 5);
    ctx.stroke();
  }

  ctx.restore();

  // Vehicle ID label
  ctx.save();
  ctx.font = "8px 'Inter', sans-serif";
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.textAlign = "center";
  ctx.fillText(v.id, v.x, v.y + 20);
  ctx.restore();
}

// ── Waypoint marker ────────────────────────────────────────────────────────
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
  ctx.textBaseline = "alphabetic";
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
  ctx.textBaseline = "alphabetic";
  ctx.restore();
}

// ── Pulse scan around selected vehicle ─────────────────────────────────────
function drawScanPulse(ctx: CanvasRenderingContext2D, v: Vehicle, tick: number) {
  const pulse = (tick % 60) / 60;
  ctx.save();
  ctx.beginPath();
  ctx.arc(v.x, v.y, 20 + pulse * 40, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(100,220,255,${0.5 - pulse * 0.5})`;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

// ── Main render ────────────────────────────────────────────────────────────
export function renderFrame(ctx: CanvasRenderingContext2D, state: SimulationState) {
  ctx.clearRect(0, 0, canvasW, canvasH);

  drawCityMap(ctx);

  // Perception grids (green/red/yellow cells)
  for (const v of state.vehicles) {
    drawPerceptionGrid(ctx, v, state.vehicles);
  }

  // Pre-perception areas (circles ahead of each AV)
  for (const v of state.vehicles) {
    drawPrePerceptionArea(ctx, v);
  }

  // CP links (perception requirement/contribution arrows)
  for (const link of state.cpLinks) {
    drawCPLink(ctx, link, state.vehicles);
  }

  // AVG group ellipses
  for (const g of state.groups) {
    drawGroup(ctx, g, state.tick);
  }

  // Join Request events
  drawJoinEvents(ctx, state.joinEvents, state.vehicles, state.groups);

  // Traffic lights
  for (const tl of state.trafficLights) {
    drawTrafficLight(ctx, tl);
  }

  // Waypoints 1, 2, 4 (as in paper Fig.1)
  drawWaypoint(ctx, 1, 390, 700);
  drawWaypoint(ctx, 2, 650, 430);
  drawWaypoint(ctx, 4, 390, 100);

  // Warning signs (interference indicators)
  drawWarningSign(ctx, 118, 390);
  drawWarningSign(ctx, 430, 668);
  drawWarningSign(ctx, 615, 198);

  // Vehicles
  for (const v of state.vehicles) {
    drawVehicle(ctx, v, state.selectedVehicleId === v.id);
  }

  // Scan pulse on autonomous vehicles
  for (const v of state.vehicles) {
    if (v.type === "autonomous") {
      drawScanPulse(ctx, v, state.tick);
    }
  }

  // Edge node label for main reference vehicle
  const vi = state.vehicles.find((v) => v.id === "v1");
  if (vi) {
    ctx.save();
    ctx.font = "italic bold 11px 'Inter', sans-serif";
    ctx.fillStyle = "#1565c0";
    ctx.fillText("vᵢ", vi.x - 22, vi.y + 5);
    ctx.restore();
  }
}
