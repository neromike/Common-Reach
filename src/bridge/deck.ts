import * as T from "three";
import { consoleDesk, instrument, type Readouts } from "./instruments";
import { decal, group, Model } from "./model";
import { interior, cream, walnut, oak, light, linen } from "./interior";
import { workroom } from "./workroom";
import { quarters } from "./quarters";
import { lounge } from "./lounge";
import type { Room, RoomPlan } from "./room";
import { furnish } from "./garden";
import { buildLift } from "./lift";
import { lift, walkArea, bridgeArea } from "./locations";
import { positions } from "./consoles";

function wallStation(m: Model, aft: T.Group, side: number) {
  const bay = group(aft, side * 3.08, 1.56, 0.22);
  m.box(bay, linen, 0, 0.24, 0, 2.69, 3.55, 0.16, 0.072);
  m.box(bay, walnut, 0, 0.07, 0.09, 1.62, 1.09, 0.125, 0.059);
  m.box(bay, 0x252121, 0, 0.07, 0.15, 1.48, 0.98, 0.064, 0.031);
  const face = instrument(side < 0 ? "aftLeft" : "aftRight", true);
  const display = decal(bay, face.map, 0, 0.07, 0.184, 1.376, 0.86);
  m.box(bay, oak, 0, -0.65, 0.27, 2.12, 0.10, 0.61, 0.049);
  m.box(bay, walnut, 0, -0.99, 0.17, 1.8, 0.62, 0.36, 0.056);
  m.strip(bay, light, 0, -0.735, 0.34, 1.73, 0.03, 0.021);
  m.pool(bay, 0, 0.68, 0, -1.545, 0.24, 3.65, 1.62).rotation.x = -Math.PI / 2;
  for (const s of [-1, 1]) {
    m.box(bay, oak, s * 0.436, -1, 0.345, 0.85, 0.51, 0.044, 0.017);
    m.box(bay, cream, s * 1.08, 0.25, 0.11, 0.073, 2.03, 0.14, 0.03);
    m.strip(bay, light, s * 1.08, 0.25, 0.18, 0.052, 1.95, 0.027);
    m.pool(bay, 0xffc766, 0.47, s * 1.08, 0.25, 0.19, 0.85, 3.3);
  }
  // Fluted wall and suspended reading light.
  for (let i = 0; i < 21; i++) {
    const x = side * (1.48 + i * 0.155);
    m.box(bay, i % 3 === 0 ? 0xb17c4c : oak, x, 1.14, 0.03, 0.121, 5.4, 0.21, 0.034);
  }
  m.box(bay, walnut, 0, 2.82, 0.11, 2.8, 2.03, 0.19, 0.07);
  for (let i = -8; i <= 8; i++) {
    m.box(bay, oak, i * 0.16, 2.82, 0.21, 0.121, 2.03, 0.11, 0.023);
  }
  m.box(bay, walnut, 0, 1.81, 0.18, 2.77, 0.17, 0.5, 0.065);
  m.strip(bay, light, 0, 1.71, 0.35, 2.49, 0.05, 0.06);
  m.pool(bay, 0xffbd66, 0.6, 0, 1.65, 0.29, 3.88, 1.46);
  if (side < 0) {
    const cup = group(bay, 0.82, -0.52, 0.34);
    m.part(cup, cream, 0, 0, 0, new T.CylinderGeometry(0.056, 0.046, 0.14, 22));
    m.part(cup, 0x4e2716, 0, 0.07, 0, new T.CylinderGeometry(0.048, 0.048, 0.002, 22));
    m.part(cup, cream, -0.059, 0.003, 0, new T.TorusGeometry(0.031, 0.009, 8, 18));
  }
  return { display, anchor: group(bay, 0, 0.59, 0.21), update: face.update };
}

const builders = { workroom, quarters, lounge };

export function buildRoom(id: Room) {
  const m = new Model();
  const aft = group(m.root, 0, 0, lift.z);
  aft.rotation.y = Math.PI;
  const elevator = buildLift(m, aft, id);
  const area = id === "bridge" ? bridge(m, aft) : builders[id](m);
  const anchors = "anchors" in area ? area.anchors : [];
  const plan: RoomPlan = area;
  return {
    id, deck: m.bake(), anchors, elevator, plan,
    collision: id === "bridge" ? bridgeArea : walkArea(id, plan.solids),
  };
}

function bridge(m: Model, aft: T.Group) {
  interior(m);
  furnish(m);
  const desks = {
    port: consoleDesk(m, -1), starboard: consoleDesk(m, 1),
    aftLeft: wallStation(m, aft, -1), aftRight: wallStation(m, aft, 1),
  };
  const anchors = positions.map(id => ({ id, point: desks[id].anchor, display: desks[id].display }));
  return {
    solids: [], spots: [], anchors,
    update(data: Readouts) {
      for (const id of positions) desks[id].update(data);
    },
  };
}
