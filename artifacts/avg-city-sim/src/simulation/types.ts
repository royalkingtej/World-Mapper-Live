export type VehicleType = "autonomous" | "manned";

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
  color: string;
  telemetry: {
    velocity: number;
    heading: number;
    lat: number;
    lng: number;
  };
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
  joinX: number;
  joinY: number;
}

export interface TrafficLight {
  x: number;
  y: number;
  state: "red" | "yellow" | "green";
  timer: number;
}

export interface SimulationState {
  tick: number;
  vehicles: Vehicle[];
  groups: AVGGroup[];
  trafficLights: TrafficLight[];
  running: boolean;
  speed: number;
  selectedVehicleId: string | null;
}
