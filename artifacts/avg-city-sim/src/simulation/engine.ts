import type {
  Vehicle,
  Pedestrian,
  AVGGroup,
  TrafficLight,
  SimulationState,
  CPLink,
  JoinEvent,
  DrivingState,
  DangerBroadcast,
} from "./types";

export const GRID = {
  midX: 390,
  midY: 390,
  roadW: 52,
  canvasW: 780,
  canvasH: 780,
};

const { midX, midY } = GRID;
const LEFT_X = 200, RIGHT_X = 580, TOP_Y = 200, BOT_Y = 580;
const OX1 = 60, OX2 = 720, OY1 = 60, OY2 = 720;

function lerp(a: number, b: number, t: number) { return a + (b - a) * t; }
function clamp(v: number, lo: number, hi: number) { return Math.max(lo, Math.min(hi, v)); }
function dist(ax: number, ay: number, bx: number, by: number) {
  return Math.sqrt((ax - bx) ** 2 + (ay - by) ** 2);
}

// ── Road paths ────────────────────────────────────────────────────────────
const PATHS: { x: number; y: number }[][] = [
  [ { x: LEFT_X - 14, y: OY1 }, { x: RIGHT_X + 14, y: OY1 }, { x: RIGHT_X + 14, y: OY2 }, { x: LEFT_X - 14, y: OY2 }, { x: LEFT_X - 14, y: OY1 } ],
  [ { x: LEFT_X + 14, y: OY1 }, { x: LEFT_X + 14, y: OY2 }, { x: RIGHT_X - 14, y: OY2 }, { x: RIGHT_X - 14, y: OY1 }, { x: LEFT_X + 14, y: OY1 } ],
  [ { x: LEFT_X - 14, y: OY1 }, { x: LEFT_X - 14, y: TOP_Y }, { x: midX - 14, y: TOP_Y }, { x: midX - 14, y: BOT_Y }, { x: LEFT_X - 14, y: BOT_Y }, { x: LEFT_X - 14, y: OY2 }, { x: LEFT_X - 14, y: OY1 } ],
  [ { x: RIGHT_X + 14, y: OY2 }, { x: RIGHT_X + 14, y: BOT_Y }, { x: midX + 14, y: BOT_Y }, { x: midX + 14, y: TOP_Y }, { x: RIGHT_X + 14, y: TOP_Y }, { x: RIGHT_X + 14, y: OY1 }, { x: RIGHT_X + 14, y: OY2 } ],
  [ { x: OX1, y: TOP_Y - 14 }, { x: midX - 14, y: TOP_Y - 14 }, { x: midX - 14, y: midY - 14 }, { x: OX2, y: midY - 14 }, { x: OX2, y: TOP_Y - 14 }, { x: OX1, y: TOP_Y - 14 } ],
  [ { x: OX2, y: BOT_Y + 14 }, { x: midX + 14, y: BOT_Y + 14 }, { x: midX + 14, y: midY + 14 }, { x: OX1, y: midY + 14 }, { x: OX1, y: BOT_Y + 14 }, { x: OX2, y: BOT_Y + 14 } ],
  [ { x: OX1, y: midY - 14 }, { x: OX2, y: midY - 14 }, { x: OX2, y: midY + 14 }, { x: OX1, y: midY + 14 }, { x: OX1, y: midY - 14 } ],
  [ { x: midX - 14, y: OY1 }, { x: midX + 14, y: OY1 }, { x: midX + 14, y: OY2 }, { x: midX - 14, y: OY2 }, { x: midX - 14, y: OY1 } ],
];

const INTERSECTIONS = [
  { x: LEFT_X,  y: TOP_Y }, { x: LEFT_X,  y: midY }, { x: LEFT_X,  y: BOT_Y },
  { x: midX,    y: TOP_Y }, { x: midX,    y: midY }, { x: midX,    y: BOT_Y },
  { x: RIGHT_X, y: TOP_Y }, { x: RIGHT_X, y: midY }, { x: RIGHT_X, y: BOT_Y },
];

const CROSSWALKS = [
  { x: LEFT_X,  y: TOP_Y, dir: "h" },
  { x: midX,    y: TOP_Y, dir: "h" },
  { x: RIGHT_X, y: BOT_Y, dir: "h" },
  { x: LEFT_X,  y: BOT_Y, dir: "v" },
  { x: midX,    y: midY,  dir: "h" },
  { x: RIGHT_X, y: midY,  dir: "v" },
];

// ── Near-miss thresholds ────────────────────────────────────────────────────
const NEAR_MISS_DIST    = 30;   // px — both vehicles still moving → near miss
const NEAR_MISS_ALERT   = 80;   // ticks the alert stays visible
const V2W_BROADCAST_R   = 200;  // px — V2V danger broadcast radius
const V2W_WARNING_TICKS = 60;   // ticks the V2V warning stays on receiver
const BROADCAST_MAX_AGE = 90;   // ticks until broadcast ring fades out

// ── TIFP computation ───────────────────────────────────────────────────────
function computeTIFP(vi: Vehicle, vj: Vehicle, tick: number) {
  const d = dist(vi.x, vi.y, vj.x, vj.y);
  const snr = Math.max(0, 1 - d / 250);
  const noise = 0.05 * Math.sin(tick * 0.07 + vi.id.charCodeAt(1) + vj.id.charCodeAt(1));
  const snrN = clamp(snr + noise, 0, 1);
  const chi   = snrN > 0.2 ? 1 : 0;
  const delta = chi * snrN * 8.5;
  const kappa = chi * (0.85 + snrN * 0.12);
  const phi   = chi ? 50 + (1 - snrN) * 150 : 999;
  const xi    = chi ? 20 + (1 - snrN) * 80  : 999;
  const tau   = chi ? snrN * 12 : 0;
  return { chi, delta, kappa, phi, xi, tau };
}

function computeW(v: Vehicle, others: Vehicle[]): number {
  const R = v.perceptionRadius, gs = R / 10;
  const cells = Math.floor(R / gs);
  let w = 0;
  for (let i = -cells; i <= cells; i++)
    for (let j = -cells; j <= cells; j++) {
      const cx = v.x + i * gs, cy = v.y + j * gs;
      if (dist(v.x, v.y, cx, cy) > R) continue;
      const occ = others.some((o) => o.id !== v.id && dist(o.x, o.y, cx, cy) < 15) ? 1 : 0;
      w += Math.abs(2 * occ - 1);
    }
  return w;
}

function computeR(v: Vehicle): number {
  const brakingTime = v.telemetry.velocity / (9.8 * 0.7);
  return ((v.telemetry.velocity / 3.6) * brakingTime * 0.5) * 0.8;
}

function computeCij(vi: Vehicle, vj: Vehicle, all: Vehicle[]): number {
  return (computeR(vi) * computeW(vj, all)) / 5000;
}

// ── CP links ──────────────────────────────────────────────────────────────
function buildCPLinks(vehicles: Vehicle[], tick: number): CPLink[] {
  const links: CPLink[] = [];
  const avs = vehicles.filter((v) => v.type === "autonomous");
  for (let i = 0; i < avs.length; i++)
    for (let j = i + 1; j < avs.length; j++) {
      const vi = avs[i], vj = avs[j];
      if (dist(vi.x, vi.y, vj.x, vj.y) > 200) continue;
      const tifp = computeTIFP(vi, vj, tick);
      const cij  = computeCij(vi, vj, vehicles);
      links.push({ fromId: vi.id, toId: vj.id, type: computeR(vi) > computeR(vj) ? "req" : "contrib", cij, ...tifp });
    }
  return links;
}

// ── Vehicle factory ────────────────────────────────────────────────────────
function makeVehicle(id: string, pathIdx: number, frac: number, type: "autonomous" | "manned", groupId: string | null): Vehicle {
  const path = PATHS[pathIdx % PATHS.length];
  const pi   = clamp(Math.floor(frac * (path.length - 1)), 0, path.length - 1);
  const pt   = path[pi];
  const ms   = 0.55 + Math.random() * 0.45;
  return {
    id, x: pt.x, y: pt.y, angle: 0,
    speed: ms, maxSpeed: ms, type, groupId,
    pathIndex: pi, path,
    perceptionRadius: type === "autonomous" ? 60 : 35,
    drivingState: "moving",
    yieldingFor: null,
    hazardFlash: false,
    nearMissAlert: 0,
    v2wWarning: 0,
    v2wFromId: null,
    telemetry: { velocity: 40 + Math.random() * 40, heading: Math.random() * 360, lat: 31.25 + Math.random() * 0.04, lng: 121.16 + Math.random() * 0.09 },
    cpMetrics: { w: 0, r: 0, chi: 1, delta: 0, kappa: 0, phi: 0, xi: 0, tau: 0 },
    isFree: groupId === null, joinRequestTo: null, joinState: "none",
  };
}

// ── Pedestrian factory ─────────────────────────────────────────────────────
function makePedestrian(id: string, cw: typeof CROSSWALKS[0]): Pedestrian {
  const half  = 26;
  const colors = ["#ff6b6b", "#ffd93d", "#6bcb77", "#4d96ff", "#ff9f1c", "#c77dff"];
  const col = colors[parseInt(id.replace("p", "")) % colors.length];
  if (cw.dir === "h") {
    const ox = cw.x + (Math.random() - 0.5) * 20;
    return { id, color: col, x: ox, y: cw.y - half - 15, vx: 0, vy: 0.45 + Math.random() * 0.25, phase: "waiting", waitTimer: Math.floor(Math.random() * 180), crosswalkX: ox, crosswalkY: cw.y - half - 15, endX: ox, endY: cw.y + half + 15 };
  } else {
    const oy = cw.y + (Math.random() - 0.5) * 20;
    return { id, color: col, x: cw.x - half - 15, y: oy, vx: 0.45 + Math.random() * 0.25, vy: 0, phase: "waiting", waitTimer: Math.floor(Math.random() * 180), crosswalkX: cw.x - half - 15, crosswalkY: oy, endX: cw.x + half + 15, endY: oy };
  }
}

// ── Initial state ──────────────────────────────────────────────────────────
export function createInitialState(): SimulationState {
  const vehicles: Vehicle[] = [
    makeVehicle("v1",  2, 0.30, "autonomous", "g1"),
    makeVehicle("v2",  2, 0.40, "autonomous", "g1"),
    makeVehicle("v3",  2, 0.50, "manned",     "g1"),
    makeVehicle("v4",  3, 0.40, "autonomous", "g2"),
    makeVehicle("v5",  3, 0.50, "manned",     "g2"),
    makeVehicle("v6",  0, 0.05, "autonomous", "g4"),
    makeVehicle("v7",  0, 0.13, "autonomous", "g4"),
    makeVehicle("v8",  0, 0.20, "manned",     "g4"),
    makeVehicle("v9",  6, 0.05, "autonomous", "g5"),
    makeVehicle("v10", 6, 0.13, "autonomous", "g5"),
    makeVehicle("v11", 4, 0.25, "manned",     null),
    makeVehicle("v12", 4, 0.45, "autonomous", null),
    makeVehicle("v13", 5, 0.10, "autonomous", null),
    makeVehicle("v14", 5, 0.35, "manned",     null),
    makeVehicle("v15", 6, 0.55, "autonomous", null),
    makeVehicle("v16", 6, 0.75, "manned",     null),
    makeVehicle("v17", 7, 0.10, "autonomous", null),
    makeVehicle("v18", 7, 0.40, "manned",     null),
    makeVehicle("v19", 1, 0.60, "autonomous", null),
    makeVehicle("v20", 1, 0.80, "manned",     null),
  ];

  const trafficLights: TrafficLight[] = [
    { x: LEFT_X  - 18, y: TOP_Y - 18, state: "green",  timer: 0  },
    { x: LEFT_X  + 18, y: TOP_Y - 18, state: "red",    timer: 40 },
    { x: LEFT_X  - 18, y: BOT_Y + 18, state: "red",    timer: 20 },
    { x: LEFT_X  + 18, y: BOT_Y + 18, state: "green",  timer: 60 },
    { x: RIGHT_X - 18, y: TOP_Y - 18, state: "yellow", timer: 10 },
    { x: RIGHT_X + 18, y: TOP_Y - 18, state: "green",  timer: 30 },
    { x: RIGHT_X - 18, y: BOT_Y + 18, state: "red",    timer: 50 },
    { x: RIGHT_X + 18, y: BOT_Y + 18, state: "yellow", timer: 5  },
    { x: midX    - 12, y: TOP_Y - 18, state: "green",  timer: 0  },
    { x: midX    + 12, y: TOP_Y - 18, state: "red",    timer: 35 },
    { x: midX    - 12, y: BOT_Y + 18, state: "red",    timer: 15 },
    { x: midX    + 12, y: BOT_Y + 18, state: "green",  timer: 55 },
  ];

  const pedestrians: Pedestrian[] = CROSSWALKS.flatMap((cw, ci) =>
    Array.from({ length: 2 }, (_, i) => makePedestrian(`p${ci * 2 + i}`, cw))
  );

  const groups: AVGGroup[] = [
    { id: "g1", label: "g₁", vehicleIds: ["v1","v2","v3"],   cx: LEFT_X-5,  cy: midY+60,  rx: 55, ry: 28, color: "#e91e8c", showJoin: true,  joinLabel: "Join", metrics: { C:0,P:0,Gamma:0,T:0 } },
    { id: "g2", label: "g₂", vehicleIds: ["v4","v5"],        cx: RIGHT_X-10,cy: midY+90,  rx: 50, ry: 28, color: "#e91e8c", showJoin: true,  joinLabel: "Join", metrics: { C:0,P:0,Gamma:0,T:0 } },
    { id: "g4", label: "g₄", vehicleIds: ["v6","v7","v8"],   cx: midX-20,   cy: TOP_Y+5,  rx: 55, ry: 25, color: "#e91e8c", showJoin: true,  joinLabel: "Join", metrics: { C:0,P:0,Gamma:0,T:0 } },
    { id: "g5", label: "g₅", vehicleIds: ["v9","v10"],       cx: LEFT_X-30, cy: midY-80,  rx: 42, ry: 24, color: "#e91e8c", showJoin: false, joinLabel: "",     metrics: { C:0,P:0,Gamma:0,T:0 } },
  ];

  return {
    tick: 0, vehicles, pedestrians, groups, trafficLights,
    cpLinks: [], joinEvents: [],
    dangerBroadcasts: [], nearMissCount: 0,
    running: true, speed: 1.0, selectedVehicleId: null,
    stats: { ACTS:0, APTS:0, AATS:0, ATTS:0 },
  };
}

// ── Helpers ────────────────────────────────────────────────────────────────
function isAhead(a: Vehicle, bx: number, by: number, lookAhead: number): boolean {
  const targetIdx = (a.pathIndex + 1) % a.path.length;
  const target = a.path[targetIdx];
  const dx = target.x - a.x, dy = target.y - a.y;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  const dot = (bx - a.x) * (dx / len) + (by - a.y) * (dy / len);
  return dot > 0 && dot < lookAhead;
}

function distToRedLight(v: Vehicle, lights: TrafficLight[]): number {
  let minDist = Infinity;
  for (const tl of lights) {
    if (tl.state !== "red" && tl.state !== "yellow") continue;
    for (const ix of INTERSECTIONS) {
      if (dist(tl.x, tl.y, ix.x, ix.y) > 40) continue;
      if (isAhead(v, ix.x, ix.y, 80)) {
        const d = dist(v.x, v.y, ix.x, ix.y);
        if (d < minDist) minDist = d;
      }
    }
  }
  return minDist;
}

function distToCrossingPed(v: Vehicle, peds: Pedestrian[]): { d: number; id: string } {
  let minDist = Infinity, nearId = "";
  for (const p of peds) {
    if (p.phase !== "crossing") continue;
    if (isAhead(v, p.x, p.y, 55)) {
      const d = dist(v.x, v.y, p.x, p.y);
      if (d < minDist) { minDist = d; nearId = p.id; }
    }
  }
  return { d: minDist, id: nearId };
}

function distToVehicleAhead(v: Vehicle, others: Vehicle[]): { d: number; id: string } {
  let minDist = Infinity, nearId = "";
  for (const o of others) {
    if (o.id === v.id) continue;
    if (isAhead(v, o.x, o.y, 70)) {
      const d = dist(v.x, v.y, o.x, o.y);
      if (d < 65 && d < minDist) { minDist = d; nearId = o.id; }
    }
  }
  return { d: minDist, id: nearId };
}

// ── Driving behaviour ──────────────────────────────────────────────────────
function computeDrivingBehavior(
  v: Vehicle,
  others: Vehicle[],
  peds: Pedestrian[],
  lights: TrafficLight[]
): { speed: number; state: DrivingState; yieldingFor: string | null; hazard: boolean } {
  // Emergency stop if active near-miss alert — slam brakes
  if (v.nearMissAlert > 0) {
    return { speed: lerp(v.speed, 0, 0.35), state: "emergency", yieldingFor: null, hazard: true };
  }

  const STOP_DIST = 34, BRAKE_DIST = 55;
  const LIGHT_STOP = 38, LIGHT_BRAKE = 65;
  const PED_STOP = 40, PED_BRAKE = 60;

  let targetSpeed = v.maxSpeed;
  let state: DrivingState = "moving";
  let yieldingFor: string | null = null;
  let hazard = false;

  const lightDist = distToRedLight(v, lights);
  if (lightDist < LIGHT_STOP) {
    targetSpeed = 0; state = "red_light"; hazard = true;
  } else if (lightDist < LIGHT_BRAKE) {
    targetSpeed = v.maxSpeed * clamp((lightDist - LIGHT_STOP) / (LIGHT_BRAKE - LIGHT_STOP), 0, 1);
    state = "braking";
  }

  const { d: pedDist, id: pedId } = distToCrossingPed(v, peds);
  if (pedDist < PED_STOP && (state !== "red_light" || pedDist < lightDist)) {
    targetSpeed = 0; state = "ped_yield"; yieldingFor = pedId; hazard = true;
  } else if (pedDist < PED_BRAKE && state === "moving") {
    targetSpeed = v.maxSpeed * clamp((pedDist - PED_STOP) / (PED_BRAKE - PED_STOP), 0, 1);
    state = "braking"; yieldingFor = pedId;
  }

  const { d: vDist, id: vId } = distToVehicleAhead(v, others);
  if (vDist < STOP_DIST) {
    targetSpeed = 0; state = "yielding"; yieldingFor = vId; hazard = false;
  } else if (vDist < BRAKE_DIST) {
    const factor = clamp((vDist - STOP_DIST) / (BRAKE_DIST - STOP_DIST), 0.05, 1);
    targetSpeed = Math.min(targetSpeed, v.maxSpeed * factor);
    if (state === "moving") { state = "braking"; yieldingFor = vId; }
  }

  if (v.groupId && state === "moving") state = "convoy";

  const rate = targetSpeed < v.speed ? 0.12 : 0.04;
  return { speed: Math.max(0, lerp(v.speed, targetSpeed, rate)), state, yieldingFor, hazard };
}

// ── Move vehicle ───────────────────────────────────────────────────────────
function moveVehicle(v: Vehicle, others: Vehicle[], peds: Pedestrian[], lights: TrafficLight[], dtFactor: number): Vehicle {
  const { speed, state, yieldingFor, hazard } = computeDrivingBehavior(v, others, peds, lights);
  const path   = v.path;
  const target = path[(v.pathIndex + 1) % path.length];
  const dx = target.x - v.x, dy = target.y - v.y;
  const d  = Math.sqrt(dx * dx + dy * dy);
  const step = speed * dtFactor;

  let newX = v.x, newY = v.y, newAngle = v.angle, newPI = v.pathIndex;
  if (d < step || d < 0.5) {
    newX = target.x; newY = target.y; newPI = (v.pathIndex + 1) % path.length;
  } else if (step > 0) {
    newX = v.x + (dx / d) * step; newY = v.y + (dy / d) * step;
    newAngle = Math.atan2(dy, dx);
  }

  // Tick down alert timers
  const nearMissAlert = Math.max(0, v.nearMissAlert - 1);
  const v2wWarning    = Math.max(0, v.v2wWarning - 1);

  return {
    ...v, x: newX, y: newY, angle: newAngle, pathIndex: newPI,
    speed, drivingState: state, yieldingFor, hazardFlash: hazard,
    nearMissAlert, v2wWarning,
    v2wFromId: v2wWarning > 0 ? v.v2wFromId : null,
    telemetry: {
      ...v.telemetry,
      velocity: speed * 55 * dtFactor,
      heading: ((newAngle * 180) / Math.PI + 360) % 360,
      lat: v.telemetry.lat + (Math.random() - 0.5) * 0.00001,
      lng: v.telemetry.lng + (Math.random() - 0.5) * 0.00001,
    },
  };
}

// ── Near-miss detection & V2V broadcast ───────────────────────────────────
function detectNearMisses(
  vehicles: Vehicle[],
  prevBroadcasts: DangerBroadcast[],
  tick: number,
  prevCount: number
): { vehicles: Vehicle[]; broadcasts: DangerBroadcast[]; nearMissCount: number } {
  // Expire old broadcasts
  const activeBroadcasts = prevBroadcasts.filter((b) => tick - b.createdTick < b.maxAge);

  let updatedVehicles = vehicles.map((v) => ({ ...v }));
  let newBroadcasts: DangerBroadcast[] = [];
  let nearMissCount = prevCount;

  const seen = new Set<string>();

  for (let i = 0; i < vehicles.length; i++) {
    for (let j = i + 1; j < vehicles.length; j++) {
      const a = vehicles[i], b = vehicles[j];
      const pairKey = `${a.id}-${b.id}`;
      if (seen.has(pairKey)) continue;

      const d = dist(a.x, a.y, b.x, b.y);

      // Only register near-miss if BOTH vehicles are actually moving (speed > 0.1)
      // AND they're not already in a yielding/stopped state that caused the close proximity
      const aMoving = a.speed > 0.08 && a.drivingState !== "yielding" && a.drivingState !== "red_light" && a.drivingState !== "ped_yield";
      const bMoving = b.speed > 0.08 && b.drivingState !== "yielding" && b.drivingState !== "red_light" && b.drivingState !== "ped_yield";

      // Suppress if there's already a recent broadcast for this pair
      const recentBroadcast = activeBroadcasts.find(
        (br) => (br.originId === a.id && br.partnerId === b.id) || (br.originId === b.id && br.partnerId === a.id)
      );

      if (d < NEAR_MISS_DIST && aMoving && bMoving && !recentBroadcast) {
        seen.add(pairKey);
        nearMissCount++;

        const severity = d < NEAR_MISS_DIST * 0.5 ? "critical" : "warning";
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;

        // Both vehicles get near-miss alert
        updatedVehicles = updatedVehicles.map((v) => {
          if (v.id === a.id || v.id === b.id) {
            return { ...v, nearMissAlert: NEAR_MISS_ALERT, drivingState: "emergency" as DrivingState, hazardFlash: true };
          }
          return v;
        });

        // Create V2V broadcast from autonomous vehicles (or from closer vehicle if both manned)
        const broadcaster = a.type === "autonomous" ? a : (b.type === "autonomous" ? b : a);
        newBroadcasts.push({
          id: `bc-${tick}-${i}-${j}`,
          originId: broadcaster.id,
          partnerId: broadcaster.id === a.id ? b.id : a.id,
          x: mx, y: my,
          createdTick: tick,
          maxAge: BROADCAST_MAX_AGE,
          range: V2W_BROADCAST_R,
          severity,
        });
      }
    }
  }

  // Apply V2V warning to vehicles within broadcast range of new broadcasts
  const allBroadcasts = [...activeBroadcasts, ...newBroadcasts];
  updatedVehicles = updatedVehicles.map((v) => {
    for (const bc of newBroadcasts) {
      if (v.id === bc.originId || v.id === bc.partnerId) continue;
      if (dist(v.x, v.y, bc.x, bc.y) < bc.range) {
        return {
          ...v,
          v2wWarning: V2W_WARNING_TICKS,
          v2wFromId: bc.originId,
        };
      }
    }
    return v;
  });

  return { vehicles: updatedVehicles, broadcasts: allBroadcasts, nearMissCount };
}

// ── Pedestrian movement ────────────────────────────────────────────────────
function updatePedestrian(p: Pedestrian, lights: TrafficLight[]): Pedestrian {
  if (p.phase === "waiting") {
    if (p.waitTimer <= 0) {
      const nearbyRed = lights.some((tl) => dist(tl.x, tl.y, p.crosswalkX, p.crosswalkY) < 80 && tl.state === "red");
      if (!nearbyRed) return { ...p, phase: "crossing" };
      return { ...p, waitTimer: p.waitTimer - 1 };
    }
    return { ...p, waitTimer: p.waitTimer - 1 };
  }
  if (p.phase === "crossing") {
    const newX = p.x + p.vx, newY = p.y + p.vy;
    if (dist(newX, newY, p.endX, p.endY) < 3)
      return { ...p, x: p.crosswalkX, y: p.crosswalkY, phase: "waiting", waitTimer: 120 + Math.floor(Math.random() * 200) };
    return { ...p, x: newX, y: newY };
  }
  return p;
}

// ── Traffic light update ───────────────────────────────────────────────────
function updateTL(tl: TrafficLight, tick: number): TrafficLight {
  const cycle = (tl.timer + tick) % 120;
  const state: "red" | "yellow" | "green" = cycle < 50 ? "green" : cycle < 60 ? "yellow" : "red";
  return { ...tl, state };
}

// ── Group position update ──────────────────────────────────────────────────
function updateGroups(groups: AVGGroup[], vehicles: Vehicle[], tick: number): AVGGroup[] {
  return groups.map((g) => {
    const gv = vehicles.filter((v) => g.vehicleIds.includes(v.id));
    if (gv.length === 0) return g;
    const cx = gv.reduce((s, v) => s + v.x, 0) / gv.length;
    const cy = gv.reduce((s, v) => s + v.y, 0) / gv.length;
    let maxD = 0;
    for (const v of gv) { const d = dist(v.x, v.y, cx, cy); if (d > maxD) maxD = d; }
    const r = Math.max(maxD + 24, 38);
    return {
      ...g,
      cx: lerp(g.cx, cx, 0.04), cy: lerp(g.cy, cy, 0.04),
      rx: lerp(g.rx, r, 0.04), ry: lerp(g.ry, r * 0.52, 0.04),
      metrics: {
        C: gv.length * 1.2 + 0.1 * Math.sin(tick * 0.05),
        P: gv.length * 0.8 + 0.08 * Math.cos(tick * 0.04),
        Gamma: gv.length * 0.65 + 0.06 * Math.sin(tick * 0.03),
        T: gv.length * 0.55 + 0.05 * Math.cos(tick * 0.06),
      },
    };
  });
}

// ── Join events ────────────────────────────────────────────────────────────
function updateJoinEvents(events: JoinEvent[], vehicles: Vehicle[], groups: AVGGroup[], tick: number): JoinEvent[] {
  const fresh = events.filter((e) => tick - e.startTick < 120);
  if (tick % 80 === 0) {
    const freeAVs = vehicles.filter((v) => v.type === "autonomous" && v.groupId === null);
    const group   = groups[tick % groups.length];
    if (freeAVs.length > 0 && group) {
      const fv = freeAVs[tick % freeAVs.length];
      fresh.push({ vehicleId: fv.id, groupId: group.id, state: "request", startTick: tick, accepted: Math.random() > 0.35 });
    }
  }
  return fresh.map((e) => (tick - e.startTick > 25 && e.state === "request") ? { ...e, state: e.accepted ? "agree" : "refuse" } : e);
}

// ── CP metrics ─────────────────────────────────────────────────────────────
function attachCPMetrics(vehicles: Vehicle[], links: CPLink[]): Vehicle[] {
  return vehicles.map((v) => {
    const myLink = links.find((l) => l.fromId === v.id || l.toId === v.id);
    if (!myLink) return v;
    return { ...v, cpMetrics: { w: computeW(v, vehicles), r: computeR(v), chi: myLink.chi, delta: myLink.delta, kappa: myLink.kappa, phi: myLink.phi, xi: myLink.xi, tau: myLink.tau } };
  });
}

// ── Stats ──────────────────────────────────────────────────────────────────
function computeStats(groups: AVGGroup[]) {
  if (!groups.length) return { ACTS: 0, APTS: 0, AATS: 0, ATTS: 0 };
  return {
    ACTS: groups.reduce((s, g) => s + g.metrics.C,     0) / groups.length,
    APTS: groups.reduce((s, g) => s + g.metrics.P,     0) / groups.length,
    AATS: groups.reduce((s, g) => s + g.metrics.Gamma, 0) / groups.length,
    ATTS: groups.reduce((s, g) => s + g.metrics.T,     0) / groups.length,
  };
}

// ── Main step ──────────────────────────────────────────────────────────────
export function stepSimulation(state: SimulationState): SimulationState {
  if (!state.running) return state;
  const dt   = state.speed;
  const tick = state.tick + 1;

  const trafficLights = state.trafficLights.map((tl) => updateTL(tl, tick));
  const pedestrians   = state.pedestrians.map((p) => updatePedestrian(p, trafficLights));

  // Move all vehicles using pre-step positions for consistent simultaneous behaviour
  const moved = state.vehicles.map((v) =>
    moveVehicle(v, state.vehicles, pedestrians, trafficLights, dt)
  );

  // Detect near-misses, emit V2V broadcasts, apply alerts
  const { vehicles: afterNM, broadcasts: dangerBroadcasts, nearMissCount } =
    detectNearMisses(moved, state.dangerBroadcasts, tick, state.nearMissCount);

  const groups     = updateGroups(state.groups, afterNM, tick);
  const cpLinks    = buildCPLinks(afterNM, tick);
  const withCP     = attachCPMetrics(afterNM, cpLinks);
  const joinEvents = updateJoinEvents(state.joinEvents, withCP, groups, tick);
  const stats      = computeStats(groups);

  return {
    ...state, tick, vehicles: withCP, pedestrians, groups,
    trafficLights, cpLinks, joinEvents,
    dangerBroadcasts, nearMissCount, stats,
  };
}
