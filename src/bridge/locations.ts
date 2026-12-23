import { walkResidence } from "./residential";
import { rooms, type Room } from "./room";

// Shared deck dimensions in metres. Forward is -Z.
export const desk = { x: 2.02, z: -2.91, width: 1.66, depth: 0.92, angle: 0.24 };
export const forwardDesk = (side: number) => ({
  ...desk, x: side * desk.x, z: side ? desk.z : desk.z - 0.26, angle: -side * desk.angle,
});
export const bridgeStart = { x: -1.22, z: rooms.bridge.start };
export const podium = { x: -4.18, z: -1.18, radius: 0.54, center: 1.47 };
export const lift = { z: 10, halfDoor: 1.1, halfCabin: 1.64, depth: 3.12 };
export const office = { x: rooms.bridge.halfWidth, z: 4.15, halfDoor: 1.18, halfWidth: 4.2, length: 8.8 };
export const commandSeat = { x: 0, z: (rooms.bridge.front + lift.z) / 2 };
export const walkSpeed = 3.7, runSpeed = 6.65;

type Point = { x: number; z: number };
export type Solid = Point & { width: number; depth: number; angle?: number };

export function walkArea(id: Room, solids: Solid[]) {
  const bounds = rooms[id];
  const furniture = id === "bridge" ? [
    ...[-1, 0, 1].map(forwardDesk),
    ...solids,
  ] : solids;
  return {
    width: bounds.halfWidth - 0.56,
    forward: id === "bridge" ? -5.02 : bounds.front + 0.5,
    aft: lift.z - (id === "bridge" ? 1.85 : 1.05),
    bridge: id === "bridge",
    quarters: id === "quarters",
    solids: furniture.map(o => ({
      ...o, cos: Math.cos(o.angle ?? 0), sin: Math.sin(o.angle ?? 0),
    })),
  };
}

const bridgeArea = walkArea("bridge", []);
export const inOffice = (p: Point) => p.x > office.x;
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
  if (area.bridge) {
    const radius = podium.radius + 0.28;
    const r = Math.hypot(p.x - podium.x, p.z - podium.z);
    if (!r) p.z = podium.z + radius;
    else if (r < radius) {
      p.x = podium.x + (p.x - podium.x) * radius / r;
      p.z = podium.z + (p.z - podium.z) * radius / r;
    }
  }
}

// The captain's room faces starboard. Crossing the common wall is only
// possible within the open part of the door, in either direction.
function officeWalls(p: Point, oldX: number, open: number) {
  const limit = office.x - 0.56;
  if (p.x <= limit) return;
  if (p.x < office.x + 0.56) {
    const gap = office.halfDoor * open - 0.29;
    if (Math.abs(p.z - office.z) > gap) {
      if (oldX <= limit) p.x = limit;
      else if (oldX >= office.x + 0.56) p.x = office.x + 0.56;
      else p.z = clamp(p.z, office.z - gap, office.z + gap);
    }
  } else {
    const edge = office.halfWidth - 0.55;
    p.z = clamp(p.z, office.z - edge, office.z + edge);
  }
}

// Resolve against the actual sliding gap. The shoulders of the vestibule keep
// a comfortable viewing distance from the aft screens and guide diagonal entry.
export function walk(p: Point, dx: number, dz: number, open: number, area = bridgeArea, doorOpen = 0) {
  const cabinLimit = lift.z + lift.depth - 1.62;
  const vestibule = area.aft;
  const right = area.bridge ? office.x + office.length - 0.55 : area.width;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.14));
  for (let i = 0; i < steps; i++) {
    const oldZ = p.z, oldX = p.x;
    // Stop squarely at the destination panel when walking up the aisle at
    // a slight angle. Deliberate lateral movement is still available.
    if (p.z < cabinLimit || dz <= Math.abs(dx) * 2) p.x = clamp(p.x + dx / steps, -area.width, right);
    p.z = clamp(p.z + dz / steps, area.forward, cabinLimit);
    avoidFurniture(p, area);
    p.x = clamp(p.x, -area.width, right);
    p.z = Math.max(area.forward, p.z);
    if (area.bridge) officeWalls(p, oldX, doorOpen);
    if (area.quarters) walkResidence(p, oldZ, doorOpen);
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

// Start just beyond the cushion. If a table blocks the way, slide along
// the seat to the nearest clear aisle, preferring the side we approached.
export function standFromSeat(seat: Solid, yaw: number, origin: Point, area: ReturnType<typeof walkArea>) {
  const sin = Math.sin(yaw), cos = Math.cos(yaw);
  const side = (origin.x - seat.x) * cos - (origin.z - seat.z) * sin < 0 ? -1 : 1;
  const forward = seat.depth / 2 + 0.31;
  for (let i = 0; i <= 16; i++) {
    const offset = side * 0.21 * Math.ceil(i / 2) * (i % 2 ? 1 : -1);
    const x = seat.x - forward * sin + offset * cos;
    const z = seat.z - forward * cos - offset * sin;
    const p = { x, z };
    walk(p, 0, 0, 0, area);
    if (Math.hypot(p.x - x, p.z - z) > 0.001) continue;
    walk(p, -sin * 0.38, -cos * 0.38, 0, area);
    if (Math.hypot(p.x - x + sin * 0.38, p.z - z + cos * 0.38) < 0.001) return { x, z };
  }
  return origin;
}
