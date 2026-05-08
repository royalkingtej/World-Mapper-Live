export type VehicleType = "autonomous" | "manned";
export type TrafficState = "red" | "yellow" | "green";
export type JoinState = "none" | "request" | "agree" | "refuse";
export type CPLinkType = "req" | "contrib";
export type DrivingState =
  | "moving"       // normal cruising
  | "braking"      // slowing for car ahead
  | "yielding"     // stopped, waiting for car ahead to move
  | "red_light"    // stopped at red traffic light
  | "ped_yield"    // stopped for crossing pedestrian
  | "convoy";      // following group convoy

export interface CPMetrics {
  w: number;
  r: number;
  chi: number;
  delta: number;
  kappa: number;
  phi: number;
  xi: number;
  tau: number;
}

export interface Vehicle {
  id: string;
  x: number;
  y: number;
  angle: number;
  speed: number;          // current effective speed (can be < maxSpeed)
  maxSpeed: number;       // baseline cruising speed
  type: VehicleType;
  groupId: string | null;
  pathIndex: number;
  path: { x: number; y: number }[];
  perceptionRadius: number;
  drivingState: DrivingState;
  yieldingFor: string | null;  // vehicle/ped id we are yielding for
  hazardFlash: boolean;        // hazard lights blinking
  telemetry: {
    velocity: number;
    heading: number;
    lat: number;
    lng: number;
  };
  cpMetrics: CPMetrics;
  isFree: boolean;
  joinRequestTo: string | null;
  joinState: JoinState;
}

export interface Pedestrian {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: "waiting" | "crossing" | "done";
  waitTimer: number;
  crosswalkX: number;  // start X of crosswalk
  crosswalkY: number;  // start Y of crosswalk
  endX: number;
  endY: number;
  color: string;
}

export interface AVGGroup {
  id: string;
  label: string;
  vehicleIds: string[];
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  color: string;
  showJoin: boolean;
  joinLabel: string;
  metrics: {
    C: number;
    P: number;
    Gamma: number;
    T: number;
  };
}

export interface CPLink {
  fromId: string;
  toId: string;
  type: CPLinkType;
  chi: number;
  delta: number;
  kappa: number;
  phi: number;
  xi: number;
  tau: number;
  cij: number;
}

export interface JoinEvent {
  vehicleId: string;
  groupId: string;
  state: JoinState;
  startTick: number;
  accepted: boolean;
}

export interface TrafficLight {
  x: number;
  y: number;
  state: TrafficState;
  timer: number;
}

export interface SimulationState {
  tick: number;
  vehicles: Vehicle[];
  pedestrians: Pedestrian[];
  groups: AVGGroup[];
  trafficLights: TrafficLight[];
  cpLinks: CPLink[];
  joinEvents: JoinEvent[];
  running: boolean;
  speed: number;
  selectedVehicleId: string | null;
  stats: {
    ACTS: number;
    APTS: number;
    AATS: number;
    ATTS: number;
  };
}
