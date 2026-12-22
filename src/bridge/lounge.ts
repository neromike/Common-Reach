import * as T from "three";
import { decal, group, Model, texture } from "./model";
import { carpet, cream, cyan, graphite, ivory, pearl, silver, slate, teal } from "./finishes";
import type { Meal, Prop, RoomPlan } from "./room";

const ocean = 0x28776f, fig = 0x533650, ember = 0xc75240, plum = 0x33273d;
const saffron = 0xe7a557, coral = 0xee8457, brass = 0xe2a45d, light = 0xffd89c;
const halfPi = Math.PI / 2;
const ceilingHeight = 4.1;

// The layered frame leaves a clear sightline through the full width of each bay.
function panorama(m: Model, wall: T.Group, width: number, radius: number) {
  const half = width / 2, mid = ceilingHeight / 2;
  function opening(inset: number) {
    const x = half - inset, y = mid - inset, r = radius - inset;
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
  panel.moveTo(-half, -mid);
  panel.lineTo(half, -mid);
  panel.lineTo(half, mid);
  panel.lineTo(-half, mid);
  panel.closePath();
  for (const [outer, inner, depth, color] of [
    [-1, 0.59, 0.17, plum], [0.19, 0.46, 0.23, fig],
    [0.46, 0.65, 0.2, graphite], [0.48, 0.499, 0.212, light],
  ]) {
    const shape = outer < 0 ? panel : opening(outer);
    shape.holes.push(opening(inner));
    const surround = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 6 });
    m.part(wall, color, 0, mid, -0.04, surround, color === light);
  }
  m.box(wall, plum, 0, 0.22, 0.14, width, 0.44, 0.34);
  m.box(wall, brass, 0, 0.505, 0.16, width, 0.15, 0.5, 0.06);
  m.strip(wall, light, 0, 0.429, 0.318, width, 0.026, 0.02);
  m.pool(wall, 0, 0.73, 0, 0.012, 0.25, width * 1.7, 1.5).rotation.x = -halfPi;
}

function shell(m: Model) {
  carpet(m, 0, 3.425, 9.72, 13.3, "lounge");
  panorama(m, group(m.root, 0, 0, -3.15), 9.72, 1.8);
  m.box(m.root, plum, 0, 4.16, 3.425, 9.78, 0.12, 13.3);
  // The forward half of the room wraps around the observation glass.
  // A softer, enclosed vestibule houses the replicator and crew prints.
  for (let j = -4; j <= 4; j++) {
    m.box(m.root, fig, 0, 4.04, 3.425 + j * 1.47, 5.13, 0.137, 1.44, 0.063);
  }
  for (const s of [-1, 1]) {
    const side = group(m.root, s * 4.8, 0, 0.145);
    side.rotation.y = -s * halfPi;
    panorama(m, side, 6.59, 1.63);
    m.box(m.root, plum, s * 3.62, 3.891, 3.425, 2.64, 0.452, 13.29, 0.22);
    m.box(m.root, fig, s * 3.62, 3.68, 3.425, 2.34, 0.202, 13.29, 0.098);
    for (const x of [2.59, 2.71, 4.42]) m.strip(m.root, light, s * x, 3.579, 3.425, 0.022, 0.019, 13.18);
    m.pool(m.root, coral, 0.31, s * 2.73, 3.553, 3.425, 2.33, 19).rotation.x = halfPi;

    const aft = group(m.root, s * 4.8, 0, 6.72);
    aft.rotation.y = -s * halfPi;
    m.box(aft, plum, 0, 2.05, -0.078, 6.6, 4.13, 0.161);
    for (let j = -3; j <= 3; j++) {
      m.box(aft, 0x925268, j * 0.932, 2.11, 0.011, 0.921, 3.637, 0.114, 0.054);
    }
    m.strip(aft, light, 0, 0.258, 0.057, 6.42, 0.021, 0.026);
    for (const z of [-2.974, 3.44, 9.82]) {
      m.box(m.root, fig, s * 4.644, 2.05, z, 0.376, 4.1, 0.377, 0.094);
      m.box(m.root, brass, s * 4.456, 2.04, z, 0.031, 2.49, 0.141, 0.015);
      m.strip(m.root, light, s * 4.438, 2.04, z, 0.018, 2.35, 0.055);
    }
  }
}

function chair(m: Model, seat: T.Group, color: number) {
  m.pool(seat, 0, 0.83, 0, 0.013, 0, 1.36, 1.31).rotation.x = -halfPi;
  m.part(seat, graphite, 0, 0.039, 0, new T.CylinderGeometry(0.225, 0.285, 0.078, 24));
  m.part(seat, silver, 0, 0.228, 0, new T.CylinderGeometry(0.107, 0.09, 0.319, 16));
  m.box(seat, brass, 0, 0.404, 0, 0.736, 0.111, 0.666, 0.055);
  m.box(seat, color, 0, 0.495, 0, 0.68, 0.15, 0.66, 0.072);
  const back = group(seat, 0, 0.764, -0.282);
  back.rotation.x = -0.18;
  m.box(back, fig, 0, 0, -0.066, 0.737, 0.706, 0.125, 0.061);
  m.box(back, color, 0, 0, 0.019, 0.699, 0.642, 0.153, 0.075);
  m.box(back, brass, 0, 0.169, -0.129, 0.328, 0.042, 0.01, 0.005);
  for (const s of [-1, 1]) {
    m.box(seat, fig, s * 0.314, 0.585, -0.031, 0.12, 0.298, 0.47, 0.059);
    m.box(seat, color, s * 0.314, 0.735, -0.031, 0.119, 0.062, 0.433, 0.03);
  }
}

// The frosted shell and amber louvers give the table lantern its low halo.
function pendant(m: Model, parent: T.Group, x: number, height: number, z: number, radius: number, power = 0) {
  const lamp = group(parent, x, height, z);
  const drop = ceilingHeight - height;
  m.part(lamp, brass, 0, drop / 2, 0, new T.CylinderGeometry(0.012, 0.012, drop, 8));
  const shade = group(lamp, 0, 0, 0);
  shade.scale.setScalar(radius);
  m.part(shade, brass, 0, 0.7, 0, new T.CylinderGeometry(0.13, 0.21, 0.35, 20));
  m.part(shade, 0xffe5af, 0, -0.086, 0, new T.SphereGeometry(0.815, 32, 14), true).scale.y = 0.698;
  m.part(shade, ember, 0, 0, 0, new T.SphereGeometry(1, 32, 10, 0, 2 * Math.PI, 0, halfPi)).scale.y = 0.636;
  for (const [r, y] of [[1, 0], [0.975, 0.177], [0.83, 0.366]]) {
    m.part(shade, brass, 0, y, 0, new T.TorusGeometry(r, 0.036, 6, 36)).rotation.x = halfPi;
  }
  m.part(shade, light, 0, -0.026, 0, new T.CylinderGeometry(0.984, 0.984, 0.068, 36), true);
  m.pool(shade, 0xffa13a, 0.49, 0, -0.39, 0.809, 4.45, 3.6);
  m.pool(parent, 0xffac51, 0.22, x, 0.021, z, radius * 10, radius * 9).rotation.x = -halfPi;
  if (power) {
    const bulb = new T.PointLight(0xffb962, power, 4.45);
    bulb.position.y = -radius * 0.41;
    lamp.add(bulb);
  }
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
        m.part(dish, [0xdc4038, 0xddeb8f, 0x96bf48][i % 3], r * Math.cos(a), i ? 0.089 : 0.13,
          r * Math.sin(a), new T.SphereGeometry(0.049, 9, 6));
      }
    } else {
      dish.rotation.y += 1.02;
      m.part(dish, teal, 0, 0.101, 0, new T.SphereGeometry(0.119, 18, 12)).scale.y = 0.88;
      m.part(dish, silver, 0, 0.202, 0, new T.CylinderGeometry(0.04, 0.084, 0.039, 20));
      m.part(dish, graphite, 0, 0.222, 0, new T.SphereGeometry(0.021, 10, 7));
      m.part(dish, teal, 0.131, 0.122, 0, new T.TorusGeometry(0.062, 0.014, 6, 18));
      m.part(dish, teal, -0.122, 0.136, 0, new T.CylinderGeometry(0.023, 0.047, 0.171, 12)).rotation.z = 0.84;
    }
  }
  return m.bake();
}

function breakfast(m: Model, table: T.Group) {
  m.pool(table, 0, 1, 0, 0.014, 0, 2.9, 2.9).rotation.x = -halfPi;
  m.part(table, graphite, 0, 0.385, 0, new T.CylinderGeometry(0.131, 0.343, 0.77, 24));
  m.part(table, silver, 0, 0.073, 0, new T.CylinderGeometry(0.33, 0.34, 0.041, 24));
  m.part(table, brass, 0, 0.778, 0, new T.CylinderGeometry(0.763, 0.698, 0.084, 48));
  m.part(table, cream, 0, 0.832, 0, new T.CylinderGeometry(0.759, 0.765, 0.024, 48));
  const top = group(table, 0, 0.844, 0);
  for (const side of [-1, 1]) {
    const place = group(top, 0, 0, side * 0.354);
    place.rotation.y = side === 1 ? 0 : Math.PI;
    m.box(place, side === 1 ? coral : teal, 0, 0.002, 0, 0.749, 0.005, 0.489);
    m.box(place, pearl, -0.277, 0.014, 0, 0.112, 0.018, 0.287);
    m.box(place, silver, -0.277, 0.026, 0.025, 0.022, 0.009, 0.174);
    m.part(place, silver, -0.277, 0.032, -0.075, new T.SphereGeometry(0.033, 10, 7)).scale.set(1, 0.3, 1.3);
    m.part(place, cream, 0, 0.014, 0, new T.CylinderGeometry(0.202, 0.162, 0.02, 32));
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

function replicator(m: Model, bay: T.Group) {
  // One wall unit. A retractable cover sits over the induction cradle.
  m.pool(bay, 0, 0.61, 0, 0.016, -0.381, 4.58, 1.78).rotation.x = -halfPi;
  m.box(bay, graphite, 0, 1.439, -0.395, 2.247, 2.764, 0.315, 0.154);
  m.box(bay, ivory, 0, 1.45, -0.261, 2.136, 2.664, 0.352, 0.171);
  m.box(bay, ocean, 0, 1.52, -0.093, 1.928, 2.261, 0.138, 0.068);
  m.box(bay, brass, 0, 1.47, -0.029, 1.49, 1.062, 0.117, 0.056);
  m.box(bay, graphite, 0, 1.472, 0.016, 1.418, 0.981, 0.079, 0.039);
  m.box(bay, ivory, 0, 0.99, 0.217, 1.742, 0.145, 0.696, 0.069);
  m.box(bay, plum, 0, 2.12, 0.173, 1.784, 0.462, 0.711, 0.13);
  m.strip(bay, light, 0, 1.884, 0.236, 1.27, 0.016, 0.282);
  const display = texture(704, 144, c => {
    c.fillStyle = "#192635";
    c.fillRect(0, 0, 704, 144);
    c.fillStyle = "#ffd58c";
    for (let j = 0; j < 3; j++) c.fillRect(32 + j * 16, 96 - 24 * j, 92 - j * 32, 13);
    c.fillStyle = "#fff5d8";
    c.font = "bold 74px monospace";
    c.fillText("REPLICATOR", 172, 98);
  });
  decal(bay, display, 0, 2.12, 0.531, 1.423, 0.291);
  for (const s of [-1, 1]) {
    m.strip(bay, light, s * 0.636, 1.471, 0.061, 0.016, 0.762, 0.014);
    for (let j = 0; j < 4; j++) m.box(bay, graphite, s * 0.46, 0.548 + j * 0.07, -0.02, 0.603, 0.025, 0.023);
  }
  m.part(bay, graphite, 0, 1.083, 0.298, new T.CylinderGeometry(0.261, 0.27, 0.052, 32));
  m.part(bay, light, 0, 1.115, 0.298, new T.CylinderGeometry(0.24, 0.24, 0.017, 32), true);
  m.part(bay, cream, 0, 1.138, 0.298, new T.CylinderGeometry(0.226, 0.203, 0.031, 32));
  m.part(bay, silver, 0, 1.151, 0.298, new T.SphereGeometry(0.206, 24, 10, 0, 2 * Math.PI, 0, halfPi));
  m.part(bay, graphite, 0, 1.377, 0.298, new T.SphereGeometry(0.039, 12, 8));
  m.pool(bay, 0xffa251, 0.33, 0, 1.412, 0.145, 1.58, 1.4);
  const lamp = new T.PointLight(0xffcf8d, 0.76, 1.8);
  lamp.position.set(0, 1.731, 0.388);
  bay.add(lamp);
}

function telescope(m: Model, base: T.Group) {
  m.pool(base, 0, 0.99, 0, 0.015, 0, 1.68, 1.68).rotation.x = -halfPi;
  m.part(base, graphite, 0, 0.073, 0, new T.CylinderGeometry(0.264, 0.379, 0.146, 32));
  m.part(base, brass, 0, 0.157, 0, new T.CylinderGeometry(0.25, 0.265, 0.026, 32));
  m.part(base, ivory, 0, 0.643, 0, new T.CylinderGeometry(0.076, 0.157, 1.08, 24));
  m.part(base, silver, 0, 1.124, 0, new T.CylinderGeometry(0.181, 0.183, 0.116, 24));
  const head = group(base, 0, 1.373, 0);
  head.rotation.y = -16 * Math.PI / 180;
  m.box(head, slate, 0, -0.174, 0, 0.521, 0.094, 0.199, 0.046);
  for (const s of [-1, 1]) {
    m.box(head, slate, s * 0.221, -0.052, 0, 0.087, 0.347, 0.187, 0.043);
    m.part(head, silver, s * 0.221, 0, 0, new T.CylinderGeometry(0.064, 0.064, 0.18, 16)).rotation.z = halfPi;
  }
  const barrel = group(head, 0, 0, 0);
  barrel.rotation.x = 0.074;
  for (const [z, r, length, color] of [
    [-0.06, 0.156, 0.68, cream], [0, 0.169, 0.184, slate],
    [-0.354, 0.181, 0.128, silver], [-0.418, 0.155, 0.01, 0x225e76],
    [0.273, 0.159, 0.067, silver], [0.359, 0.092, 0.126, graphite],
    [0.438, 0.108, 0.051, graphite], [0.467, 0.069, 0.012, cyan],
  ]) {
    m.part(barrel, color, 0, 0, z, new T.CylinderGeometry(r, r, length, 24), z > 0.46).rotation.x = halfPi;
  }
}

function sofa(m: Model, seat: T.Group) {
  m.pool(seat, 0, 0.84, 0, 0.012, 0, 5.44, 2.319).rotation.x = -halfPi;
  m.box(seat, plum, 0, 0.206, 0, 3.375, 0.412, 0.867, 0.132);
  m.strip(seat, light, 0, 0.164, 0.438, 3.058, 0.014, 0.013);
  m.box(seat, 0x16444a, 0, 0.756, -0.391, 3.449, 1.063, 0.292, 0.143);
  for (const i of [-1, 0, 1]) {
    const x = 1.008 * i;
    m.box(seat, ocean, x, 0.479, 0.078, 1, 0.242, 0.937, 0.118);
    m.box(seat, 0x68a29a, x, 0.476, 0.546, 0.846, 0.009, 0.006);
    m.box(seat, ocean, x, 0.917, -0.247, 0.998, 0.768, 0.268, 0.133).rotation.x = -0.167;
    for (const p of [-0.211, 0.211]) {
      m.part(seat, 0x16444a, x + p, 0.96, -0.115, new T.SphereGeometry(0.018, 8, 6));
    }
  }
  for (const side of [-1, 1]) {
    m.box(seat, 0x16444a, side * 1.609, 0.558, 0.013, 0.215, 0.644, 1.102, 0.104);
    const pillow = group(seat, side * 1.226, 0.807, 0.117);
    pillow.rotation.set(-0.317, -side * 0.318, -side * 0.234);
    m.box(pillow, side < 0 ? saffron : coral, 0, 0, 0, 0.556, 0.503, 0.251, 0.122);
    for (const x of [-0.114, -0.076, 0.076, 0.114]) m.box(pillow, cream, x, 0, 0.125, 0.014, 0.267, 0.004);
  }
}

function coffeeTable(m: Model, table: T.Group) {
  m.pool(table, 0, 0.75, 0, 0.013, 0, 3.48, 1.563).rotation.x = -halfPi;
  const ellipse = (y: number, height: number, color: number, width: number, depth: number) => {
    const part = m.part(table, color, 0, y, 0, new T.CylinderGeometry(1, 1, height, 48));
    part.scale.set(width / 2, 1, depth / 2);
  };
  ellipse(0.061, 0.122, plum, 1.317, 0.553);
  ellipse(0.281, 0.438, fig, 0.652, 0.331);
  ellipse(0.528, 0.085, brass, 2.041, 0.845);
  ellipse(0.583, 0.034, cream, 2.059, 0.861);
  m.part(table, brass, 0, 0.632, 0, new T.CylinderGeometry(0.087, 0.115, 0.063, 20));
  m.part(table, light, 0, 0.751, 0, new T.CylinderGeometry(0.054, 0.082, 0.18, 20), true);
  m.pool(table, 0xffb66d, 0.51, 0, 0.753, 0.091, 0.8, 0.83);
  m.pool(table, 0xffaf4a, 0.39, 0, 0.608, 0, 1.09, 0.916).rotation.x = -halfPi;
}

// Two enamel prints hang by the lift. A cup forms the horizon
// beneath the sun in one and the ringed planet in the other.
function print(m: Model, panel: T.Group, day: boolean) {
  m.box(panel, plum, 0, 0, 0, 2.86, 1.66, 0.121, 0.057);
  m.box(panel, brass, 0, 0, 0.06, 2.75, 1.55, 0.016);
  const art = texture(960, 528, c => {
    c.fillStyle = day ? "#6c3040" : "#183443";
    c.fillRect(0, 0, 960, 528);
    c.fillStyle = day ? "#ff9f58" : "#65bfb2";
    c.beginPath(); c.arc(480, 268, 159, 0, Math.PI * 2); c.fill();
    c.strokeStyle = "#ffe1a4"; c.lineWidth = 6;
    for (const r of [244, 308]) {
      c.beginPath(); c.ellipse(480, 243, r, 61, day ? 0.161 : -0.161, 0, Math.PI * 2); c.stroke();
    }
    c.fillStyle = "#ffdfab";
    c.beginPath(); c.arc(480, 297, 187, 0, Math.PI); c.fill();
    c.lineWidth = 18;
    c.beginPath(); c.ellipse(660, 350, 65, 41, -0.39, 0, Math.PI * 2); c.stroke();
    c.fillRect(218, 477, 524, 11);
    c.font = "bold 29px monospace"; c.textAlign = "center";
    c.fillText(day ? "F I R S T   L I G H T" : "L A T E   W A T C H", 480, 62);
    for (let i = 0; i < 58; i++) c.fillRect(30 + i * 157 % 899, 91 + i * 43 % 333, 4, 4);
  });
  decal(panel, art, 0, 0, 0.07, 2.68, 1.475);
}

type Triple = [number, number, number];

export function lounge(m: Model): RoomPlan {
  shell(m);
  const solids: RoomPlan["solids"] = [];
  const objects: Prop[] = [];

  // Furniture and its contents use the same local coordinates
  // for geometry and picking. All interaction bounds are stored in deck space.
  function location(parent: T.Group, center: Triple) {
    const { x, y, z } = parent.localToWorld(new T.Vector3(...center));
    const direction = new T.Vector3(0, 0, 1).transformDirection(parent.matrixWorld);
    return { x, y, z, angle: Math.atan2(direction.x, direction.z) };
  }
  function mark(parent: T.Group, id: string, name: string, description: string,
    center: Triple, size: Triple, traits: Pick<Prop, "seat" | "item" | "action"> = {}) {
    const [width, height, depth] = size;
    const object: Prop = { id: "lounge-" + id, name, description, ...location(parent, center), width, height, depth, ...traits };
    objects.push(object);
    return object;
  }
  function place(parent: T.Group, x: number, z: number, width: number, depth: number, angle = 0) {
    const node = group(parent, x, 0, z);
    node.rotation.y = angle;
    solids.push({ ...location(node, [0, 0, 0]), width, depth });
    return node;
  }
  function hang(parent: T.Group, id: string, x: number, y: number, z: number, radius: number, power = 0) {
    pendant(m, parent, x, y, z, radius, power);
    mark(parent, id + "-lamp", "Reading lamp", "Amber light spills through the fins. The lower shade keeps glare off the windows.",
      [x, y, z], [2 * radius, 1.38 * radius, 2 * radius]);
  }
  function cup(parent: T.Group, id: string, name: string, description: string, center: Triple) {
    mark(parent, id, name, description, center, [0.18, 0.16, 0.15], { item: "mug" });
  }
  function citrus(id: string, x: number, z: number, angle: number, description: string) {
    const tree = group(m.root, x, 0, z);
    tree.rotation.y = angle;
    mark(tree, id, "Orange tree", description, [0, 1.3, 0], [1.6, 2.6, 0.8], { item: "tree" });
  }
  const table = place(m.root, -2.54, -0.68, 1.52, 1.52);
  const showDish = breakfast(m, table);
  mark(table, "crew-table", "Crew table", "Two places by the glass. Imani likes to watch the edge of the moon cross the rings over breakfast.",
    [0, 0.422, 0], [1.52, 0.844, 1.52], { action: "meal" });
  mark(table, "flowers", "Citrus blossom vase", "Three stems, cut this morning. Close up, the petals smell faintly of orange peel.",
    [-0.47, 1.102, 0], [0.263, 0.511, 0.181]);
  hang(table, "crew", 0, 2.354, 0, 0.466, 5.5);
  hang(table, "crew-left", -0.68, 2.89, -0.404, 0.232);
  hang(table, "crew-right", 0.641, 2.802, -0.35, 0.195);
  const plates: Prop[] = [];
  for (const s of [-1, 1]) {
    const seat = place(table, 0, s * 1.034, 0.75, 0.79, s > 0 ? Math.PI : 0);
    chair(m, seat, s > 0 ? ember : ocean);
    mark(seat, s > 0 ? "crew-near" : "crew-far", "Crew chair", s > 0
      ? "The best seat for a long breakfast. The planet fills the window over your companion’s shoulder."
      : "From here you can see everyone coming off the lift.", [0, 0.55, 0], [0.75, 1.1, 0.79], { seat: s > 0 ? 0 : Math.PI });
    plates.push(mark(table, s > 0 ? "plate-near" : "plate-far", "Breakfast", "A plate on the crew table.",
      [0, 0.951, s * 0.354], [0.408, 0.214, 0.408], { action: "meal" }));
    cup(table, s > 0 ? "mug" : "teacup", s > 0 ? "Breakfast mug" : "Tea mug",
      s > 0 ? "A teal stripe rings the breakfast mug. The tea is still warm." : "The scent of black tea and citrus lingers at the rim.",
      [s * 0.307, 0.929, s * 0.264]);
  }
  mark(table, "orange", "Fresh orange", "A round, fragrant orange. The rind still carries a few drops from the misting cycle.",
    [0.52, 0.914, 0], [0.14, 0.14, 0.14], { item: "orange" });
  function setMeal(choice: Meal) {
    showDish(choice);
    const [name, description] = {
      toast: ["Citrus toast", "Sourdough with orange marmalade. A few grains of salt sparkle on the crust."],
      fruit: ["Orchard bowl", "Chilled pear slices, grapes and strawberries."],
      tea: ["Tea for two", "Steam from the pot smells of black tea and orange peel."],
    }[choice];
    for (const plate of plates) Object.assign(plate, { name, description });
  }
  setMeal("toast");

  const unit = place(m.root, 4.16, 5.86, 2.25, 1.14, -halfPi);
  replicator(m, unit);
  mark(unit, "fabricator", "Replicator", "The cover keeps the heat in. Choose a dish here to change what’s served at the crew table.",
    [0, 1.426, 0], [2.247, 2.767, 1.137], { action: "fabricator" });

  const scope = place(m.root, 0, -2.29, 0.76, 0.89);
  telescope(m, scope);
  mark(scope, "scope", "Observation telescope", "The glass is trained on Caelus. The mount compensates for Meridian’s motion.",
    [0, 0.79, 0], [0.76, 1.58, 0.91], { action: "observe" });

  // One sofa, with an independent camera position on each cushion.
  const couch = place(m.root, 3.694, 0.69, 3.45, 1.104, -halfPi);
  sofa(m, couch);
  for (const i of [-1, 0, 1]) {
    mark(couch, "starboard-window-" + (i + 2), "Sofa · " + (i + 2),
      "The cushions give a little at the seams. You can watch the light change on the opposite window.",
      [i * 1.008, 0.65, 0], [1.005, 1.3, 1.104], { seat: halfPi });
  }
  const low = place(m.root, 2.459, 0.69, 2.059, 0.861, -halfPi);
  coffeeTable(m, low);
  mark(low, "starboard-table", "Coffee table", "A low oval table. A faint ring in the surface marks where someone left a hot cup.",
    [0, 0.3, 0], [2.059, 0.6, 0.861]);
  mark(low, "starboard-table-votive", "Table light", "A sealed cell warms the light to the color of a candle flame.",
    [0, 0.724, 0], [0.23, 0.249, 0.23]);
  hang(low, "starboard-window", 0.481, 2.215, -0.456, 0.345, 4.24);
  mark(low, "book", "Field atlas", "A folded sheet marks a page of star charts. Someone has scribbled a marmalade recipe on the back.",
    [-0.604, 0.62, 0.012], [0.21, 0.04, 0.28], { item: "book" });
  cup(low, "starboard-cup", "Ceramic mug", "A warm ceramic mug. Its base has a rubber ring to keep it from slipping.",
    [0.595, 0.68, 0.057]);

  for (const side of [-1, 1]) {
    const day = side < 0;
    const size = day ? 1 : 0.737;
    const panel = group(m.root, side * 4.657, 2.06, day ? 5.76 : 8.28);
    panel.rotation.y = -side * halfPi;
    panel.scale.set(size, size, 1);
    print(m, panel, day);
    mark(panel, day ? "port-print" : "starboard-print", day ? "First Light" : "Late Watch",
      "A pair of prints by two crewmates on opposite watches. Both drew the view over their first cup of tea.",
      [0, 0, 0], [2.86 * size, 1.66 * size, 0.14]);
  }

  citrus("orange-tree", -1.7, 2.1, 0, "A dwarf orange tree. The fragrant peel makes a good addition to black tea.");
  citrus("bow-tree", 3.86, -1.89, -halfPi, "White blossoms are just opening between the glossy leaves.");
  citrus("aft-tree", -3.85, 7.873, halfPi, "Several clusters of small oranges hang from the lower branches.");

  return {
    solids, objects, setMeal,
    spots: [
      { id: "meal", x: table.position.x, y: 1.17, z: table.position.z },
      { id: "observe", x: scope.position.x, y: 1.55, z: scope.position.z },
      { id: "fabricator", x: 3.74, y: 1.65, z: unit.position.z },
    ],
  };
}
