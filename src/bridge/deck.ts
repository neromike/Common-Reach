import * as T from "three";
import { consoleDesk, instrument, touchPanel, type Readouts } from "./instruments";
import { decal, group, Model } from "./model";
import { interior } from "./interior";
import { cream, ivory, pearl, cyan, light, graphite, slate, teal } from "./finishes";
import { officePassage } from "./doors";
import { captain } from "./captain";
import { statusBoards } from "./status";
import { workroom } from "./workroom";
import { quarters } from "./quarters";
import { lounge } from "./lounge";
import type { Room, RoomPlan } from "./room";
import { buildLift } from "./lift";
import { lift, walkArea, office } from "./locations";
import { positions } from "./consoles";

function wallStation(m: Model, aft: T.Group, side: number) {
  const bay = group(aft, side * 3.08, 1.56, 0.22);
  m.box(bay, pearl, 0, 0.45, 0.01, 2.69, 3.95, 0.14, 0.067);
  m.box(bay, slate, 0, 0.1, 0.072, 2.27, 1.67, 0.119, 0.06);
  m.box(bay, graphite, 0, 0.07, 0.131, 1.69, 1.08, 0.106, 0.048);
  const face = instrument(side < 0 ? "aftLeft" : "aftRight", true);
  const display = decal(bay, face.map, 0, 0.07, 0.188, 1.56, 0.975);
  m.box(bay, ivory, 0, -0.65, 0.27, 2.12, 0.136, 0.61, 0.049);
  m.box(bay, graphite, 0, -0.589, 0.285, 1.69, 0.038, 0.49, 0.016);
  touchPanel(m, bay, -0.568, 0.3, cyan);
  m.box(bay, slate, 0, -1, 0.11, 1.8, 0.64, 0.22, 0.043);
  m.strip(bay, light, 0, -0.732, 0.34, 1.73, 0.035, 0.043);
  m.pool(bay, 0, 0.68, 0, -1.545, 0.24, 3.65, 1.62).rotation.x = -Math.PI / 2;
  for (const s of [-1, 1]) {
    m.box(bay, cream, s * 1.054, 0.12, 0.129, 0.12, 1.84, 0.187, 0.047);
    m.strip(bay, light, s * 1.054, 0.12, 0.221, 0.036, 1.59, 0.016);
    m.pool(bay, cyan, 0.37, s * 1.054, 0.19, 0.239, 0.65, 2.5);
    for (let i = 0; i < 8; i++) {
      m.box(bay, graphite, s * 0.73, 1.34 + i * 0.059, 0.086, 0.78, 0.031, 0.014);
    }
  }
  m.box(bay, graphite, 0, 1.016, 0.17, 2.43, 0.16, 0.45, 0.05);
  m.strip(bay, light, 0, 0.93, 0.26, 2.26, 0.034, 0.12);
  for (let i = 0; i < 3; i++) {
    const x = side * (2.02 + i * 1.15);
    m.box(bay, i === 0 ? slate : pearl, x, 0.63, 0.01, 1.12, 4.4, 0.15, 0.05);
    m.box(bay, teal, x, -0.08, 0.096, 1.12, 0.24, 0.028);
    m.strip(bay, light, x + side * 0.36, 1.35, 0.095, 0.061, 2.28, 0.044);
  }
  return { display, anchor: group(bay, 0, 0.59, 0.21), update: face.update };
}

const builders = { workroom, quarters, lounge };

export function buildRoom(id: Room) {
  const m = new Model();
  const aft = group(m.root, 0, 0, lift.z);
  aft.rotation.y = Math.PI;
  const elevator = buildLift(m, aft, id);
  const passage = id === "bridge" ? officePassage(m) : undefined;
  const area = id === "bridge" ? bridge(m, aft) : builders[id](m);
  const anchors = "anchors" in area ? area.anchors : [];
  const plan: RoomPlan = area;
  return {
    id, passage, deck: m.bake(), anchors, elevator, plan,
    collision: walkArea(id, plan.solids),
  };
}

function bridge(m: Model, aft: T.Group) {
  interior(m);
  const boards = statusBoards(m);
  const annex = new Model();
  const study = captain(annex);
  const cabin = annex.bake();
  cabin.position.set(office.x, 0, office.z);
  cabin.rotation.y = -Math.PI / 2;
  m.root.add(cabin);
  const starboard = ({ x, z }: { x: number; z: number }) => ({ x: office.x - z, z: office.z + x });
  const desks = {
    port: consoleDesk(m, -1), starboard: consoleDesk(m, 1),
    aftLeft: wallStation(m, aft, -1), aftRight: wallStation(m, aft, 1),
  };
  const anchors = positions.map(id => ({ id, point: desks[id].anchor, display: desks[id].display }));
  return {
    anchors,
    solids: [...boards.solids, ...study.solids.map(o => ({
      ...o, ...starboard(o), angle: (o.angle ?? 0) + cabin.rotation.y,
    }))],
    spots: [...boards.spots, ...study.spots.map(o => ({ ...o, ...starboard(o) }))],
    update(data: Readouts) {
      boards.update?.(data);
      study.update?.(data);
      for (const id of positions) desks[id].update(data);
    },
  };
}
