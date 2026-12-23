import * as T from "three";
import { decal, Model, texture } from "./model";
import { rooms, roomList, type Room } from "./room";
import { atDoor, inCabin, lift } from "./locations";
import { graphite, cream, light, pearl, slate, cyan, ivory } from "./finishes";
import { sign, slidingDoors } from "./doors";

// Keep the landing trim continuous on either side of the doors.
function trim(m: Model, aft: T.Group, id: Room) {
  const end = rooms[id].halfWidth;
  for (const side of [-1, 1]) {
    const x = side * (1.4 + end) / 2;
    m.box(aft, slate, x, 0.45, 0.23, end - 1.4, 0.9, 0.09);
    m.strip(aft, light, x, 0.9, 0.29, end - 1.4, 0.03, 0.03);
    for (let i = 0; i < 3; i++) {
      m.box(aft, i === 1 ? ivory : slate, side * (end - 0.12 - i * 0.19), 2.7, 0.23, 0.085, 5.4, 0.12, 0.025);
    }
  }
}

export function buildLift(m: Model, aft: T.Group, id: Room) {
  if (id !== "bridge") trim(m, aft, id);
  const w = lift.halfCabin, d = lift.depth;
  for (const s of [-1, 1]) {
    m.box(aft, cream, s * 4.61, 2.7, 0, 7, 5.44, 0.39);
    // Door pockets sit behind the two rounded jambs.
    m.box(aft, graphite, s * 1.25, 1.6, 0.16, 0.31, 3.28, 0.38, 0.089);
    m.box(aft, cream, s * 1.25, 1.59, 0.28, 0.265, 3.22, 0.29, 0.093);
    m.strip(aft, light, s * 1.114, 1.51, 0.335, 0.039, 2.97, 0.067);
    m.pool(aft, cyan, 0.43, s * 1.12, 1.51, 0.397, 0.48, 4.8);
    m.box(aft, slate, s * w, 1.55, -d / 2, 0.16, 3.2, d + 0.08);
    m.box(aft, pearl, s * (w - 0.085), 1.89, -d / 2, 0.14, 1.59, d - 0.18, 0.06);
    m.box(aft, graphite, s * (w - 0.18), 0.99, -d / 2, 0.08, 0.086, d - 0.37, 0.032);
    m.strip(aft, light, s * (w - 0.165), 0.14, -d / 2, 0.02, 0.035, d - 0.15);
    m.pool(aft, 0, 0.55, s * 1.29, 0.022, 0.27, 1.2, 1.1).rotation.x = -Math.PI / 2;
    m.box(aft, cream, s * 1.42, 1.48, -0.24, 0.67, 3.1, 0.15);
  }
  m.box(aft, cream, 0, 4.19, 0, 2.26, 2.57, 0.45);
  m.box(aft, graphite, 0, 3.14, 0.13, 2.79, 0.53, 0.5, 0.12);
  decal(aft, sign(rooms[id].deck + " / " + rooms[id].sign), 0, 3.15, 0.385, 2.01, 0.335);
  m.box(aft, graphite, 0, -0.064, -d / 2, 3.4, 0.12, d + 0.21);
  m.box(aft, pearl, 0, -0.009, -d / 2, 2.85, 0.036, d - 0.26, 0.013);
  m.box(aft, slate, 0, 1.56, -d, 3.4, 3.2, 0.28);
  m.box(aft, cream, 0, 1.6, -d + 0.15, 2.22, 2.61, 0.14, 0.068);
  // Each illuminated key is a separate surface. Project the same faces
  // for keyboard focus and touch targets when the player enters the car.
  m.box(aft, graphite, 0, 1.65, -d + 0.232, 1.275, 1.175, 0.132, 0.064);
  m.box(aft, 0x101e2b, 0, 1.65, -d + 0.291, 1.187, 1.089, 0.055, 0.027);
  const buttons = roomList.map((deck, i) => {
    const current = deck === id, y = 2.01 - 0.24 * i;
    const label = texture(864, 152, c => {
      c.fillStyle = current ? "#184143" : "#152c3c";
      c.fillRect(0, 0, 864, 152);
      c.fillStyle = current ? "#84ffe5" : "#ffc17a";
      c.fillRect(0, 0, 9, 152);
      c.font = "bold 74px monospace";
      c.fillText(rooms[deck].deck, 42, 102);
      c.fillStyle = "#628993";
      c.fillRect(165, 31, 3, 90);
      c.fillStyle = current ? "#a0ffe9" : "#f0faff";
      c.font = "bold 52px sans-serif";
      c.fillText(rooms[deck].name, 200, 94, 543);
      c.beginPath(); c.arc(793, 76, 19, 0, Math.PI * 2);
      c.strokeStyle = current ? "#91ffe0" : "#89acbd";
      c.lineWidth = 5; c.stroke();
      if (current) { c.beginPath(); c.arc(793, 76, 10, 0, Math.PI * 2); c.fill(); }
    });
    m.box(aft, current ? cyan : slate, 0, y, -d + 0.332, 1.117, 0.218, 0.057, 0.025);
    const surface = decal(aft, label, 0, y, -d + 0.362, 1.082, 0.19);
    return { deck, surface };
  });
  m.box(aft, graphite, 0, 3.17, -d / 2, 3.4, 0.29, d);
  for (let i = -1; i <= 1; i++) m.strip(aft, light, i * 0.85, 3.01, -d / 2, 0.6, 0.06, 2.39);

  const doors = slidingDoors(aft, lift.halfDoor);
  let called = false, traveling = false, transit = 0;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  return {
    buttons,
    call() { called = true; },
    ride(position: T.Vector3) {
      if (!inCabin(position)) return;
      traveling = true;
      transit = reduced.matches ? 0 : 0.87;
      position.set(0, 1.65, lift.z + 1.45);
    },
    get traveling() { return traveling; },
    get open() { return doors.open; },
    step(p: T.Vector3, dt: number, crewCall = false) {
      if (atDoor(p)) called = false;
      const moving = doors.step(!traveling && (called || crewCall || atDoor(p)), dt);
      if (traveling && !moving) {
        transit -= dt;
        if (transit > 0) return "moving";
        traveling = false;
        return "arrived";
      }
      return moving ? "moving" : "idle";
    },
  };
}
