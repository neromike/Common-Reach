import { rooms, type Room } from "./room";

// Shared deck dimensions in metres. Forward is -Z.
export const desk = { x: 1.79, z: -0.93, width: 1.66, depth: 0.92, angle: 0.24 };
export const podium = { x: 0, z: -3.36, radius: 0.54, center: 1.47 };
export const lift = { z: 10, halfDoor: 1.1, halfCabin: 1.64, depth: 3.12 };
export const walkSpeed = 3.7;

type Point = { x: number; z: number };
export type Solid = Point & { width: number; depth: number; angle?: number };

export function walkArea(id: Room, solids: Solid[]) {
  const bounds = rooms[id];
  return {
    width: id === "bridge" ? 6 : bounds.halfWidth - 0.5,
    forward: id === "bridge" ? -5.02 : bounds.front + 0.5,
    aft: lift.z - (id === "bridge" ? 1.85 : 1.05),
    pedestal: id === "bridge",
    solids: solids.map(o => ({
      ...o, cos: Math.cos(o.angle ?? 0), sin: Math.sin(o.angle ?? 0),
    })),
  };
}

export const bridgeArea = walkArea("bridge", [-1, 1].map(side => ({
  ...desk, x: side * desk.x, angle: -side * desk.angle,
})));
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
export const inCabin = (p: Point) => p.z > lift.z + 0.34;
export const atDoor = (p: Point) => p.z > lift.z - 2.5 && Math.abs(p.x) < 1.85;

// Limit horizontal perspective on wide displays without cropping the vertical
// view on portrait phones. Walking never changes the focal length.
export function fieldOfView(aspect: number) {
  const degrees = 180 / Math.PI;
  const limit = 2 * Math.atan(Math.tan(38 / degrees) / aspect) * degrees;
  return Math.min(limit, clamp(57 - (aspect - 0.7) * 8, 48, 60));
}

function avoidFurniture(p: Point, area: ReturnType<typeof walkArea>) {
  for (const { x, z, width, depth, cos, sin } of area.solids) {
    const u = cos * (p.x - x) - sin * (p.z - z);
    const v = sin * (p.x - x) + cos * (p.z - z);
    const du = width / 2 + 0.26 - Math.abs(u);
    const dv = depth / 2 + 0.26 - Math.abs(v);
    if (du <= 0 || dv <= 0) continue;
    const pushU = du < dv ? (u < 0 ? -du : du) : 0;
    const pushV = du >= dv ? (v < 0 ? -dv : dv) : 0;
    p.x += cos * pushU + sin * pushV;
    p.z += cos * pushV - sin * pushU;
  }
  if (area.pedestal) {
    const radius = podium.radius + 0.28;
    const r = Math.hypot(p.x, p.z - podium.z);
    if (!r) p.z = podium.z + radius;
    else if (r < radius) {
      p.x *= radius / r;
      p.z = podium.z + (p.z - podium.z) * radius / r;
    }
  }
}

// Resolve against the actual sliding gap. The shoulders of the vestibule keep
// a comfortable viewing distance from the aft screens and guide diagonal entry.
export function walk(p: Point, dx: number, dz: number, open: number, area = bridgeArea) {
  const cabinLimit = lift.z + lift.depth - 1.62;
  const vestibule = area.aft;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.14));
  for (let i = 0; i < steps; i++) {
    const oldZ = p.z;
    // Stop squarely at the destination panel when walking up the aisle at
    // a slight angle. Deliberate lateral movement is still available.
    if (p.z < cabinLimit || dz <= Math.abs(dx) * 2) p.x = clamp(p.x + dx / steps, -area.width, area.width);
    p.z = clamp(p.z + dz / steps, area.forward, cabinLimit);
    avoidFurniture(p, area);
    p.x = clamp(p.x, -area.width, area.width);
    p.z = Math.max(area.forward, p.z);
    const gap = lift.halfDoor * open - 0.3;
    if (p.z > lift.z + 0.42) {
      p.x = clamp(p.x, -lift.halfCabin + 0.31, lift.halfCabin - 0.31);
    } else if (p.z > lift.z - 0.5 && Math.abs(p.x) > gap) {
      if (oldZ >= lift.z + 0.42) p.z = lift.z + 0.42;
      else if (oldZ <= lift.z - 0.5 || gap <= 0) p.z = lift.z - 0.5;
      else p.x = clamp(p.x, -gap, gap);
    }
    if (p.z > vestibule && p.z <= lift.z - 0.5) {
      const shoulder = 1.58 - (p.z - vestibule) * 0.65 / (lift.z - 0.5 - vestibule);
      if (Math.abs(p.x) > shoulder) {
        if (oldZ <= vestibule) p.z = vestibule;
        else p.x = clamp(p.x, -shoulder, shoulder);
      }
    }
  }
}
