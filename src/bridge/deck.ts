import * as T from "three";
import { consoleDesk, instrument, touchPanel, type Readouts } from "./instruments";
import { decal, group, Model } from "./model";
import { interior } from "./interior";
import { cream, ivory, pearl, cyan, light, graphite, slate, teal } from "./finishes";
import { officePassage } from "./doors";
import { captain, commandChair } from "./captain";
import { statusBoards } from "./status";
import { workroom } from "./workroom";
import { quarters } from "./quarters";
import { lounge } from "./lounge";
import type { Prop, Room, RoomPlan } from "./room";
import { buildLift } from "./lift";
import { desk, lift, walkArea, office } from "./locations";
import { helmDisplay } from "./helm";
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
  const pad = touchPanel(m, bay, -0.568, 0.3, cyan);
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
  return { display, pad, update: face.update };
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
    updateHelm: "helm" in area ? area.helm : undefined,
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
  const seat = commandChair(m);
  const helm = helmDisplay();
  const bridgeProps: Prop[] = [
    seat,
    { id: "bridge-glass", name: "Forward viewport", description: "The armoured glass is a stack of clear ceramic layers. You can sight along the bow from here.",
      x: 0, y: 2.32, z: -6.32, width: 15.8, height: 3.22, depth: 0.15 },
    { id: "bridge-port-glass", name: "Port viewport", description: "This tall ceramic pane gives a clear view across the ship’s port side.",
      x: -7.95, y: 2.32, z: 1.8, width: 0.14, height: 3.2, depth: 16 },
    { id: "bridge-reader", name: "Duty scanner", item: "tool", description: "A portable field reader issued to the officer on watch. The little antenna picks up weak signals in each compartment.",
      x: desk.x + Math.cos(desk.angle) * 0.94, y: 0.969, z: desk.z + Math.sin(desk.angle) * 0.94,
      width: 0.18, height: 0.08, depth: 0.3, angle: -desk.angle },
  ];
  const cradle = group(m.root, desk.x, 0, desk.z);
  cradle.rotation.y = -desk.angle;
  m.box(cradle, cream, 0.894, 0.849, 0, 0.37, 0.144, 0.49, 0.04);
  m.box(cradle, graphite, 0.94, 0.921, 0, 0.247, 0.016, 0.379, 0.007);
  function forward(id: "port" | "starboard", side: number) {
    const face = instrument(id);
    return { ...consoleDesk(m, side, face.map), update: face.update };
  }
  const desks = {
    port: forward("port", -1), starboard: forward("starboard", 1),
    aftLeft: wallStation(m, aft, -1), aftRight: wallStation(m, aft, 1),
  };
  const anchors = positions.map(id => ({ id, display: desks[id].display, pad: desks[id].pad }));
  return {
    anchors: [...anchors, { id: "navigation" as const, ...consoleDesk(m, 0, helm.map) }], helm: helm.update,
    objects: [...bridgeProps, ...(study.objects ?? []).map(o => ({
      ...o, ...starboard(o), angle: (o.angle ?? 0) + cabin.rotation.y,
      seat: o.seat === undefined ? undefined : o.seat + cabin.rotation.y,
    }))],
    solids: [seat, ...boards.solids, ...study.solids.map(o => ({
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
