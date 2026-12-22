// Shared deck dimensions in metres. Forward is -Z.
export const desk = { x: 1.79, z: -0.93, width: 1.66, depth: 0.92, angle: 0.24 };
export const podium = { x: 0, z: -3.36, radius: 0.54, center: 1.47 };
export const lift = { z: 10, halfDoor: 1.1, halfCabin: 1.64, depth: 3.12 };
export const walkSpeed = 3.7;

type Point = { x: number; z: number };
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

function avoidDesks(p: Point) {
  for (const s of [-1, 1]) {
    const cos = Math.cos(desk.angle), sin = -s * Math.sin(desk.angle);
    const x = p.x - s * desk.x, z = p.z - desk.z;
    const u = cos * x - sin * z, v = sin * x + cos * z;
    const du = desk.width / 2 + 0.28 - Math.abs(u);
    const dv = desk.depth / 2 + 0.28 - Math.abs(v);
    if (du <= 0 || dv <= 0) continue;
    const pushU = du < dv ? Math.sign(u) * du : 0;
    const pushV = du >= dv ? Math.sign(v) * dv : 0;
    p.x += cos * pushU + sin * pushV;
    p.z += cos * pushV - sin * pushU;
  }
}

// Resolve against the actual sliding gap. The shoulders of the vestibule keep
// a comfortable viewing distance from the aft screens and guide diagonal entry.
export function walk(p: Point, dx: number, dz: number, open: number) {
  const cabinLimit = lift.z + lift.depth - 1.62;
  const vestibule = lift.z - 1.85;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.14));
  for (let i = 0; i < steps; i++) {
    const oldZ = p.z;
    // Stop squarely at the destination panel when walking up the aisle at
    // a slight angle. Deliberate lateral movement is still available.
    if (p.z < cabinLimit || dz <= Math.abs(dx) * 2) p.x = clamp(p.x + dx / steps, -6, 6);
    p.z = clamp(p.z + dz / steps, -5.02, cabinLimit);
    const gap = lift.halfDoor * open - 0.3;
    if (p.z > lift.z + 0.42) {
      p.x = clamp(p.x, -lift.halfCabin + 0.31, lift.halfCabin - 0.31);
    } else if (p.z > lift.z - 0.5 && Math.abs(p.x) > gap) {
      if (oldZ >= lift.z + 0.42) p.z = lift.z + 0.42;
      else if (oldZ <= lift.z - 0.5 || gap <= 0) p.z = lift.z - 0.5;
      else p.x = clamp(p.x, -gap, gap);
    }
    if (p.z > vestibule && p.z <= lift.z - 0.5) {
      const shoulder = 1.58 - (p.z - vestibule) * 0.48;
      if (Math.abs(p.x) > shoulder) {
        if (oldZ <= vestibule) p.z = vestibule;
        else p.x = clamp(p.x, -shoulder, shoulder);
      }
    }
    avoidDesks(p);
    const r = Math.hypot(p.x, p.z - podium.z);
    if (!r) p.z = podium.z + podium.radius + 0.28;
    else if (r < podium.radius + 0.28) {
      p.x = p.x * (podium.radius + 0.28) / r;
      p.z = podium.z + (p.z - podium.z) * (podium.radius + 0.28) / r;
    }
  }
}
