import type {
  SimulationState, Vehicle, AVGGroup, TrafficLight,
  CPLink, JoinEvent, Pedestrian, DangerBroadcast,
} from "./types";
import { GRID } from "./engine";

const { midX, midY, roadW, canvasW, canvasH } = GRID;
const LEFT_X = 200, RIGHT_X = 580, TOP_Y = 200, BOT_Y = 580;
const OX1 = 60, OX2 = 720, OY1 = 60, OY2 = 720;

// ── City map ───────────────────────────────────────────────────────────────
function drawRoad(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  ctx.save(); ctx.strokeStyle = "#9aabb8"; ctx.lineWidth = roadW; ctx.lineCap = "square";
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.restore();
}

function drawDash(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  ctx.save(); ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 1.5; ctx.setLineDash([10, 10]);
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
}

function drawCrossWalk(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.save(); ctx.fillStyle = "rgba(255,255,255,0.6)";
  const stripes = 5;
  if (w > h) { const sw = w / (stripes * 2 - 1); for (let i = 0; i < stripes; i++) ctx.fillRect(x + i * sw * 2, y, sw, h); }
  else { const sw = h / (stripes * 2 - 1); for (let i = 0; i < stripes; i++) ctx.fillRect(x, y + i * sw * 2, w, sw); }
  ctx.restore();
}

function drawBuilding(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, shade: number) {
  ctx.save();
  ctx.fillStyle = `hsl(${30 + shade * 10}, ${10 + shade * 5}%, ${68 + shade * 5}%)`; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = `hsl(${30 + shade * 10}, ${10 + shade * 5}%, ${55 + shade * 3}%)`; ctx.fillRect(x, y, w, 7);
  ctx.strokeStyle = "rgba(0,0,0,0.12)"; ctx.lineWidth = 1; ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = "rgba(170,215,255,0.35)";
  for (let r = 0; r < Math.max(1, Math.floor(h / 16)); r++)
    for (let c = 0; c < Math.max(1, Math.floor(w / 16)); c++)
      ctx.fillRect(x + 3 + c * 16, y + 10 + r * 16, 9, 8);
  ctx.restore();
}

function drawTree(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.save(); ctx.fillStyle = "#5a3a28"; ctx.fillRect(x - 2, y, 4, r * 0.5);
  for (const [i, c] of ["#2a7a2a", "#349a34", "#3dbb3d"].entries()) {
    ctx.beginPath(); ctx.arc(x + (i - 1) * r * 0.35, y - r * 0.1, r * (0.65 + i * 0.12), 0, Math.PI * 2);
    ctx.fillStyle = c; ctx.fill();
  }
  ctx.restore();
}

function drawBlock(ctx: CanvasRenderingContext2D, bx: number, by: number, bw: number, bh: number, idx: number) {
  if (bw < 12 || bh < 12) return;
  ctx.save(); ctx.fillStyle = "#6abe45"; ctx.fillRect(bx, by, bw, bh); ctx.restore();
  const configs = [
    [{ x: 0.05, y: 0.05, w: 0.55, h: 0.52 }, { x: 0.05, y: 0.62, w: 0.35, h: 0.32 }, { x: 0.5, y: 0.12, w: 0.4, h: 0.35 }],
    [{ x: 0.12, y: 0.06, w: 0.6,  h: 0.5  }, { x: 0.08, y: 0.64, w: 0.4, h: 0.28 }, { x: 0.54, y: 0.58, w: 0.35, h: 0.35 }],
    [{ x: 0.05, y: 0.06, w: 0.48, h: 0.55 }, { x: 0.58, y: 0.1,  w: 0.36, h: 0.6 }, { x: 0.1,  y: 0.68, w: 0.4, h: 0.26 }],
    [{ x: 0.06, y: 0.06, w: 0.5,  h: 0.5  }, { x: 0.12, y: 0.62, w: 0.7, h: 0.32 }, { x: 0.6,  y: 0.06, w: 0.32, h: 0.5 }],
  ];
  configs[idx % configs.length].forEach((b, si) => {
    const bxr = bx + b.x * bw, byr = by + b.y * bh, bwr = b.w * bw, bhr = b.h * bh;
    if (bwr > 8 && bhr > 8) drawBuilding(ctx, bxr, byr, bwr, bhr, si);
  });
  [{ fx: 0.82, fy: 0.15 }, { fx: 0.15, fy: 0.82 }, { fx: 0.78, fy: 0.76 }]
    .forEach((t) => drawTree(ctx, bx + t.fx * bw, by + t.fy * bh, 11));
}

function drawCityMap(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = "#78a84a"; ctx.fillRect(0, 0, canvasW, canvasH);
  ([
    [OX1,OY1,OX2,OY1],[OX1,OY2,OX2,OY2],[OX1,OY1,OX1,OY2],[OX2,OY1,OX2,OY2],
    [OX1,TOP_Y,OX2,TOP_Y],[OX1,BOT_Y,OX2,BOT_Y],[OX1,midY,OX2,midY],
    [LEFT_X,OY1,LEFT_X,OY2],[RIGHT_X,OY1,RIGHT_X,OY2],[midX,OY1,midX,OY2],
  ] as [number,number,number,number][]).forEach((r) => drawRoad(ctx,r[0],r[1],r[2],r[3]));
  ([
    [OX1,TOP_Y,OX2,TOP_Y],[OX1,BOT_Y,OX2,BOT_Y],[OX1,midY,OX2,midY],
    [LEFT_X,OY1,LEFT_X,OY2],[RIGHT_X,OY1,RIGHT_X,OY2],[midX,OY1,midX,OY2],
  ] as [number,number,number,number][]).forEach((d) => drawDash(ctx,d[0],d[1],d[2],d[3]));
  const p = 8, h = roadW / 2;
  const xs = [OX1+h,LEFT_X-h,LEFT_X+h,midX-h,midX+h,RIGHT_X-h,RIGHT_X+h,OX2-h];
  const ys = [OY1+h,TOP_Y-h,TOP_Y+h,midY-h,midY+h,BOT_Y-h,BOT_Y+h,OY2-h];
  let idx = 0;
  for (let yi = 0; yi < ys.length - 1; yi++)
    for (let xi = 0; xi < xs.length - 1; xi++)
      drawBlock(ctx, xs[xi]+p, ys[yi]+p, xs[xi+1]-xs[xi]-p*2, ys[yi+1]-ys[yi]-p*2, idx++);
  const cw = roadW - 6, ch = 10;
  for (const ix of [LEFT_X, midX, RIGHT_X])
    for (const iy of [TOP_Y, midY, BOT_Y]) {
      drawCrossWalk(ctx, ix-cw/2, iy-h-ch, cw, ch); drawCrossWalk(ctx, ix-cw/2, iy+h, cw, ch);
      drawCrossWalk(ctx, ix-h-ch, iy-cw/2, ch, cw); drawCrossWalk(ctx, ix+h, iy-cw/2, ch, cw);
    }
}

// ── Perception grid ────────────────────────────────────────────────────────
function drawPerceptionGrid(ctx: CanvasRenderingContext2D, v: Vehicle, others: Vehicle[]) {
  if (v.type !== "autonomous") return;
  const R = v.perceptionRadius, gs = R / 7;
  ctx.save();
  for (let i = -7; i <= 7; i++)
    for (let j = -7; j <= 7; j++) {
      const cx = v.x + i * gs, cy = v.y + j * gs;
      const d = Math.sqrt((cx - v.x) ** 2 + (cy - v.y) ** 2);
      if (d > R) continue;
      const occ = others.some((o) => o.id !== v.id && Math.sqrt((o.x-cx)**2+(o.y-cy)**2) < 18);
      ctx.fillStyle = occ ? "rgba(220,50,50,0.18)" : Math.abs(d - R) < gs ? "rgba(255,200,0,0.12)" : "rgba(0,200,80,0.08)";
      ctx.fillRect(cx - gs/2, cy - gs/2, gs - 0.5, gs - 0.5);
    }
  ctx.restore();
}

// ── Pre-perception area ────────────────────────────────────────────────────
function drawPrePerceptionArea(ctx: CanvasRenderingContext2D, v: Vehicle) {
  if (v.type !== "autonomous") return;
  const vel = v.telemetry.velocity / 3.6;
  const bt  = v.telemetry.velocity / (9.8 * 0.7 * 3.6);
  const preR = vel * bt * 0.45;
  if (preR < 5) return;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(v.x + Math.cos(v.angle) * preR * 0.6, v.y + Math.sin(v.angle) * preR * 0.6,
    Math.max(preR * 0.8, 18), Math.max(preR * 0.5, 12), v.angle, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(100,200,255,0.13)"; ctx.fill();
  ctx.strokeStyle = "rgba(100,200,255,0.4)"; ctx.lineWidth = 1; ctx.stroke();
  ctx.restore();
}

// ── CP links ───────────────────────────────────────────────────────────────
function drawCPLink(ctx: CanvasRenderingContext2D, link: CPLink, vehicles: Vehicle[]) {
  const from = vehicles.find((v) => v.id === link.fromId);
  const to   = vehicles.find((v) => v.id === link.toId);
  if (!from || !to || link.chi === 0) return;
  ctx.save();
  ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y);
  ctx.strokeStyle = link.type === "req" ? "rgba(220,50,50,0.6)" : "rgba(50,185,80,0.6)";
  ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]); ctx.stroke(); ctx.setLineDash([]);
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const ax = to.x - Math.cos(angle) * 12, ay = to.y - Math.sin(angle) * 12;
  ctx.beginPath(); ctx.moveTo(to.x, to.y);
  ctx.lineTo(ax - Math.sin(angle) * 5, ay + Math.cos(angle) * 5);
  ctx.lineTo(ax + Math.sin(angle) * 5, ay - Math.cos(angle) * 5);
  ctx.closePath();
  ctx.fillStyle = link.type === "req" ? "rgba(220,50,50,0.8)" : "rgba(50,185,80,0.8)"; ctx.fill();
  ctx.restore();
}

// ── Convoy links ───────────────────────────────────────────────────────────
function drawConvoyLinks(ctx: CanvasRenderingContext2D, vehicles: Vehicle[], groups: AVGGroup[]) {
  ctx.save();
  for (const g of groups) {
    const members = vehicles.filter((v) => g.vehicleIds.includes(v.id));
    for (let i = 0; i < members.length - 1; i++) {
      const a = members[i], b = members[i + 1];
      if (Math.sqrt((a.x-b.x)**2+(a.y-b.y)**2) > 120) continue;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = "rgba(255,200,50,0.35)"; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
      ctx.stroke(); ctx.setLineDash([]);
    }
  }
  ctx.restore();
}

// ── AVG Group ellipse ──────────────────────────────────────────────────────
function drawGroup(ctx: CanvasRenderingContext2D, g: AVGGroup) {
  ctx.save();
  ctx.beginPath(); ctx.ellipse(g.cx, g.cy, g.rx, g.ry, 0, 0, Math.PI * 2);
  ctx.strokeStyle = g.color; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.stroke(); ctx.setLineDash([]);
  ctx.font = "bold 13px 'Inter', sans-serif"; ctx.fillStyle = g.color;
  ctx.fillText(g.label, g.cx - g.rx - 22, g.cy - 4);
  if (g.showJoin) {
    const jx = g.cx - 20, jy = g.cy - g.ry - 10;
    ctx.font = "italic 11px 'Inter', sans-serif"; ctx.fillStyle = "#444"; ctx.fillText("Join", jx, jy);
    ctx.beginPath(); ctx.moveTo(jx+26, jy-3); ctx.bezierCurveTo(jx+38, jy-10, jx+50, jy-5, jx+46, jy+3);
    ctx.strokeStyle = "#555"; ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(jx+44, jy+6); ctx.lineTo(jx+48, jy+2); ctx.lineTo(jx+50, jy+7);
    ctx.fillStyle = "#555"; ctx.fill();
  }
  ctx.restore();
}

// ── Join events ────────────────────────────────────────────────────────────
function drawJoinEvents(ctx: CanvasRenderingContext2D, events: JoinEvent[], vehicles: Vehicle[], groups: AVGGroup[]) {
  for (const e of events) {
    if (e.state === "none") continue;
    const v = vehicles.find((x) => x.id === e.vehicleId), g = groups.find((x) => x.id === e.groupId);
    if (!v || !g) continue;
    ctx.save();
    const label = e.state === "request" ? "JR →" : e.accepted ? "✓ Agree" : "✗ Refuse";
    const color = e.state === "request" ? "#f59e0b" : e.accepted ? "#22c55e" : "#ef4444";
    ctx.font = "bold 10px 'Inter', sans-serif"; ctx.fillStyle = color; ctx.strokeStyle = "#fff"; ctx.lineWidth = 3;
    ctx.strokeText(label, v.x + 14, v.y - 14); ctx.fillText(label, v.x + 14, v.y - 14);
    ctx.beginPath(); ctx.moveTo(v.x, v.y); ctx.lineTo(g.cx, g.cy);
    ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.setLineDash([4, 4]); ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
  }
}

// ── Traffic light ──────────────────────────────────────────────────────────
function drawTrafficLight(ctx: CanvasRenderingContext2D, tl: TrafficLight) {
  ctx.save();
  ctx.fillStyle = "#1a1a1a"; ctx.fillRect(tl.x - 5, tl.y - 12, 10, 22);
  ctx.beginPath(); ctx.arc(tl.x, tl.y - 6, 4, 0, Math.PI*2);
  ctx.fillStyle = tl.state === "red" ? "#ff2200" : "#330000"; ctx.fill();
  ctx.beginPath(); ctx.arc(tl.x, tl.y + 4, 4, 0, Math.PI*2);
  ctx.fillStyle = tl.state === "green" ? "#00cc44" : tl.state === "yellow" ? "#ffcc00" : "#004400"; ctx.fill();
  ctx.restore();
}

// ── Pedestrian ─────────────────────────────────────────────────────────────
function drawPedestrian(ctx: CanvasRenderingContext2D, p: Pedestrian, tick: number) {
  if (p.phase === "done") return;
  ctx.save(); ctx.translate(p.x, p.y);
  const bob = p.phase === "crossing" ? Math.sin(tick * 0.35) * 1.5 : 0;
  ctx.fillStyle = p.color; ctx.beginPath(); ctx.roundRect(-3, -8 + bob, 6, 10, 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -11 + bob, 3.5, 0, Math.PI * 2);
  ctx.fillStyle = "#f5cba7"; ctx.fill(); ctx.strokeStyle = "rgba(0,0,0,0.4)"; ctx.lineWidth = 0.5; ctx.stroke();
  if (p.phase === "crossing") {
    const ls = Math.sin(tick * 0.35) * 4;
    ctx.strokeStyle = p.color; ctx.lineWidth = 2; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(0, 2+bob); ctx.lineTo(-2+ls, 7+bob); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 2+bob); ctx.lineTo(2-ls, 7+bob); ctx.stroke();
  }
  if (p.phase === "waiting" && p.waitTimer < 30) {
    ctx.font = "7px sans-serif"; ctx.fillStyle = "#ff9f1c"; ctx.textAlign = "center"; ctx.fillText("…", 0, -16 + bob);
  }
  ctx.restore();
}

// ── V2V danger broadcast pulse rings ──────────────────────────────────────
function drawDangerBroadcasts(ctx: CanvasRenderingContext2D, broadcasts: DangerBroadcast[], tick: number) {
  ctx.save();
  for (const bc of broadcasts) {
    const age     = tick - bc.createdTick;
    const lifeT   = age / bc.maxAge;          // 0→1 as broadcast ages
    const isCrit  = bc.severity === "critical";

    // Emit 3 staggered rings
    for (let ring = 0; ring < 3; ring++) {
      const ringT  = ((lifeT * 3) + ring * 0.33) % 1; // each ring offset by 1/3
      const radius = ringT * bc.range;
      const alpha  = (1 - ringT) * (isCrit ? 0.75 : 0.5);
      if (alpha < 0.01) continue;

      ctx.beginPath();
      ctx.arc(bc.x, bc.y, radius, 0, Math.PI * 2);
      ctx.strokeStyle = isCrit
        ? `rgba(255, 40, 40, ${alpha})`
        : `rgba(255, 140, 0, ${alpha})`;
      ctx.lineWidth = isCrit ? 2.5 : 1.8;
      ctx.stroke();
    }

    // Static icon at broadcast origin
    if (lifeT < 0.6) {
      const iconAlpha = 1 - lifeT / 0.6;
      ctx.save();
      ctx.globalAlpha = iconAlpha;
      // Outer burst circle
      ctx.beginPath();
      ctx.arc(bc.x, bc.y, 14, 0, Math.PI * 2);
      ctx.fillStyle = isCrit ? "rgba(255,20,20,0.92)" : "rgba(255,140,0,0.88)";
      ctx.fill();
      // Icon text
      ctx.font = "bold 11px sans-serif";
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(isCrit ? "!!" : "!", bc.x, bc.y);
      ctx.textBaseline = "alphabetic";
      // Label below
      ctx.font = "bold 8px 'Inter', sans-serif";
      ctx.fillStyle = isCrit ? "#ff2020" : "#ff8c00";
      ctx.fillText("V2V ALERT", bc.x, bc.y + 22);
      ctx.restore();
    }
  }
  ctx.restore();
}

// ── V2V warning reception arc on receiver vehicle ─────────────────────────
function drawV2WReceptionArc(ctx: CanvasRenderingContext2D, v: Vehicle, vehicles: Vehicle[]) {
  if (v.v2wWarning <= 0 || !v.v2wFromId) return;
  const origin = vehicles.find((o) => o.id === v.v2wFromId);
  if (!origin) return;

  const angle = Math.atan2(origin.y - v.y, origin.x - v.x);
  const alpha  = Math.min(1, v.v2wWarning / 30);

  ctx.save();
  // Direction arc pointing toward origin
  ctx.beginPath();
  ctx.arc(v.x, v.y, 20, angle - 0.5, angle + 0.5);
  ctx.strokeStyle = `rgba(255, 160, 0, ${alpha * 0.9})`;
  ctx.lineWidth = 3;
  ctx.stroke();
  // Arrowhead
  ctx.beginPath();
  ctx.moveTo(v.x + Math.cos(angle) * 20, v.y + Math.sin(angle) * 20);
  ctx.lineTo(v.x + Math.cos(angle - 0.5) * 14, v.y + Math.sin(angle - 0.5) * 14);
  ctx.lineTo(v.x + Math.cos(angle + 0.5) * 14, v.y + Math.sin(angle + 0.5) * 14);
  ctx.closePath();
  ctx.fillStyle = `rgba(255, 160, 0, ${alpha})`;
  ctx.fill();
  ctx.restore();
}

// ── Vehicle ────────────────────────────────────────────────────────────────
function drawVehicle(ctx: CanvasRenderingContext2D, v: Vehicle, selected: boolean, tick: number) {
  const isEmergency = v.drivingState === "emergency";
  const isBraking   = v.drivingState === "braking" || v.drivingState === "yielding";
  const isStopped   = v.speed < 0.02;
  const isHazard    = v.hazardFlash && (tick % 20 < 10);
  const hasAlert    = v.nearMissAlert > 0;
  const hasV2W      = v.v2wWarning > 0;

  ctx.save(); ctx.translate(v.x, v.y); ctx.rotate(v.angle + Math.PI / 2);
  const w = 14, h = 24;

  // Emergency red glow
  if (isEmergency) {
    ctx.shadowColor = "#ff0000"; ctx.shadowBlur = 20;
  } else if (isBraking || isStopped) {
    ctx.shadowColor = "#ff3300"; ctx.shadowBlur = isStopped ? 14 : 8;
  } else if (hasV2W) {
    ctx.shadowColor = "#ff9900"; ctx.shadowBlur = 10;
  }

  // Shadow
  ctx.fillStyle = "rgba(0,0,0,0.15)"; ctx.beginPath(); ctx.roundRect(-w/2+2, -h/2+2, w, h, 3); ctx.fill();

  // Body — near-miss vehicles flash red/dark
  let bodyColor = v.type === "autonomous" ? "#1565c0" : "#555";
  let roofColor = v.type === "autonomous" ? "#42a5f5" : "#888";
  if (isEmergency && tick % 6 < 3) { bodyColor = "#cc0000"; roofColor = "#ff4444"; }

  ctx.fillStyle = bodyColor; ctx.strokeStyle = v.type === "autonomous" ? "#0d47a1" : "#333";
  ctx.lineWidth = 1; ctx.beginPath(); ctx.roundRect(-w/2, -h/2, w, h, 3); ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = roofColor; ctx.beginPath(); ctx.roundRect(-w/2+2, -h/2+4, w-4, h*0.42, 2); ctx.fill();

  if (v.type === "autonomous") {
    ctx.beginPath(); ctx.arc(0, -h/2+5, 4, 0, Math.PI*2);
    ctx.fillStyle = "#90caf9"; ctx.fill();
    const a = (Date.now() * 0.004) % (Math.PI * 2);
    ctx.beginPath(); ctx.moveTo(0, -h/2+5); ctx.lineTo(Math.cos(a)*4, -h/2+5+Math.sin(a)*4);
    ctx.strokeStyle = "#00e5ff"; ctx.lineWidth = 1; ctx.stroke();
  }

  ctx.fillStyle = "#ffffaa"; ctx.fillRect(-w/2+1, -h/2, 4, 3); ctx.fillRect(w/2-5, -h/2, 4, 3);
  ctx.fillStyle = (isBraking || isStopped || isEmergency) ? "#ff1111" : "#ff4444";
  ctx.globalAlpha = (isBraking || isStopped || isEmergency) ? 1.0 : 0.7;
  ctx.fillRect(-w/2+1, h/2-3, 4, 3); ctx.fillRect(w/2-5, h/2-3, 4, 3);
  ctx.globalAlpha = 1;

  if (isHazard || isEmergency && tick % 6 < 3) {
    ctx.fillStyle = "#ff9900"; ctx.globalAlpha = 0.9;
    ctx.fillRect(-w/2+1, -h/2, 4, 3); ctx.fillRect(-w/2+1, h/2-3, 4, 3);
    ctx.fillRect(w/2-5, -h/2, 4, 3);  ctx.fillRect(w/2-5, h/2-3, 4, 3);
    ctx.globalAlpha = 1;
  }

  if (selected) { ctx.strokeStyle = "#ffd700"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect(-w/2-4, -h/2-4, w+8, h+8, 5); ctx.stroke(); }

  ctx.restore();

  // ── Labels above vehicle ──────────────────────────────────────────────
  ctx.save(); ctx.textAlign = "center";

  let badge = "", badgeColor = "";
  if (isEmergency && hasAlert)       { badge = "⚠ NEAR!";  badgeColor = "#ff2020"; }
  else if (v.drivingState === "red_light") { badge = "🔴 STOP";  badgeColor = "#ff4444"; }
  else if (v.drivingState === "ped_yield") { badge = "🚶 YIELD"; badgeColor = "#ff9f1c"; }
  else if (v.drivingState === "yielding")  { badge = "⏸ WAIT";  badgeColor = "#ffd700"; }
  else if (v.drivingState === "braking")   { badge = "◀ BRAKE"; badgeColor = "#f87171"; }
  else if (v.drivingState === "convoy")    { badge = "▶▶ CVY"; badgeColor = "#4ade80"; }
  else if (hasV2W)                         { badge = "📡 V2V!"; badgeColor = "#fb923c"; }

  if (badge) {
    ctx.font = "bold 8px 'Inter', sans-serif";
    const tw = ctx.measureText(badge).width + 6;
    // Emergency badge pulses
    if (isEmergency) {
      const pulse = 0.5 + 0.5 * Math.sin(tick * 0.5);
      ctx.globalAlpha = 0.7 + pulse * 0.3;
    }
    ctx.fillStyle = "rgba(0,0,0,0.78)";
    ctx.beginPath(); ctx.roundRect(v.x - tw/2, v.y - 34, tw, 13, 3); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = badgeColor;
    ctx.fillText(badge, v.x, v.y - 23);
  }

  ctx.font = "8px 'Inter', sans-serif"; ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.fillText(v.id, v.x, v.y + 22);
  ctx.restore();
}

// ── Yield arrows ───────────────────────────────────────────────────────────
function drawYieldArrows(ctx: CanvasRenderingContext2D, vehicles: Vehicle[]) {
  ctx.save();
  for (const v of vehicles) {
    if ((v.drivingState !== "yielding" && v.drivingState !== "braking") || !v.yieldingFor) continue;
    const target = vehicles.find((o) => o.id === v.yieldingFor);
    if (!target) continue;
    const dx = target.x - v.x, dy = target.y - v.y;
    const len = Math.sqrt(dx*dx + dy*dy) || 1;
    const ux = dx/len, uy = dy/len;
    ctx.beginPath(); ctx.moveTo(v.x + ux*18, v.y + uy*18); ctx.lineTo(target.x - ux*18, target.y - uy*18);
    ctx.strokeStyle = "rgba(255,200,50,0.6)"; ctx.lineWidth = 1.5; ctx.setLineDash([3, 4]);
    ctx.stroke(); ctx.setLineDash([]);
    const a = Math.atan2(dy, dx);
    const ex = target.x - ux*18, ey = target.y - uy*18;
    ctx.beginPath(); ctx.moveTo(ex, ey);
    ctx.lineTo(ex - Math.cos(a-0.4)*8, ey - Math.sin(a-0.4)*8);
    ctx.lineTo(ex - Math.cos(a+0.4)*8, ey - Math.sin(a+0.4)*8);
    ctx.closePath(); ctx.fillStyle = "rgba(255,200,50,0.85)"; ctx.fill();
  }
  ctx.restore();
}

// ── Waypoint & warning sign ────────────────────────────────────────────────
function drawWaypoint(ctx: CanvasRenderingContext2D, num: number, x: number, y: number) {
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI*2);
  ctx.fillStyle = "#f5a623"; ctx.fill(); ctx.strokeStyle = "#c8851a"; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.font = "bold 11px 'Inter', sans-serif"; ctx.fillStyle = "#fff";
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(String(num), x, y);
  ctx.textBaseline = "alphabetic"; ctx.restore();
}

function drawWarningSign(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save(); ctx.beginPath(); ctx.moveTo(x, y-10); ctx.lineTo(x+9, y+5); ctx.lineTo(x-9, y+5); ctx.closePath();
  ctx.fillStyle = "#f5a623"; ctx.fill(); ctx.strokeStyle = "#c8851a"; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = "#000"; ctx.font = "bold 9px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("!", x, y+1); ctx.textBaseline = "alphabetic"; ctx.restore();
}

// ── Scan pulse ─────────────────────────────────────────────────────────────
function drawScanPulse(ctx: CanvasRenderingContext2D, v: Vehicle, tick: number) {
  const pulse = (tick % 60) / 60;
  ctx.save(); ctx.beginPath(); ctx.arc(v.x, v.y, 20 + pulse * 40, 0, Math.PI*2);
  ctx.strokeStyle = `rgba(100,220,255,${0.5 - pulse * 0.5})`; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
}

// ── Near-miss counter HUD ──────────────────────────────────────────────────
function drawNearMissHUD(ctx: CanvasRenderingContext2D, count: number) {
  if (count === 0) return;
  ctx.save();
  ctx.fillStyle = "rgba(180,0,0,0.82)";
  ctx.beginPath(); ctx.roundRect(canvasW - 120, 8, 112, 26, 5); ctx.fill();
  ctx.font = "bold 11px 'Inter', sans-serif"; ctx.fillStyle = "#fff";
  ctx.textAlign = "left"; ctx.fillText(`⚠ Near-miss: ${count}`, canvasW - 112, 25);
  ctx.restore();
}

// ── Main render ────────────────────────────────────────────────────────────
export function renderFrame(ctx: CanvasRenderingContext2D, state: SimulationState) {
  ctx.clearRect(0, 0, canvasW, canvasH);
  drawCityMap(ctx);

  for (const v of state.vehicles) drawPerceptionGrid(ctx, v, state.vehicles);
  for (const v of state.vehicles) drawPrePerceptionArea(ctx, v);
  for (const link of state.cpLinks) drawCPLink(ctx, link, state.vehicles);

  drawConvoyLinks(ctx, state.vehicles, state.groups);
  for (const g of state.groups) drawGroup(ctx, g);
  drawJoinEvents(ctx, state.joinEvents, state.vehicles, state.groups);
  drawYieldArrows(ctx, state.vehicles);

  // V2V broadcast pulsing rings — drawn BELOW vehicles so cars sit on top
  drawDangerBroadcasts(ctx, state.dangerBroadcasts, state.tick);

  for (const tl of state.trafficLights) drawTrafficLight(ctx, tl);
  for (const p of state.pedestrians) drawPedestrian(ctx, p, state.tick);

  // V2V reception arcs (pointing toward origin) — below vehicles
  for (const v of state.vehicles) drawV2WReceptionArc(ctx, v, state.vehicles);

  drawWaypoint(ctx, 1, 390, 700);
  drawWaypoint(ctx, 2, 650, 430);
  drawWaypoint(ctx, 4, 390, 100);
  drawWarningSign(ctx, 118, 390);
  drawWarningSign(ctx, 430, 668);
  drawWarningSign(ctx, 615, 198);

  for (const v of state.vehicles) drawVehicle(ctx, v, state.selectedVehicleId === v.id, state.tick);
  for (const v of state.vehicles) if (v.type === "autonomous") drawScanPulse(ctx, v, state.tick);

  const vi = state.vehicles.find((v) => v.id === "v1");
  if (vi) {
    ctx.save(); ctx.font = "italic bold 11px 'Inter', sans-serif";
    ctx.fillStyle = "#1565c0"; ctx.fillText("vᵢ", vi.x - 22, vi.y + 5); ctx.restore();
  }

  // Near-miss counter HUD (top-right of canvas)
  drawNearMissHUD(ctx, state.nearMissCount);
}
