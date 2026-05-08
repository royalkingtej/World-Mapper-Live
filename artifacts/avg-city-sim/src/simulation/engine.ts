import type {
  Vehicle,
  Pedestrian,
  AVGGroup,
  TrafficLight,
  SimulationState,
  CPLink,
  JoinEvent,
  DrivingState,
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

// ── Intersections (for traffic-light check) ────────────────────────────────
const INTERSECTIONS = [
  { x: LEFT_X,  y: TOP_Y },  { x: LEFT_X,  y: midY },  { x: LEFT_X,  y: BOT_Y },
  { x: midX,    y: TOP_Y },  { x: midX,    y: midY },  { x: midX,    y: BOT_Y },
  { x: RIGHT_X, y: TOP_Y },  { x: RIGHT_X, y: midY },  { x: RIGHT_X, y: BOT_Y },
];

// ── Crosswalk positions (pedestrian spawn points) ─────────────────────────
const CROSSWALKS = [
  { x: LEFT_X,  y: TOP_Y,  dir: "h" },
  { x: midX,    y: TOP_Y,  dir: "h" },
  { x: RIGHT_X, y: BOT_Y,  dir: "h" },
  { x: LEFT_X,  y: BOT_Y,  dir: "v" },
  { x: midX,    y: midY,   dir: "h" },
  { x: RIGHT_X, y: midY,   dir: "v" },
];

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
  const R = v.perceptionRadius;
  const gs = R / 10;
  const cells = Math.floor(R / gs);
  let w = 0;
  for (let i = -cells; i <= cells; i++) {
    for (let j = -cells; j <= cells; j++) {
      const cx = v.x + i * gs, cy = v.y + j * gs;
      if (dist(v.x, v.y, cx, cy) > R) continue;
      const occ = others.some((o) => o.id !== v.id && dist(o.x, o.y, cx, cy) < 15) ? 1 : 0;
      w += Math.abs(2 * occ - 1);
    }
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
  for (let i = 0; i < avs.length; i++) {
    for (let j = i + 1; j < avs.length; j++) {
      const vi = avs[i], vj = avs[j];
      if (dist(vi.x, vi.y, vj.x, vj.y) > 200) continue;
      const tifp = computeTIFP(vi, vj, tick);
      const cij  = computeCij(vi, vj, vehicles);
      const ri   = computeR(vi), rj = computeR(vj);
      links.push({ fromId: vi.id, toId: vj.id, type: ri > rj ? "req" : "contrib", cij, ...tifp });
    }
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
    telemetry: { velocity: 40 + Math.random() * 40, heading: Math.random() * 360, lat: 31.25 + Math.random() * 0.04, lng: 121.16 + Math.random() * 0.09 },
    cpMetrics: { w: 0, r: 0, chi: 1, delta: 0, kappa: 0, phi: 0, xi: 0, tau: 0 },
    isFree: groupId === null, joinRequestTo: null, joinState: "none",
  };
}

// ── Pedestrian factory ─────────────────────────────────────────────────────
function makePedestrian(id: string, cw: typeof CROSSWALKS[0]): Pedestrian {
  const roadW = 52;
  const half  = roadW / 2;
  const colors = ["#ff6b6b", "#ffd93d", "#6bcb77", "#4d96ff", "#ff9f1c", "#c77dff"];
  const col = colors[parseInt(id.replace("p", "")) % colors.length];

  if (cw.dir === "h") {
    // cross vertically
    const ox = cw.x + (Math.random() - 0.5) * 20;
    return {
      id, color: col,
      x: ox, y: cw.y - half - 15,
      vx: 0, vy: 0.45 + Math.random() * 0.25,
      phase: "waiting",
      waitTimer: Math.floor(Math.random() * 180),
      crosswalkX: ox, crosswalkY: cw.y - half - 15,
      endX: ox, endY: cw.y + half + 15,
    };
  } else {
    // cross horizontally
    const oy = cw.y + (Math.random() - 0.5) * 20;
    return {
      id, color: col,
      x: cw.x - half - 15, y: oy,
      vx: 0.45 + Math.random() * 0.25, vy: 0,
      phase: "waiting",
      waitTimer: Math.floor(Math.random() * 180),
      crosswalkX: cw.x - half - 15, crosswalkY: oy,
      endX: cw.x + half + 15, endY: oy,
    };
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
    { id: "g1", label: "g₁", vehicleIds: ["v1","v2","v3"],   cx: LEFT_X-5,  cy: midY+60,   rx: 55, ry: 28, color: "#e91e8c", showJoin: true,  joinLabel: "Join", metrics: { C:0,P:0,Gamma:0,T:0 } },
    { id: "g2", label: "g₂", vehicleIds: ["v4","v5"],        cx: RIGHT_X-10,cy: midY+90,   rx: 50, ry: 28, color: "#e91e8c", showJoin: true,  joinLabel: "Join", metrics: { C:0,P:0,Gamma:0,T:0 } },
    { id: "g4", label: "g₄", vehicleIds: ["v6","v7","v8"],   cx: midX-20,   cy: TOP_Y+5,   rx: 55, ry: 25, color: "#e91e8c", showJoin: true,  joinLabel: "Join", metrics: { C:0,P:0,Gamma:0,T:0 } },
    { id: "g5", label: "g₅", vehicleIds: ["v9","v10"],       cx: LEFT_X-30, cy: midY-80,   rx: 42, ry: 24, color: "#e91e8c", showJoin: false, joinLabel: "",     metrics: { C:0,P:0,Gamma:0,T:0 } },
  ];

  return { tick: 0, vehicles, pedestrians, groups, trafficLights, cpLinks: [], joinEvents: [], running: true, speed: 1.0, selectedVehicleId: null, stats: { ACTS:0, APTS:0, AATS:0, ATTS:0 } };
}

// ── Helpers ────────────────────────────────────────────────────────────────

/** Is vehicle B "ahead" of vehicle A along A's direction of travel? */
function isAhead(a: Vehicle, bx: number, by: number, lookAhead: number): boolean {
  const targetIdx = (a.pathIndex + 1) % a.path.length;
  const target = a.path[targetIdx];
  const dx = target.x - a.x, dy = target.y - a.y;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  const dirX = dx / len, dirY = dy / len;
  // Dot product: positive = B is ahead
  const dot = (bx - a.x) * dirX + (by - a.y) * dirY;
  return dot > 0 && dot < lookAhead;
}

/** Distance to nearest red traffic light along the path */
function distToRedLight(v: Vehicle, lights: TrafficLight[]): number {
  let minDist = Infinity;
  for (const tl of lights) {
    if (tl.state !== "red" && tl.state !== "yellow") continue;
    // Check if this light is near an upcoming intersection in vehicle's path
    for (const ix of INTERSECTIONS) {
      if (dist(tl.x, tl.y, ix.x, ix.y) > 40) continue;
      // Is the intersection ahead of us?
      if (isAhead(v, ix.x, ix.y, 80)) {
        const d = dist(v.x, v.y, ix.x, ix.y);
        if (d < minDist) minDist = d;
      }
    }
  }
  return minDist;
}

/** Distance to nearest pedestrian that is crossing our path */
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

/** Distance to nearest same-path vehicle ahead */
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

// ── Compute speed & state for a vehicle ────────────────────────────────────
function computeDrivingBehavior(
  v: Vehicle,
  others: Vehicle[],
  peds: Pedestrian[],
  lights: TrafficLight[]
): { speed: number; state: DrivingState; yieldingFor: string | null; hazard: boolean } {
  const STOP_DIST = 34;    // full stop gap
  const BRAKE_DIST = 55;   // start braking gap
  const LIGHT_STOP = 38;   // stop distance from light
  const LIGHT_BRAKE = 65;  // brake distance from light
  const PED_STOP = 40;     // stop for pedestrian
  const PED_BRAKE = 60;    // brake for pedestrian

  let targetSpeed = v.maxSpeed;
  let state: DrivingState = "moving";
  let yieldingFor: string | null = null;
  let hazard = false;

  // 1. Red / yellow traffic light ahead
  const lightDist = distToRedLight(v, lights);
  if (lightDist < LIGHT_STOP) {
    targetSpeed = 0;
    state = "red_light";
    hazard = true;
  } else if (lightDist < LIGHT_BRAKE) {
    targetSpeed = v.maxSpeed * clamp((lightDist - LIGHT_STOP) / (LIGHT_BRAKE - LIGHT_STOP), 0, 1);
    state = "braking";
  }

  // 2. Pedestrian crossing ahead (overrides light only if closer)
  const { d: pedDist, id: pedId } = distToCrossingPed(v, peds);
  if (pedDist < PED_STOP && (state !== "red_light" || pedDist < lightDist)) {
    targetSpeed = 0;
    state = "ped_yield";
    yieldingFor = pedId;
    hazard = true;
  } else if (pedDist < PED_BRAKE && state === "moving") {
    targetSpeed = v.maxSpeed * clamp((pedDist - PED_STOP) / (PED_BRAKE - PED_STOP), 0, 1);
    state = "braking";
    yieldingFor = pedId;
  }

  // 3. Vehicle ahead — always highest priority
  const { d: vDist, id: vId } = distToVehicleAhead(v, others);
  if (vDist < STOP_DIST) {
    targetSpeed = 0;
    state = "yielding";
    yieldingFor = vId;
    hazard = false;   // no hazard for car-follow (use brake lights instead)
  } else if (vDist < BRAKE_DIST) {
    const factor = clamp((vDist - STOP_DIST) / (BRAKE_DIST - STOP_DIST), 0.05, 1);
    targetSpeed = Math.min(targetSpeed, v.maxSpeed * factor);
    if (state === "moving") { state = "braking"; yieldingFor = vId; }
  }

  // 4. Convoy mode — group members stay in platoon
  if (v.groupId && state === "moving") {
    state = "convoy";
  }

  // Smoothly interpolate speed (acceleration / braking response)
  const accelRate  = 0.04;
  const brakeRate  = 0.12;
  const rate = targetSpeed < v.speed ? brakeRate : accelRate;
  const newSpeed = lerp(v.speed, targetSpeed, rate);

  return { speed: Math.max(0, newSpeed), state, yieldingFor, hazard };
}

// ── Move vehicle along path ────────────────────────────────────────────────
function moveVehicle(v: Vehicle, others: Vehicle[], peds: Pedestrian[], lights: TrafficLight[], dtFactor: number): Vehicle {
  const { speed, state, yieldingFor, hazard } = computeDrivingBehavior(v, others, peds, lights);

  const path   = v.path;
  const target = path[(v.pathIndex + 1) % path.length];
  const dx = target.x - v.x, dy = target.y - v.y;
  const d  = Math.sqrt(dx * dx + dy * dy);
  const step = speed * dtFactor;

  let newX = v.x, newY = v.y, newAngle = v.angle, newPI = v.pathIndex;

  if (d < step || d < 0.5) {
    newX = target.x; newY = target.y;
    newPI = (v.pathIndex + 1) % path.length;
  } else if (step > 0) {
    newX = v.x + (dx / d) * step;
    newY = v.y + (dy / d) * step;
    newAngle = Math.atan2(dy, dx);
  }

  return {
    ...v,
    x: newX, y: newY, angle: newAngle, pathIndex: newPI,
    speed, drivingState: state, yieldingFor,
    hazardFlash: hazard,
    telemetry: {
      ...v.telemetry,
      velocity: speed * 55 * dtFactor,
      heading: ((newAngle * 180) / Math.PI + 360) % 360,
      lat: v.telemetry.lat + (Math.random() - 0.5) * 0.00001,
      lng: v.telemetry.lng + (Math.random() - 0.5) * 0.00001,
    },
  };
}

// ── Pedestrian movement ────────────────────────────────────────────────────
function updatePedestrian(p: Pedestrian, lights: TrafficLight[], tick: number): Pedestrian {
  if (p.phase === "waiting") {
    if (p.waitTimer <= 0) {
      // Check if nearest light is green before crossing
      let nearbyRed = false;
      for (const tl of lights) {
        if (dist(tl.x, tl.y, p.crosswalkX, p.crosswalkY) < 80 && tl.state === "red") {
          nearbyRed = true;
          break;
        }
      }
      if (!nearbyRed) {
        return { ...p, phase: "crossing" };
      }
      return { ...p, waitTimer: p.waitTimer - 1 };
    }
    return { ...p, waitTimer: p.waitTimer - 1 };
  }

  if (p.phase === "crossing") {
    const newX = p.x + p.vx;
    const newY = p.y + p.vy;
    const reached = dist(newX, newY, p.endX, p.endY) < 3;
    if (reached) {
      // Reset pedestrian to start again after a wait
      return {
        ...p,
        x: p.crosswalkX, y: p.crosswalkY,
        phase: "waiting",
        waitTimer: 120 + Math.floor(Math.random() * 200),
      };
    }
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
    const C = gv.length * 1.2 + 0.1 * Math.sin(tick * 0.05);
    const P = gv.length * 0.8 + 0.08 * Math.cos(tick * 0.04);
    const Gamma = gv.length * 0.65 + 0.06 * Math.sin(tick * 0.03);
    const T = gv.length * 0.55 + 0.05 * Math.cos(tick * 0.06);
    return { ...g, cx: lerp(g.cx, cx, 0.04), cy: lerp(g.cy, cy, 0.04), rx: lerp(g.rx, r, 0.04), ry: lerp(g.ry, r * 0.52, 0.04), metrics: { C, P, Gamma, T } };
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

// ── CP metrics on vehicles ─────────────────────────────────────────────────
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
  const pedestrians   = state.pedestrians.map((p) => updatePedestrian(p, trafficLights, tick));

  // Move all vehicles (each sees pre-move positions of others for consistent behavior)
  const vehicles = state.vehicles.map((v) =>
    moveVehicle(v, state.vehicles, pedestrians, trafficLights, dt)
  );

  const groups      = updateGroups(state.groups, vehicles, tick);
  const cpLinks     = buildCPLinks(vehicles, tick);
  const withCP      = attachCPMetrics(vehicles, cpLinks);
  const joinEvents  = updateJoinEvents(state.joinEvents, withCP, groups, tick);
  const stats       = computeStats(groups);

  return { ...state, tick, vehicles: withCP, pedestrians, groups, trafficLights, cpLinks, joinEvents, stats };
}
