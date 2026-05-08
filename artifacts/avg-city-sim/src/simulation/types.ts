export type VehicleType = "autonomous" | "manned";
export type TrafficState = "red" | "yellow" | "green";
export type JoinState = "none" | "request" | "agree" | "refuse";
export type CPLinkType = "req" | "contrib";

export interface CPMetrics {
  w: number;     // perception contribution w(v)
  r: number;     // perception requirement r(v)
  chi: number;   // χ_ij interruption probability
  delta: number; // δ_ij perception transmission throughput (Mbps)
  kappa: number; // κ_ij reliability rate [0,1]
  phi: number;   // ϕ_ij time delay (ms)
  xi: number;    // ξ_ij efficiency (ms)
  tau: number;   // τ_ij duration (s)
}

export interface Vehicle {
  id: string;
  x: number;
  y: number;
  angle: number;
  speed: number;
  type: VehicleType;
  groupId: string | null;
  pathIndex: number;
  path: { x: number; y: number }[];
  perceptionRadius: number;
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
    C: number;     // group contribution Σc_lk
    P: number;     // persistence Σp_lk = Στ²/2
    Gamma: number; // accessibility Σγ_lk = Σ(1-χ)δκ
    T: number;     // timeliness ΣΘ_lk = Σξ/ϕ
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
  groups: AVGGroup[];
  trafficLights: TrafficLight[];
  cpLinks: CPLink[];
  joinEvents: JoinEvent[];
  running: boolean;
  speed: number;
  selectedVehicleId: string | null;
  stats: {
    ACTS: number; // Avg Contribution Total Simulation
    APTS: number; // Avg Persistence Total Simulation
    AATS: number; // Avg Accessibility Total Simulation
    ATTS: number; // Avg Timeliness Total Simulation
  };
}
