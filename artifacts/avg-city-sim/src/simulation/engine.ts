import type { Vehicle, AVGGroup, TrafficLight, SimulationState } from "./types";

const CANVAS_W = 780;
const CANVAS_H = 780;

const ROAD_W = 52;
const MID_X = CANVAS_W / 2;
const MID_Y = CANVAS_H / 2;

export const GRID = {
  midX: MID_X,
  midY: MID_Y,
  roadW: ROAD_W,
  canvasW: CANVAS_W,
  canvasH: CANVAS_H,
};

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function pathLoop(points: { x: number; y: number }[]) {
  return [...points, points[0]];
}

const outerRoadX1 = 60;
const outerRoadX2 = CANVAS_W - 60;
const outerRoadY1 = 60;
const outerRoadY2 = CANVAS_H - 60;

const innerX1 = MID_X - ROAD_W / 2;
const innerX2 = MID_X + ROAD_W / 2;
const innerY1 = MID_Y - ROAD_W / 2;
const innerY2 = MID_Y + ROAD_W / 2;

const leftRoadX = 200;
const rightRoadX = 580;
const topRoadY = 200;
const bottomRoadY = 580;

// Waypoint paths for vehicles
const PATHS: { x: number; y: number }[][] = [
  // Outer loop clockwise (top)
  pathLoop([
    { x: leftRoadX - 12, y: outerRoadY1 },
    { x: rightRoadX + 12, y: outerRoadY1 },
    { x: rightRoadX + 12, y: outerRoadY2 },
    { x: leftRoadX - 12, y: outerRoadY2 },
  ]),
  // Outer loop counter-clockwise
  pathLoop([
    { x: leftRoadX + 12, y: outerRoadY1 },
    { x: leftRoadX + 12, y: outerRoadY2 },
    { x: rightRoadX - 12, y: outerRoadY2 },
    { x: rightRoadX - 12, y: outerRoadY1 },
  ]),
  // Left road top-bottom
  pathLoop([
    { x: leftRoadX - 12, y: outerRoadY1 },
    { x: leftRoadX - 12, y: topRoadY },
    { x: MID_X - 12, y: topRoadY },
    { x: MID_X - 12, y: outerRoadY2 },
    { x: leftRoadX - 12, y: outerRoadY2 },
  ]),
  // Right vertical road
  pathLoop([
    { x: rightRoadX + 12, y: outerRoadY1 },
    { x: rightRoadX + 12, y: bottomRoadY },
    { x: MID_X + 12, y: bottomRoadY },
    { x: MID_X + 12, y: outerRoadY1 },
  ]),
  // Top horizontal road
  pathLoop([
    { x: outerRoadX1, y: topRoadY - 12 },
    { x: MID_X - 12, y: topRoadY - 12 },
    { x: MID_X - 12, y: MID_Y - 12 },
    { x: outerRoadX2, y: MID_Y - 12 },
    { x: outerRoadX2, y: topRoadY - 12 },
  ]),
  // Bottom horizontal
  pathLoop([
    { x: outerRoadX1, y: bottomRoadY + 12 },
    { x: outerRoadX2, y: bottomRoadY + 12 },
    { x: outerRoadX2, y: MID_Y + 12 },
    { x: MID_X + 12, y: MID_Y + 12 },
    { x: MID_X + 12, y: bottomRoadY + 12 },
  ]),
  // Center cross H
  pathLoop([
    { x: outerRoadX1, y: MID_Y - 12 },
    { x: outerRoadX2, y: MID_Y - 12 },
    { x: outerRoadX2, y: MID_Y + 12 },
    { x: outerRoadX1, y: MID_Y + 12 },
  ]),
  // Center cross V
  pathLoop([
    { x: MID_X - 12, y: outerRoadY1 },
    { x: MID_X + 12, y: outerRoadY1 },
    { x: MID_X + 12, y: outerRoadY2 },
    { x: MID_X - 12, y: outerRoadY2 },
  ]),
];

function randomPath(idx: number) {
  return PATHS[idx % PATHS.length];
}

function makeVehicle(
  id: string,
  pathIdx: number,
  startOffset: number,
  type: "autonomous" | "manned",
  groupId: string | null
): Vehicle {
  const path = randomPath(pathIdx);
  const pi = Math.floor(startOffset * path.length) % path.length;
  const pt = path[pi];
  return {
    id,
    x: pt.x,
    y: pt.y,
    angle: 0,
    speed: 0.6 + Math.random() * 0.5,
    type,
    groupId,
    pathIndex: pi,
    path,
    perceptionRadius: type === "autonomous" ? 55 : 35,
    color: type === "autonomous" ? "#1a7abf" : "#555",
    telemetry: {
      velocity: 30 + Math.random() * 20,
      heading: Math.random() * 360,
      lat: 28.6 + Math.random() * 0.01,
      lng: 77.2 + Math.random() * 0.01,
    },
  };
}

export function createInitialState(): SimulationState {
  const vehicles: Vehicle[] = [
    makeVehicle("v1", 0, 0.0, "autonomous", "g1"),
    makeVehicle("v2", 0, 0.15, "autonomous", "g1"),
    makeVehicle("v3", 0, 0.25, "manned", "g1"),

    makeVehicle("v4", 1, 0.1, "autonomous", "g2"),
    makeVehicle("v5", 1, 0.2, "manned", "g2"),

    makeVehicle("v6", 2, 0.0, "autonomous", "g4"),
    makeVehicle("v7", 2, 0.12, "autonomous", "g4"),
    makeVehicle("v8", 2, 0.22, "manned", "g4"),

    makeVehicle("v9", 3, 0.05, "autonomous", "g5"),
    makeVehicle("v10", 3, 0.18, "autonomous", "g5"),

    makeVehicle("v11", 4, 0.3, "manned", null),
    makeVehicle("v12", 4, 0.45, "autonomous", null),
    makeVehicle("v13", 5, 0.0, "autonomous", null),
    makeVehicle("v14", 5, 0.2, "manned", null),
    makeVehicle("v15", 6, 0.1, "autonomous", null),
    makeVehicle("v16", 6, 0.35, "manned", null),
    makeVehicle("v17", 7, 0.5, "autonomous", null),
    makeVehicle("v18", 7, 0.65, "manned", null),
    makeVehicle("v19", 0, 0.7, "autonomous", null),
    makeVehicle("v20", 1, 0.8, "manned", null),
  ];

  const trafficLights: TrafficLight[] = [
    { x: leftRoadX - 18, y: topRoadY - 18, state: "green", timer: 0 },
    { x: leftRoadX + 18, y: topRoadY - 18, state: "red", timer: 40 },
    { x: leftRoadX - 18, y: bottomRoadY + 18, state: "red", timer: 20 },
    { x: leftRoadX + 18, y: bottomRoadY + 18, state: "green", timer: 60 },
    { x: rightRoadX - 18, y: topRoadY - 18, state: "yellow", timer: 10 },
    { x: rightRoadX + 18, y: topRoadY - 18, state: "green", timer: 30 },
    { x: rightRoadX - 18, y: bottomRoadY + 18, state: "red", timer: 50 },
    { x: rightRoadX + 18, y: bottomRoadY + 18, state: "yellow", timer: 5 },
    { x: MID_X - 12, y: topRoadY - 18, state: "green", timer: 0 },
    { x: MID_X + 12, y: topRoadY - 18, state: "red", timer: 35 },
    { x: MID_X - 12, y: bottomRoadY + 18, state: "red", timer: 15 },
    { x: MID_X + 12, y: bottomRoadY + 18, state: "green", timer: 55 },
  ];

  const groups: AVGGroup[] = [
    {
      id: "g1",
      label: "g₁",
      vehicleIds: ["v1", "v2", "v3"],
      cx: leftRoadX - 5,
      cy: MID_Y + 60,
      rx: 55,
      ry: 28,
      color: "#e91e8c",
      showJoin: true,
      joinX: leftRoadX + 20,
      joinY: MID_Y + 20,
    },
    {
      id: "g2",
      label: "g₂",
      vehicleIds: ["v4", "v5"],
      cx: rightRoadX - 10,
      cy: MID_Y + 90,
      rx: 50,
      ry: 28,
      color: "#e91e8c",
      showJoin: true,
      joinX: rightRoadX - 40,
      joinY: MID_Y + 100,
    },
    {
      id: "g4",
      label: "g₄",
      vehicleIds: ["v6", "v7", "v8"],
      cx: MID_X - 20,
      cy: topRoadY + 5,
      rx: 55,
      ry: 25,
      color: "#e91e8c",
      showJoin: true,
      joinX: leftRoadX + 30,
      joinY: topRoadY + 10,
    },
    {
      id: "g5",
      label: "g₅",
      vehicleIds: ["v9", "v10"],
      cx: leftRoadX - 30,
      cy: MID_Y - 80,
      rx: 42,
      ry: 24,
      color: "#e91e8c",
      showJoin: false,
      joinX: 0,
      joinY: 0,
    },
  ];

  return {
    tick: 0,
    vehicles,
    groups,
    trafficLights,
    running: true,
    speed: 1.0,
    selectedVehicleId: null,
  };
}

function moveVehicleAlongPath(v: Vehicle, dtFactor: number): Vehicle {
  const path = v.path;
  const target = path[(v.pathIndex + 1) % path.length];
  const dx = target.x - v.x;
  const dy = target.y - v.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const step = v.speed * dtFactor;

  let newX = v.x;
  let newY = v.y;
  let newAngle = v.angle;
  let newPathIndex = v.pathIndex;

  if (dist < step) {
    newX = target.x;
    newY = target.y;
    newPathIndex = (v.pathIndex + 1) % path.length;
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
    pathIndex: newPathIndex,
    telemetry: {
      ...v.telemetry,
      velocity: v.speed * 50 * dtFactor,
      heading: ((newAngle * 180) / Math.PI + 360) % 360,
    },
  };
}

function updateTrafficLight(tl: TrafficLight, tick: number): TrafficLight {
  const cycle = (tl.timer + tick) % 120;
  let state: "red" | "yellow" | "green" = "green";
  if (cycle < 50) state = "green";
  else if (cycle < 60) state = "yellow";
  else state = "red";
  return { ...tl, state };
}

function updateGroupPositions(groups: AVGGroup[], vehicles: Vehicle[]): AVGGroup[] {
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
    const r = Math.max(maxDist + 22, 36);
    return {
      ...g,
      cx: lerp(g.cx, cx, 0.05),
      cy: lerp(g.cy, cy, 0.05),
      rx: lerp(g.rx, r, 0.05),
      ry: lerp(g.ry, r * 0.55, 0.05),
    };
  });
}

export function stepSimulation(state: SimulationState): SimulationState {
  if (!state.running) return state;
  const dtFactor = state.speed;
  const newVehicles = state.vehicles.map((v) => moveVehicleAlongPath(v, dtFactor));
  const newTrafficLights = state.trafficLights.map((tl) => updateTrafficLight(tl, state.tick));
  const newGroups = updateGroupPositions(state.groups, newVehicles);
  return {
    ...state,
    tick: state.tick + 1,
    vehicles: newVehicles,
    trafficLights: newTrafficLights,
    groups: newGroups,
  };
}
