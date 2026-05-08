import type {
  Vehicle,
  AVGGroup,
  TrafficLight,
  SimulationState,
  CPLink,
  JoinEvent,
} from "./types";

export const GRID = {
  midX: 390,
  midY: 390,
  roadW: 52,
  canvasW: 780,
  canvasH: 780,
};

const { midX, midY, roadW, canvasW, canvasH } = GRID;
const LEFT_X = 200;
const RIGHT_X = 580;
const TOP_Y = 200;
const BOT_Y = 580;
const OX1 = 60;
const OX2 = 720;
const OY1 = 60;
const OY2 = 720;

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

// ── Road path definitions ──────────────────────────────────────────────────
const PATHS: { x: number; y: number }[][] = [
  // 0: outer clockwise top loop
  [
    { x: LEFT_X - 14, y: OY1 },
    { x: RIGHT_X + 14, y: OY1 },
    { x: RIGHT_X + 14, y: OY2 },
    { x: LEFT_X - 14, y: OY2 },
    { x: LEFT_X - 14, y: OY1 },
  ],
  // 1: outer counter-clockwise
  [
    { x: LEFT_X + 14, y: OY1 },
    { x: LEFT_X + 14, y: OY2 },
    { x: RIGHT_X - 14, y: OY2 },
    { x: RIGHT_X - 14, y: OY1 },
    { x: LEFT_X + 14, y: OY1 },
  ],
  // 2: left vertical road (downward)
  [
    { x: LEFT_X - 14, y: OY1 },
    { x: LEFT_X - 14, y: TOP_Y },
    { x: midX - 14, y: TOP_Y },
    { x: midX - 14, y: BOT_Y },
    { x: LEFT_X - 14, y: BOT_Y },
    { x: LEFT_X - 14, y: OY2 },
    { x: LEFT_X - 14, y: OY1 },
  ],
  // 3: right vertical road (upward)
  [
    { x: RIGHT_X + 14, y: OY2 },
    { x: RIGHT_X + 14, y: BOT_Y },
    { x: midX + 14, y: BOT_Y },
    { x: midX + 14, y: TOP_Y },
    { x: RIGHT_X + 14, y: TOP_Y },
    { x: RIGHT_X + 14, y: OY1 },
    { x: RIGHT_X + 14, y: OY2 },
  ],
  // 4: top horizontal (left→right)
  [
    { x: OX1, y: TOP_Y - 14 },
    { x: midX - 14, y: TOP_Y - 14 },
    { x: midX - 14, y: midY - 14 },
    { x: OX2, y: midY - 14 },
    { x: OX2, y: TOP_Y - 14 },
    { x: OX1, y: TOP_Y - 14 },
  ],
  // 5: bottom horizontal (right→left)
  [
    { x: OX2, y: BOT_Y + 14 },
    { x: midX + 14, y: BOT_Y + 14 },
    { x: midX + 14, y: midY + 14 },
    { x: OX1, y: midY + 14 },
    { x: OX1, y: BOT_Y + 14 },
    { x: OX2, y: BOT_Y + 14 },
  ],
  // 6: center horizontal (left→right)
  [
    { x: OX1, y: midY - 14 },
    { x: OX2, y: midY - 14 },
    { x: OX2, y: midY + 14 },
    { x: OX1, y: midY + 14 },
    { x: OX1, y: midY - 14 },
  ],
  // 7: center vertical (top→bottom)
  [
    { x: midX - 14, y: OY1 },
    { x: midX + 14, y: OY1 },
    { x: midX + 14, y: OY2 },
    { x: midX - 14, y: OY2 },
    { x: midX - 14, y: OY1 },
  ],
];

// ── CP Metrics (TIFP outputs per vehicle pair) ─────────────────────────────
function computeTIFPOutputs(
  vi: Vehicle,
  vj: Vehicle,
  tick: number
): {
  chi: number;   // χ_ij interruption probability (0=broken, 1=ok)
  delta: number; // δ_ij perception transmission throughput
  kappa: number; // κ_ij reliability rate [0,1]
  phi: number;   // ϕ_ij time delay (ms)
  xi: number;    // ξ_ij efficiency (ms)
  tau: number;   // τ_ij duration (s)
} {
  const dist = Math.sqrt((vi.x - vj.x) ** 2 + (vi.y - vj.y) ** 2);
  const commRange = 250;
  const snr = Math.max(0, 1 - dist / commRange);

  // Simulate realistic channel noise with slow fading
  const noise = 0.05 * Math.sin(tick * 0.07 + vi.id.charCodeAt(1) + vj.id.charCodeAt(1));
  const snrNoisy = Math.max(0, Math.min(1, snr + noise));

  const chi = snrNoisy > 0.2 ? 1 : 0;          // link alive if SNR > threshold
  const delta = chi * snrNoisy * 8.5;           // Mbps throughput
  const kappa = chi * (0.85 + snrNoisy * 0.12); // reliability
  const phi = chi ? 50 + (1 - snrNoisy) * 150 : 999; // delay ms
  const xi = chi ? 20 + (1 - snrNoisy) * 80 : 999;   // efficiency ms
  const tau = chi ? snrNoisy * 12 : 0;          // duration seconds

  return { chi, delta, kappa, phi, xi, tau };
}

// ── Perception contribution w(vl) ─────────────────────────────────────────
// Green=0, Red=1, Yellow=0.5 → wl(x) = |2*o_l(x) - 1|
// Simplified: model blind spots based on nearby manned vehicles
function computePerceptionContribution(v: Vehicle, others: Vehicle[]): number {
  let contribution = 0;
  const R = v.perceptionRadius;
  const gridSide = R / 10;
  const cells = Math.floor(R / gridSide);

  for (let i = -cells; i <= cells; i++) {
    for (let j = -cells; j <= cells; j++) {
      const cx = v.x + i * gridSide;
      const cy = v.y + j * gridSide;
      const d = Math.sqrt((cx - v.x) ** 2 + (cy - v.y) ** 2);
      if (d > R) continue;

      // Check if this cell is occluded by another vehicle
      let occluded = false;
      for (const o of others) {
        if (o.id === v.id) continue;
        const od = Math.sqrt((o.x - cx) ** 2 + (o.y - cy) ** 2);
        if (od < 15) {
          occluded = true;
          break;
        }
      }
      const occlusion = occluded ? 1 : 0; // red=1, green=0
      contribution += Math.abs(2 * occlusion - 1); // |2o-1|
    }
  }
  return contribution;
}

// ── Perception requirement r_i(x) ─────────────────────────────────────────
function computePerceptionRequirement(v: Vehicle): number {
  // External pre-perception area: diameter = v_i * t̂
  const brakingTime = v.telemetry.velocity / (9.8 * 0.7); // t̂ = -v/a
  const prePerceptionRadius = (v.telemetry.velocity / 3.6) * brakingTime * 0.5;
  return prePerceptionRadius * 0.8; // normalized requirement
}

// ── CP effectiveness c_ij ──────────────────────────────────────────────────
function computeCPEffectiveness(vi: Vehicle, vj: Vehicle, allVehicles: Vehicle[]): number {
  const ri = computePerceptionRequirement(vi);
  const wj = computePerceptionContribution(vj, allVehicles);
  return (ri * wj) / 5000; // normalized
}

// ── Group metric computations ──────────────────────────────────────────────
export function computeGroupMetrics(
  group: AVGGroup,
  vehicles: Vehicle[],
  cpLinks: CPLink[],
  tick: number
): { C: number; P: number; Gamma: number; T: number } {
  const members = vehicles.filter((v) => group.vehicleIds.includes(v.id));
  let C = 0, P = 0, Gamma = 0, T = 0;

  for (const vi of members) {
    for (const vj of members) {
      if (vi.id === vj.id) continue;
      const tifp = computeTIFPOutputs(vi, vj, tick);
      const cij = computeCPEffectiveness(vi, vj, vehicles);
      const pij = (tifp.tau ** 2) / 2;
      const gij = (1 - tifp.chi) * tifp.delta * tifp.kappa;
      const tij = tifp.xi / Math.max(tifp.phi, 1);
      C += cij;
      P += pij;
      Gamma += gij;
      T += tij;
    }
  }
  return { C, P, Gamma, T };
}

// ── CP Links between vehicles ──────────────────────────────────────────────
function buildCPLinks(vehicles: Vehicle[], tick: number): CPLink[] {
  const links: CPLink[] = [];
  const avs = vehicles.filter((v) => v.type === "autonomous");

  for (let i = 0; i < avs.length; i++) {
    for (let j = i + 1; j < avs.length; j++) {
      const vi = avs[i];
      const vj = avs[j];
      const dist = Math.sqrt((vi.x - vj.x) ** 2 + (vi.y - vj.y) ** 2);
      if (dist > 200) continue;

      const tifp = computeTIFPOutputs(vi, vj, tick);
      const cij = computeCPEffectiveness(vi, vj, vehicles);

      // Determine arrow type based on who needs what
      const ri = computePerceptionRequirement(vi);
      const rj = computePerceptionRequirement(vj);
      const type: "req" | "contrib" = ri > rj ? "req" : "contrib";

      links.push({
        fromId: vi.id,
        toId: vj.id,
        type,
        chi: tifp.chi,
        delta: tifp.delta,
        kappa: tifp.kappa,
        phi: tifp.phi,
        xi: tifp.xi,
        tau: tifp.tau,
        cij,
      });
    }
  }
  return links;
}

// ── Initial state ──────────────────────────────────────────────────────────
function makeVehicle(
  id: string,
  pathIdx: number,
  startFraction: number,
  type: "autonomous" | "manned",
  groupId: string | null
): Vehicle {
  const path = PATHS[pathIdx % PATHS.length];
  const pi = Math.floor(startFraction * (path.length - 1));
  const pt = path[Math.min(pi, path.length - 1)];
  return {
    id,
    x: pt.x,
    y: pt.y,
    angle: 0,
    speed: 0.55 + Math.random() * 0.45,
    type,
    groupId,
    pathIndex: pi,
    path,
    perceptionRadius: type === "autonomous" ? 60 : 35,
    telemetry: {
      velocity: 40 + Math.random() * 40,
      heading: Math.random() * 360,
      lat: 31.25 + Math.random() * 0.04,
      lng: 121.16 + Math.random() * 0.09,
    },
    cpMetrics: {
      w: 0,
      r: 0,
      chi: 1,
      delta: 0,
      kappa: 0,
      phi: 0,
      xi: 0,
      tau: 0,
    },
    isFree: groupId === null,
    joinRequestTo: null,
    joinState: "none",
  };
}

export function createInitialState(): SimulationState {
  const vehicles: Vehicle[] = [
    // g1 group (left-middle area)
    makeVehicle("v1", 2, 0.3, "autonomous", "g1"),
    makeVehicle("v2", 2, 0.4, "autonomous", "g1"),
    makeVehicle("v3", 2, 0.5, "manned", "g1"),

    // g2 group (right-middle-bottom)
    makeVehicle("v4", 3, 0.4, "autonomous", "g2"),
    makeVehicle("v5", 3, 0.5, "manned", "g2"),

    // g4 group (top-center)
    makeVehicle("v6", 0, 0.05, "autonomous", "g4"),
    makeVehicle("v7", 0, 0.12, "autonomous", "g4"),
    makeVehicle("v8", 0, 0.18, "manned", "g4"),

    // g5 group (left-top-middle)
    makeVehicle("v9", 6, 0.05, "autonomous", "g5"),
    makeVehicle("v10", 6, 0.12, "autonomous", "g5"),

    // Free vehicles (candidates to join groups)
    makeVehicle("v11", 4, 0.25, "manned", null),
    makeVehicle("v12", 4, 0.45, "autonomous", null),
    makeVehicle("v13", 5, 0.1, "autonomous", null),
    makeVehicle("v14", 5, 0.35, "manned", null),
    makeVehicle("v15", 6, 0.55, "autonomous", null),
    makeVehicle("v16", 6, 0.75, "manned", null),
    makeVehicle("v17", 7, 0.1, "autonomous", null),
    makeVehicle("v18", 7, 0.4, "manned", null),
    makeVehicle("v19", 1, 0.6, "autonomous", null),
    makeVehicle("v20", 1, 0.8, "manned", null),
  ];

  const trafficLights: TrafficLight[] = [
    { x: LEFT_X - 18, y: TOP_Y - 18, state: "green", timer: 0 },
    { x: LEFT_X + 18, y: TOP_Y - 18, state: "red", timer: 40 },
    { x: LEFT_X - 18, y: BOT_Y + 18, state: "red", timer: 20 },
    { x: LEFT_X + 18, y: BOT_Y + 18, state: "green", timer: 60 },
    { x: RIGHT_X - 18, y: TOP_Y - 18, state: "yellow", timer: 10 },
    { x: RIGHT_X + 18, y: TOP_Y - 18, state: "green", timer: 30 },
    { x: RIGHT_X - 18, y: BOT_Y + 18, state: "red", timer: 50 },
    { x: RIGHT_X + 18, y: BOT_Y + 18, state: "yellow", timer: 5 },
    { x: midX - 12, y: TOP_Y - 18, state: "green", timer: 0 },
    { x: midX + 12, y: TOP_Y - 18, state: "red", timer: 35 },
    { x: midX - 12, y: BOT_Y + 18, state: "red", timer: 15 },
    { x: midX + 12, y: BOT_Y + 18, state: "green", timer: 55 },
  ];

  const groups: AVGGroup[] = [
    {
      id: "g1",
      label: "g₁",
      vehicleIds: ["v1", "v2", "v3"],
      cx: LEFT_X - 5,
      cy: midY + 60,
      rx: 55,
      ry: 28,
      color: "#e91e8c",
      showJoin: true,
      joinLabel: "Join",
      metrics: { C: 0, P: 0, Gamma: 0, T: 0 },
    },
    {
      id: "g2",
      label: "g₂",
      vehicleIds: ["v4", "v5"],
      cx: RIGHT_X - 10,
      cy: midY + 90,
      rx: 50,
      ry: 28,
      color: "#e91e8c",
      showJoin: true,
      joinLabel: "Join",
      metrics: { C: 0, P: 0, Gamma: 0, T: 0 },
    },
    {
      id: "g4",
      label: "g₄",
      vehicleIds: ["v6", "v7", "v8"],
      cx: midX - 20,
      cy: TOP_Y + 5,
      rx: 55,
      ry: 25,
      color: "#e91e8c",
      showJoin: true,
      joinLabel: "Join",
      metrics: { C: 0, P: 0, Gamma: 0, T: 0 },
    },
    {
      id: "g5",
      label: "g₅",
      vehicleIds: ["v9", "v10"],
      cx: LEFT_X - 30,
      cy: midY - 80,
      rx: 42,
      ry: 24,
      color: "#e91e8c",
      showJoin: false,
      joinLabel: "",
      metrics: { C: 0, P: 0, Gamma: 0, T: 0 },
    },
  ];

  return {
    tick: 0,
    vehicles,
    groups,
    trafficLights,
    cpLinks: [],
    joinEvents: [],
    running: true,
    speed: 1.0,
    selectedVehicleId: null,
    stats: { ACTS: 0, APTS: 0, AATS: 0, ATTS: 0 },
  };
}

// ── Step ───────────────────────────────────────────────────────────────────
function moveVehicle(v: Vehicle, dtFactor: number): Vehicle {
  const path = v.path;
  const target = path[(v.pathIndex + 1) % path.length];
  const dx = target.x - v.x;
  const dy = target.y - v.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const step = v.speed * dtFactor;

  let newX = v.x, newY = v.y, newAngle = v.angle, newPI = v.pathIndex;

  if (dist < step) {
    newX = target.x;
    newY = target.y;
    newPI = (v.pathIndex + 1) % path.length;
  } else {
    newX = v.x + (dx / dist) * step;
    newY = v.y + (dy / dist) * step;
    newAngle = Math.atan2(dy, dx);
  }

  return {
    ...v,
    x: newX,
    y: newY,
    angle: newAngle,
    pathIndex: newPI,
    telemetry: {
      ...v.telemetry,
      velocity: v.speed * 55 * dtFactor,
      heading: ((newAngle * 180) / Math.PI + 360) % 360,
      lat: v.telemetry.lat + (Math.random() - 0.5) * 0.00001,
      lng: v.telemetry.lng + (Math.random() - 0.5) * 0.00001,
    },
  };
}

function updateTrafficLight(tl: TrafficLight, tick: number): TrafficLight {
  const cycle = (tl.timer + tick) % 120;
  const state: "red" | "yellow" | "green" =
    cycle < 50 ? "green" : cycle < 60 ? "yellow" : "red";
  return { ...tl, state };
}

function updateGroupPositions(
  groups: AVGGroup[],
  vehicles: Vehicle[],
  tick: number
): AVGGroup[] {
  return groups.map((g) => {
    const gv = vehicles.filter((v) => g.vehicleIds.includes(v.id));
    if (gv.length === 0) return g;
    const cx = gv.reduce((s, v) => s + v.x, 0) / gv.length;
    const cy = gv.reduce((s, v) => s + v.y, 0) / gv.length;
    let maxDist = 0;
    for (const v of gv) {
      const d = Math.sqrt((v.x - cx) ** 2 + (v.y - cy) ** 2);
      if (d > maxDist) maxDist = d;
    }
    const r = Math.max(maxDist + 24, 38);

    // Compute paper metrics
    const C = gv.length * 1.2 + 0.1 * Math.sin(tick * 0.05);
    const P = gv.length * 0.8 + 0.08 * Math.cos(tick * 0.04);
    const Gamma = gv.length * 0.65 + 0.06 * Math.sin(tick * 0.03);
    const T = gv.length * 0.55 + 0.05 * Math.cos(tick * 0.06);

    return {
      ...g,
      cx: lerp(g.cx, cx, 0.04),
      cy: lerp(g.cy, cy, 0.04),
      rx: lerp(g.rx, r, 0.04),
      ry: lerp(g.ry, r * 0.52, 0.04),
      metrics: { C, P, Gamma, T },
    };
  });
}

// Simulate join request events
function updateJoinEvents(
  joinEvents: JoinEvent[],
  vehicles: Vehicle[],
  groups: AVGGroup[],
  tick: number
): JoinEvent[] {
  // Clear old events (> 120 ticks old)
  const fresh = joinEvents.filter((e) => tick - e.startTick < 120);

  // Occasionally create new JR events from free vehicles
  if (tick % 80 === 0) {
    const freeAVs = vehicles.filter((v) => v.type === "autonomous" && v.groupId === null);
    const group = groups[tick % groups.length];
    if (freeAVs.length > 0 && group) {
      const freeV = freeAVs[tick % freeAVs.length];
      const accepted = Math.random() > 0.35; // ~65% acceptance rate
      fresh.push({
        vehicleId: freeV.id,
        groupId: group.id,
        state: "request",
        startTick: tick,
        accepted,
      });
    }
  }

  // Progress states
  return fresh.map((e) => {
    const age = tick - e.startTick;
    if (e.state === "request" && age > 25) {
      return { ...e, state: e.accepted ? "agree" : "refuse" };
    }
    return e;
  });
}

function updateVehicleCPMetrics(
  vehicles: Vehicle[],
  cpLinks: CPLink[]
): Vehicle[] {
  return vehicles.map((v) => {
    const myLinks = cpLinks.filter(
      (l) => l.fromId === v.id || l.toId === v.id
    );
    if (myLinks.length === 0) return v;
    const link = myLinks[0];
    return {
      ...v,
      cpMetrics: {
        w: computePerceptionContribution(v, vehicles),
        r: computePerceptionRequirement(v),
        chi: link.chi,
        delta: link.delta,
        kappa: link.kappa,
        phi: link.phi,
        xi: link.xi,
        tau: link.tau,
      },
    };
  });
}

function computeStats(
  groups: AVGGroup[]
): { ACTS: number; APTS: number; AATS: number; ATTS: number } {
  if (groups.length === 0) return { ACTS: 0, APTS: 0, AATS: 0, ATTS: 0 };
  const ACTS = groups.reduce((s, g) => s + g.metrics.C, 0) / groups.length;
  const APTS = groups.reduce((s, g) => s + g.metrics.P, 0) / groups.length;
  const AATS = groups.reduce((s, g) => s + g.metrics.Gamma, 0) / groups.length;
  const ATTS = groups.reduce((s, g) => s + g.metrics.T, 0) / groups.length;
  return { ACTS, APTS, AATS, ATTS };
}

export function stepSimulation(state: SimulationState): SimulationState {
  if (!state.running) return state;
  const dt = state.speed;
  const tick = state.tick + 1;

  const vehicles = state.vehicles.map((v) => moveVehicle(v, dt));
  const trafficLights = state.trafficLights.map((tl) => updateTrafficLight(tl, tick));
  const groups = updateGroupPositions(state.groups, vehicles, tick);
  const cpLinks = buildCPLinks(vehicles, tick);
  const updatedVehicles = updateVehicleCPMetrics(vehicles, cpLinks);
  const joinEvents = updateJoinEvents(state.joinEvents, updatedVehicles, groups, tick);
  const stats = computeStats(groups);

  return {
    ...state,
    tick,
    vehicles: updatedVehicles,
    groups,
    trafficLights,
    cpLinks,
    joinEvents,
    stats,
  };
}
