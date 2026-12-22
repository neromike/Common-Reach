import * as T from "three";
import { decal, group, Model, texture } from "./model";
import { cream, floorMap, light, linen, oak, walnut } from "./interior";
import { planting, teaTable, windowSeat } from "./garden";
import type { Meal, RoomPlan } from "./room";

const teal = 0x1c6567, spruce = 0x103d46, saffron = 0xec9c34, coral = 0xca573c;
const brass = 0xe0a862, coffee = 0x432818, opal = 0xffecc3;
const halfPi = Math.PI / 2;

// The layered frame leaves a clear sightline through the full width of each bay.
function panorama(m: Model, wall: T.Group, width: number, radius: number) {
  const half = width / 2;
  function opening(inset: number) {
    const x = half - inset, y = 2.7 - inset, r = radius - inset;
    const p = new T.Shape();
    p.moveTo(-x + r, -y);
    p.lineTo(x - r, -y);
    p.absarc(x - r, -y + r, r, -halfPi, 0, false);
    p.lineTo(x, y - r);
    p.absarc(x - r, y - r, r, 0, halfPi, false);
    p.lineTo(-x + r, y);
    p.absarc(-x + r, y - r, r, halfPi, Math.PI, false);
    p.lineTo(-x, -y + r);
    p.absarc(-x + r, -y + r, r, Math.PI, 3 * halfPi, false);
    return p;
  }
  const panel = new T.Shape();
  panel.moveTo(-half, -2.7);
  panel.lineTo(half, -2.7);
  panel.lineTo(half, 2.7);
  panel.lineTo(-half, 2.7);
  panel.closePath();
  for (const [outer, inner, depth, color] of [
    [-1, 0.59, 0.17, oak], [0.23, 0.46, 0.23, cream],
    [0.46, 0.65, 0.2, walnut], [0.48, 0.515, 0.212, light],
  ]) {
    const shape = outer < 0 ? panel : opening(outer);
    shape.holes.push(opening(inner));
    const surround = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 6 });
    m.part(wall, color, 0, 2.7, -0.04, surround, color === light);
  }
  m.box(wall, walnut, 0, 0.22, 0.14, width, 0.44, 0.34);
  m.box(wall, oak, 0, 0.505, 0.16, width, 0.15, 0.5, 0.06);
  m.strip(wall, light, 0, 0.429, 0.318, width, 0.026, 0.02);
  m.pool(wall, 0, 0.73, 0, 0.012, 0.25, width * 1.7, 1.5).rotation.x = -halfPi;
}

// This flat woven runner carries the phases of a moon from the lift to the scope.
function runner(m: Model) {
  const rug = texture(384, 2048, c => {
    c.fillStyle = "#224955";
    c.fillRect(0, 0, 384, 2048);
    c.translate(192, 0);
    for (const [w, h, color] of [[375, 2039, "#e0975c"], [364, 2028, "#107074"],
      [338, 2002, "#e9b57a"], [333, 1997, "#224955"]] as const) {
      c.fillStyle = color;
      c.fillRect(-w / 2, (2048 - h) / 2, w, h);
    }
    for (let i = 0; i < 13; i++) {
      c.save();
      c.translate(0, 124 + i * 150);
      for (const s of [-1, 1]) {
        c.fillStyle = "#cf955e";
        c.fillRect(s * 112 - 11, -1, 22, 2);
        c.fillRect(s * 112 - 1, -11, 2, 22);
      }
      c.strokeStyle = "#507477";
      c.lineWidth = 2;
      c.beginPath(); c.arc(0, 0, 75, 0, 2 * Math.PI); c.stroke();
      c.fillStyle = i % 6 ? "#edbe82" : "#d97047";
      c.beginPath(); c.arc(0, 0, 43, 0, 2 * Math.PI); c.fill();
      if (i % 6) {
        c.clip();
        c.fillStyle = "#224955";
        c.beginPath(); c.arc(24 * (3 - i % 6), 0, 42, 0, 2 * Math.PI); c.fill();
      }
      c.restore();
    }
    c.fillStyle = "#040a141d";
    for (let i = 0; i < 2048; i += 3) c.fillRect(-192, i, 384, 1);
  });
  const mat = decal(m.root, rug, 0, 0.006, 1.8, 2.63, 14.15);
  mat.rotation.x = -halfPi;
}

function shell(m: Model) {
  const floor = new T.Mesh(new T.PlaneGeometry(16.18, 16.55), new T.MeshLambertMaterial({ map: floorMap() }));
  floor.rotation.x = -halfPi;
  floor.position.z = 1.8;
  m.root.add(floor);
  runner(m);
  panorama(m, group(m.root, 0, 0, -6.4), 16.12, 2.52);
  m.box(m.root, linen, 0, 5.48, 1.8, 16.22, 0.18, 16.5);
  m.box(m.root, spruce, 0, 5.35, 1.8, 4.08, 0.12, 16.3);
  for (const s of [-1, 1]) {
    for (const z of [-2.3, 5.9]) {
      const side = group(m.root, 8 * s, 0, z);
      side.rotation.y = -s * halfPi;
      panorama(m, side, 8.2, 1.84);
    }
    for (let i = 0; i < 18; i++) {
      const x = 2.17 + 0.333 * i;
      m.box(m.root, oak, x * s, 5.24, 1.8, 0.2, 0.33, 16.3);
    }
    m.box(m.root, walnut, s * 1.93, 5.19, 1.8, 0.29, 0.34, 16.2, 0.07);
    m.strip(m.root, light, s * 1.93, 5.02, 1.8, 0.083, 0.03, 16.1);
    for (const z of [-6.2, 1.8, 9.78]) {
      m.box(m.root, walnut, s * 7.84, 2.7, z, 0.4, 5.4, 0.41, 0.095);
      m.strip(m.root, light, s * 7.635, 2.7, z, 0.03, 3.68, 0.086);
    }
  }
}

// Opal lanterns with a terracotta crown and tilted brass equator.
function pendant(m: Model, x: number, y: number, z: number, r: number, tilt: number) {
  const bulb = group(m.root, x, y, z);
  m.box(bulb, walnut, 0, (5.4 - y) / 2, 0, 0.021, 5.4 - y, 0.021);
  m.part(bulb, brass, 0, r * 0.9, 0, new T.CylinderGeometry(0.06, 0.12, 0.14, 16));
  m.part(bulb, opal, 0, 0, 0, new T.SphereGeometry(r, 18, 10), true);
  const ring = group(bulb, 0, 0, 0);
  ring.rotation.z = tilt;
  m.part(ring, coral, 0, 0, 0,
    new T.SphereGeometry(r * 1.025, 18, 5, 0, 2 * Math.PI, 0, 0.41 * Math.PI));
  m.part(ring, brass, 0, 0, 0, new T.CylinderGeometry(1.5 * r, 1.5 * r, 0.034, 32));
  m.part(ring, light, 0, 0, 0, new T.CylinderGeometry(1.51 * r, 1.51 * r, 0.01, 32, 1, true), true);
  m.pool(bulb, 0xffb04f, 0.35, 0, 0, 0, r * 7, r * 7);
  m.pool(bulb, 0xffbb68, 0.35, 0, 0.017 - y, 0, 4.3, 4.3).rotation.x = -halfPi;
}

function chair(m: Model, seat: T.Group, color: number) {
  m.pool(seat, 0, 0.87, 0, 0.013, 0, 1.36, 1.31).rotation.x = -halfPi;
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const leg = m.part(seat, walnut, x * 0.226, 0.205, z * 0.213,
      new T.CylinderGeometry(0.039, 0.026, 0.42, 8));
    leg.rotation.set(-z * 0.14, 0, x * 0.14);
  }
  m.box(seat, oak, 0, 0.4, 0, 0.66, 0.09, 0.63, 0.043);
  m.box(seat, color, 0, 0.495, 0, 0.68, 0.15, 0.66, 0.072);
  m.box(seat, color, 0, 0.755, -0.288, 0.75, 0.635, 0.176, 0.087).rotation.x = -0.18;
  for (const s of [-1, 1]) {
    m.box(seat, color, s * 0.306, 0.6, -0.046, 0.131, 0.359, 0.5, 0.064);
    m.box(seat, brass, s * 0.283, 0.675, -0.398, 0.029, 0.447, 0.03).rotation.x = -0.18;
  }
}

function mug(m: Model, setting: T.Group, color: number) {
  const cup = group(setting, 0.307, 0, -0.09);
  m.part(cup, color, 0, 0.074, 0, new T.CylinderGeometry(0.075, 0.056, 0.148, 24));
  m.part(cup, coffee, 0, 0.148, 0, new T.CylinderGeometry(0.069, 0.069, 0.003, 24));
  m.part(cup, color, 0.077, 0.079, 0, new T.TorusGeometry(0.038, 0.011, 6, 18));
  m.part(cup, brass, 0, 0.132, 0, new T.CylinderGeometry(0.075, 0.075, 0.009, 24));
}

// Bake each pair of dishes once, independent of the permanent table setting.
function serving(meal: Meal) {
  const m = new Model();
  for (const side of [-1, 1]) {
    const dish = group(m.root, 0, 0.024, side * 0.354);
    dish.rotation.y = side === 1 ? 0 : Math.PI;
    if (meal === "toast") {
      for (let i = 0; i < 2; i++) {
        const slice = group(dish, i * 0.081 - 0.04, i * 0.036, 0);
        slice.rotation.y = i ? -0.22 : 0.31;
        m.box(slice, 0xb55c29, 0, 0.018, 0, 0.165, 0.036, 0.2, 0.017);
        m.box(slice, 0xffbc5c, 0, 0.036, 0, 0.142, 0.006, 0.173);
      }
      m.box(dish, 0xffeb93, 0.043, 0.081, 0, 0.063, 0.02, 0.054, 0.009);
    } else if (meal === "fruit") {
      m.part(dish, teal, 0, 0.039, 0, new T.CylinderGeometry(0.155, 0.091, 0.078, 24));
      for (let i = 0; i < 7; i++) {
        const a = i * Math.PI / 3, r = i ? 0.092 : 0;
        m.part(dish, [0xdc4038, 0xff9d28, 0x96bf48][i % 3], r * Math.cos(a), i ? 0.089 : 0.13,
          r * Math.sin(a), new T.SphereGeometry(0.049, 9, 6));
      }
    } else {
      dish.rotation.y += 1.02;
      m.part(dish, teal, 0, 0.101, 0, new T.SphereGeometry(0.119, 18, 12)).scale.y = 0.88;
      m.part(dish, brass, 0, 0.202, 0, new T.CylinderGeometry(0.04, 0.084, 0.039, 20));
      m.part(dish, walnut, 0, 0.222, 0, new T.SphereGeometry(0.021, 10, 7));
      m.part(dish, teal, 0.131, 0.122, 0, new T.TorusGeometry(0.062, 0.014, 6, 18));
      m.part(dish, teal, -0.122, 0.136, 0, new T.CylinderGeometry(0.023, 0.047, 0.171, 12)).rotation.z = 0.84;
    }
  }
  return m.bake();
}

function breakfast(m: Model, table: T.Group) {
  m.pool(table, 0, 1, 0, 0.014, 0, 2.9, 2.9).rotation.x = -halfPi;
  m.part(table, walnut, 0, 0.385, 0, new T.CylinderGeometry(0.131, 0.343, 0.77, 24));
  m.part(table, brass, 0, 0.073, 0, new T.CylinderGeometry(0.33, 0.34, 0.041, 24));
  m.part(table, oak, 0, 0.778, 0, new T.CylinderGeometry(0.763, 0.698, 0.084, 48));
  m.part(table, cream, 0, 0.832, 0, new T.CylinderGeometry(0.759, 0.765, 0.024, 48));
  const top = group(table, 0, 0.844, 0);
  for (const side of [-1, 1]) {
    const place = group(top, 0, 0, side * 0.354);
    place.rotation.y = side === 1 ? 0 : Math.PI;
    m.box(place, side === 1 ? coral : teal, 0, 0.002, 0, 0.749, 0.005, 0.489);
    m.box(place, linen, -0.277, 0.014, 0, 0.112, 0.018, 0.287);
    m.box(place, brass, -0.277, 0.026, 0.025, 0.022, 0.009, 0.174);
    m.part(place, brass, -0.277, 0.032, -0.075, new T.SphereGeometry(0.033, 10, 7)).scale.set(1, 0.3, 1.3);
    m.part(place, cream, 0, 0.014, 0, new T.CylinderGeometry(0.202, 0.162, 0.02, 32));
    mug(m, place, side === 1 ? teal : coral);
  }
  const vase = group(top, -0.47, 0, 0);
  m.part(vase, saffron, 0, 0.123, 0, new T.CylinderGeometry(0.063, 0.093, 0.246, 14));
  for (let i = -1; i <= 1; i++) {
    m.box(vase, teal, i * 0.047, 0.32, i * 0.026, 0.011, 0.22, 0.011).rotation.z = -0.31 * i;
    m.part(vase, i ? coral : cream, 0.083 * i, i ? 0.424 : 0.47, 0.026 * i,
      new T.SphereGeometry(0.057, 9, 7)).scale.y = 1.24;
  }
  const courses = { toast: serving("toast"), fruit: serving("fruit"), tea: serving("tea") };
  top.add(...Object.values(courses));
  function setMeal(choice: Meal) {
    for (const course of Object.values(courses)) course.visible = course === courses[choice];
  }
  setMeal("toast");
  return setMeal;
}

function fabricator(m: Model, bay: T.Group) {
  m.pool(bay, 0, 0.91, 0, 0.016, 0, 4, 2.15).rotation.x = -halfPi;
  m.box(bay, walnut, 0, 0.12, 0, 2.1, 0.24, 0.78, 0.079);
  m.box(bay, oak, 0, 0.526, 0, 2.28, 0.8, 0.91, 0.086);
  for (let i = -10; i <= 10; i++) {
    m.box(bay, brass, i * 0.096, 0.529, 0.463, 0.061, 0.68, 0.036);
  }
  m.strip(bay, light, 0, 0.12, 0.394, 1.95, 0.022, 0.017);
  m.box(bay, cream, 0, 0.937, 0, 2.45, 0.135, 1.07, 0.064);
  m.box(bay, teal, 0, 1.592, -0.263, 2.21, 1.438, 0.48, 0.2);
  m.box(bay, brass, 0, 1.437, -0.045, 1.067, 0.86, 0.19, 0.089);
  m.box(bay, spruce, 0, 1.437, 0.042, 1.016, 0.804, 0.105, 0.052);
  m.box(bay, teal, 0, 2.05, 0.077, 1.26, 0.402, 0.695, 0.122);
  m.strip(bay, opal, 0, 1.852, 0.237, 0.887, 0.022, 0.219);
  const emblem = texture(512, 112, c => {
    c.fillStyle = "#10474a";
    c.fillRect(0, 0, 512, 112);
    c.fillStyle = "#ffdb99";
    c.beginPath();
    c.arc(64, 56, 31, 0, Math.PI);
    c.fill();
    c.fillRect(36, 44, 56, 5);
    for (let i = 0; i < 3; i++) c.fillRect(50 + i * 12, i === 1 ? 12 : 18, 5, i === 1 ? 22 : 16);
    c.font = "bold 52px monospace";
    c.fillText("FABRICATOR", 129, 75);
  });
  decal(bay, emblem, 0, 2.049, 0.426, 0.949, 0.205);
  for (const s of [-1, 1]) {
    const x = s * 0.806;
    for (let i = 0; i < 2; i++) {
      const y = 1.016 + i * 0.473;
      if (i) m.box(bay, oak, x, y - 0.039, 0.117, 0.467, 0.055, 0.338, 0.024);
      for (let j = 0; j < 4; j++) {
        const color = (j + i) % 2 ? cream : s > 0 ? saffron : coral;
        m.part(bay, color, x, y + 0.037 + j * 0.055, 0.15, new T.CylinderGeometry(0.145, 0.089, 0.094, 20));
      }
    }
    m.strip(bay, 0x81ffef, s * 0.445, 1.45, 0.094, 0.02, 0.631, 0.013);
  }
  m.part(bay, spruce, 0, 1.033, 0.301, new T.CylinderGeometry(0.281, 0.3, 0.065, 32));
  m.part(bay, 0x81ffef, 0, 1.072, 0.301, new T.CylinderGeometry(0.251, 0.251, 0.019, 32), true);
  m.part(bay, cream, 0, 1.097, 0.301, new T.CylinderGeometry(0.231, 0.209, 0.031, 32));
  m.part(bay, brass, 0, 1.113, 0.301, new T.SphereGeometry(0.207, 24, 10, 0, 2 * Math.PI, 0, halfPi));
  m.part(bay, walnut, 0, 1.339, 0.301, new T.SphereGeometry(0.039, 12, 8));
  m.pool(bay, 0x5decdf, 0.35, 0, 1.4, 0.142, 1.45, 1.41);
  const lamp = new T.PointLight(0xffd995, 0.42, 1.5);
  lamp.position.set(0, 1.745, 0.36);
  bay.add(lamp);
}

function telescope(m: Model, base: T.Group) {
  m.pool(base, 0, 0.99, 0, 0.015, 0, 1.68, 1.68).rotation.x = -halfPi;
  m.part(base, walnut, 0, 0.073, 0, new T.CylinderGeometry(0.264, 0.379, 0.146, 32));
  m.part(base, brass, 0, 0.157, 0, new T.CylinderGeometry(0.25, 0.265, 0.026, 32));
  m.part(base, teal, 0, 0.643, 0, new T.CylinderGeometry(0.076, 0.157, 1.08, 24));
  m.part(base, brass, 0, 1.124, 0, new T.CylinderGeometry(0.181, 0.183, 0.116, 24));
  const head = group(base, 0, 1.373, 0);
  head.rotation.y = -0.2;
  m.box(head, teal, 0, -0.174, 0, 0.521, 0.094, 0.199, 0.046);
  for (const s of [-1, 1]) {
    m.box(head, teal, s * 0.221, -0.052, 0, 0.087, 0.347, 0.187, 0.043);
    m.part(head, brass, s * 0.221, 0, 0, new T.CylinderGeometry(0.064, 0.064, 0.18, 16)).rotation.z = halfPi;
  }
  const barrel = group(head, 0, 0, 0);
  barrel.rotation.x = 0.1;
  for (const [z, r, length, color] of [
    [-0.06, 0.156, 0.68, cream], [0, 0.169, 0.184, teal],
    [-0.354, 0.181, 0.128, brass], [-0.418, 0.155, 0.01, 0x225e76],
    [0.273, 0.159, 0.067, brass], [0.359, 0.092, 0.126, walnut],
    [0.438, 0.108, 0.051, teal], [0.467, 0.069, 0.012, 0x74d7de],
  ]) {
    m.part(barrel, color, 0, 0, z, new T.CylinderGeometry(r, r, length, 24), z > 0.46).rotation.x = halfPi;
  }
}

function communalTable(m: Model, table: T.Group) {
  m.pool(table, 0, 0.84, 0, 0.012, 0, 4.55, 2.51).rotation.x = -halfPi;
  for (const s of [-1, 1]) {
    m.box(table, walnut, s * 0.751, 0.39, 0, 0.123, 0.78, 0.86, 0.06);
    m.box(table, brass, s * 0.751, 0.064, 0, 0.141, 0.063, 0.88, 0.027);
    const setting = group(table, s * 0.555, 0.829, 0.207 * s);
    setting.rotation.y = s < 0 ? Math.PI : 0;
    mug(m, setting, s > 0 ? teal : cream);
  }
  m.box(table, oak, 0, 0.774, 0, 2.42, 0.11, 1.201, 0.053);
  m.box(table, teal, 0, 0.831, 0, 0.441, 0.014, 1.205);
  m.part(table, cream, 0, 0.89, 0, new T.CylinderGeometry(0.205, 0.118, 0.113, 24));
  for (let j = 0; j < 6; j++) {
    m.part(table, [coral, 0xafd44c, saffron][j % 3], 0.121 * Math.cos(j * 1.047), 0.972,
      0.121 * Math.sin(j * 1.047), new T.SphereGeometry(0.061, 10, 7));
  }
}

export function lounge(m: Model): RoomPlan {
  shell(m);
  const solids: RoomPlan["solids"] = [];
  function place(x: number, z: number, width: number, depth: number, angle = 0) {
    solids.push({ x, z, width, depth, angle });
    const node = group(m.root, x, 0, z);
    node.rotation.y = angle;
    return node;
  }

  const table = place(-2.54, -0.68, 1.52, 1.52);
  const setMeal = breakfast(m, table);
  const kitchen = place(3.54, -1.57, 2.45, 1.15, -0.68);
  fabricator(m, kitchen);
  const scope = place(0, -5.38, 0.76, 0.89);
  telescope(m, scope);
  const plant = planting(m);
  for (const s of [-1, 1]) {
    chair(m, place(-2.64, table.position.z + s * 1.034, 0.75, 0.76, s < 0 ? 0.13 : 2.97), s > 0 ? coral : saffron);
    const nook = group(m.root, s * 4.564, 0, -5.086);
    windowSeat(m, nook, s);
    teaTable(m, nook);
    solids.push({ x: nook.position.x, z: -5.398, width: 5.38, depth: 0.996 },
      { x: nook.position.x + 0.72, z: -4.556, width: 0.64, depth: 0.64 });
    const treeX = s < 0 ? -4.91 : 6.909;
    plant(place(treeX, -3.456, 1.6, 0.8, -s * 1.21), 0, 0, s, true);
    plant(place(s * 6.941, 6.384, 1.6, 0.8, -s * halfPi), 0, 0, -s, true);
    const sofa = group(m.root, 7.066 * s, 0, 1.733);
    sofa.rotation.y = -s * halfPi;
    windowSeat(m, sofa, -s);
    solids.push({ x: s * 7.357, z: 1.733, width: 1.03, depth: 5.38 });

    communalTable(m, place(s * 3.73, 6.325, 2.42, 1.2));
    for (const row of [-1, 1]) for (const col of [-1, 1]) {
      chair(m, place(s * 3.73 + 0.589 * col, 6.325 + row * 0.908, 0.75, 0.77,
        row === 1 ? Math.PI : 0), col === s ? saffron : s === 1 ? teal : coral);
    }
    pendant(m, s * 3.73, 2.544, 6.325, 0.339, s * 0.247);
    pendant(m, s * 6.242, 2.615, 1.733, 0.294, s * 0.2);
  }
  pendant(m, -2.386, 2.582, -0.841, 0.326, 0.33);
  pendant(m, -3.194, 2.958, -0.916, 0.213, -0.21);
  pendant(m, 2.937, 3.048, -1.221, 0.225, -0.19);
  pendant(m, 6.204, 3.535, -4.974, 0.202, -0.28);
  return {
    solids, setMeal,
    spots: [
      { id: "meal", x: table.position.x, y: 1.17, z: table.position.z },
      { id: "observe", x: scope.position.x, y: 1.55, z: scope.position.z },
      { id: "fabricator", x: 3.281, y: 1.657, z: -1.252 },
    ],
  };
}
