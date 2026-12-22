// Deck 03, in metres. The lift opens onto a wide landing at the aft end.
export const cabinDoorZ = -2;
export const hallHalfWidth = 2.35;
export const landingZ = 7.25;
export const doorHalfWidth = 1.04;
export const imaniDoorZ = 4.2;

type Point = { x: number; z: number };
const clearance = 0.49;

// The crew cabins stay private even while a resident walks through a door.
// Only the door at the end of the hall connects two player-accessible areas.
export function walkResidence(p: Point, oldZ: number, open: number) {
  const near = cabinDoorZ + clearance, far = cabinDoorZ - clearance;
  if (p.z <= far) return;
  const side = hallHalfWidth - clearance;
  if (p.z < near) {
    const aperture = Math.max(0, doorHalfWidth * open - 0.29);
    if (aperture > 0 && Math.abs(p.x) <= aperture) return;
    if (oldZ <= far) p.z = far;
    else if (oldZ >= near) p.z = near;
    else p.x = Math.sign(p.x) * aperture;
    return;
  }
  const junction = landingZ + clearance;
  if (p.z < junction && Math.abs(p.x) > side) {
    if (oldZ >= junction) p.z = junction;
    else p.x = Math.sign(p.x) * side;
  }
}

// Floor placement must respect the same walls as foot traffic. Leave the
// entrance and Imani’s route to the lift free of bulky objects.
export function canPlaceResidential(x: number, z: number, radius: number) {
  if (z < cabinDoorZ) return z + radius < cabinDoorZ - 0.58;
  if (z - radius < cabinDoorZ + 0.7 || Math.abs(x) + radius > hallHalfWidth - 0.3) return false;
  return radius < 0.24 || (x + radius < -0.1 && Math.abs(z - imaniDoorZ) > radius + 0.75);
}
