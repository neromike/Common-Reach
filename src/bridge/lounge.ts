import * as T from "three";
import { decal, group, Model, texture } from "./model";
import { carpet, cream, cyan, graphite, ivory, pearl, silver, slate, teal } from "./finishes";
import type { Meal, Prop, RoomPlan } from "./room";

const ocean = 0x28776f, fig = 0x533650, ember = 0xc75240, plum = 0x33273d;
const saffron = 0xe7a557, coral = 0xee8457, brass = 0xe2a45d, light = 0xffd89c;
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
    [-1, 0.59, 0.17, plum], [0.19, 0.46, 0.23, fig],
    [0.46, 0.65, 0.2, graphite], [0.48, 0.499, 0.212, light],
  ]) {
    const shape = outer < 0 ? panel : opening(outer);
    shape.holes.push(opening(inner));
    const surround = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 6 });
    m.part(wall, color, 0, 2.7, -0.04, surround, color === light);
  }
  m.box(wall, plum, 0, 0.22, 0.14, width, 0.44, 0.34);
  m.box(wall, brass, 0, 0.505, 0.16, width, 0.15, 0.5, 0.06);
  m.strip(wall, light, 0, 0.429, 0.318, width, 0.026, 0.02);
  m.pool(wall, 0, 0.73, 0, 0.012, 0.25, width * 1.7, 1.5).rotation.x = -halfPi;
}

function shell(m: Model) {
  carpet(m, 0, 1.8, 16.18, 16.55);
  // A low, softly lit canopy over each row of booths keeps the forward
  // view open. The rings are visible from the tables instead of down a corridor.
  m.box(m.root, plum, 0, 5.46, 1.8, 16.22, 0.14, 16.5);
  for (let j = -5; j <= 5; j++) {
    m.box(m.root, fig, 0, 5.34, 1.8 + j * 1.49, 7.43, 0.144, 1.458, 0.068);
  }
  panorama(m, group(m.root, 0, 0, -6.4), 16.12, 2.52);
  for (const s of [-1, 1]) {
    m.box(m.root, plum, s * 5.74, 5.026, 1.8, 4.26, 0.87, 16.44, 0.395);
    m.box(m.root, fig, s * 5.74, 4.64, 1.8, 3.92, 0.236, 16.44, 0.116);
    for (const x of [3.88, 4.01, 7.52]) m.strip(m.root, light, s * x, 4.521, 1.8, 0.028, 0.022, 16.38);
    m.pool(m.root, coral, 0.36, s * 4.18, 4.464, 1.8, 2.5, 25).rotation.x = halfPi;
    for (const z of [-2.3, 5.9]) {
      const side = group(m.root, 8 * s, 0, z);
      side.rotation.y = -s * halfPi;
      panorama(m, side, 8.2, 1.84);
    }
    for (const z of [-6.2, 1.8, 9.78]) {
      // Above the window seat, stop the light short of the back cushions.
      const bottom = z === 1.8 ? 1.25 : 0;
      m.box(m.root, fig, s * 7.84, 2.7 + bottom / 2, z, 0.4, 5.4 - bottom, 0.41, 0.095);
      m.box(m.root, brass, s * 7.639, 3.01, z, 0.031, 3.29, 0.141, 0.015);
      m.strip(m.root, light, s * 7.621, 3.01, z, 0.018, 3.15, 0.055);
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
  const drop = 5.4 - height;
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

function fabricator(m: Model, bay: T.Group) {
  m.pool(bay, 0, 0.91, 0, 0.016, 0, 4, 2.15).rotation.x = -halfPi;
  m.box(bay, graphite, 0, 0.12, 0, 2.1, 0.24, 0.78, 0.079);
  m.box(bay, fig, 0, 0.526, 0, 2.28, 0.8, 0.91, 0.086);
  m.box(bay, graphite, 0, 0.527, 0.454, 2.034, 0.606, 0.019, 0.009);
  for (const s of [-1, 1]) {
    m.box(bay, ocean, s * 0.504, 0.527, 0.476, 0.99, 0.581, 0.049, 0.024);
    m.box(bay, brass, s * 0.163, 0.684, 0.504, 0.18, 0.045, 0.011);
  }
  m.strip(bay, light, 0, 0.12, 0.394, 1.95, 0.022, 0.017);
  m.box(bay, cream, 0, 0.937, 0, 2.45, 0.135, 1.07, 0.064);
  m.box(bay, ocean, 0, 1.592, -0.263, 2.21, 1.438, 0.48, 0.2);
  m.box(bay, brass, 0, 1.437, -0.045, 1.067, 0.86, 0.19, 0.089);
  m.box(bay, graphite, 0, 1.437, 0.042, 1.016, 0.804, 0.105, 0.052);
  m.box(bay, plum, 0, 2.05, 0.077, 1.26, 0.402, 0.695, 0.122);
  m.strip(bay, light, 0, 1.852, 0.237, 0.887, 0.022, 0.219);
  const emblem = texture(512, 112, c => {
    c.fillStyle = "#172a3a";
    c.fillRect(0, 0, 512, 112);
    c.fillStyle = "#d0f8fa";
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
      if (i) m.box(bay, brass, x, y - 0.039, 0.117, 0.467, 0.055, 0.338, 0.024);
      for (let j = 0; j < 4; j++) {
        const color = (j + i) % 2 ? cream : s > 0 ? saffron : coral;
        m.part(bay, color, x, y + 0.037 + j * 0.055, 0.15, new T.CylinderGeometry(0.145, 0.089, 0.094, 20));
      }
    }
    m.strip(bay, light, s * 0.445, 1.45, 0.094, 0.02, 0.631, 0.013);
  }
  m.part(bay, graphite, 0, 1.033, 0.301, new T.CylinderGeometry(0.281, 0.3, 0.065, 32));
  m.part(bay, light, 0, 1.072, 0.301, new T.CylinderGeometry(0.251, 0.251, 0.019, 32), true);
  m.part(bay, cream, 0, 1.097, 0.301, new T.CylinderGeometry(0.231, 0.209, 0.031, 32));
  m.part(bay, silver, 0, 1.113, 0.301, new T.SphereGeometry(0.207, 24, 10, 0, 2 * Math.PI, 0, halfPi));
  m.part(bay, graphite, 0, 1.339, 0.301, new T.SphereGeometry(0.039, 12, 8));
  m.pool(bay, 0xffa251, 0.35, 0, 1.4, 0.142, 1.45, 1.41);
  const lamp = new T.PointLight(0xffc273, 0.72, 1.5);
  lamp.position.set(0, 1.745, 0.36);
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

// A backlit enamel sign and a citrus press share the fabricator's service counter.
function galley(m: Model, bay: T.Group) {
  fabricator(m, bay);
  const sign = texture(1280, 304, c => {
    c.fillStyle = "#272034"; c.fillRect(0, 0, 1280, 304);
    c.translate(159, 152);
    c.fillStyle = "#f47444";
    c.beginPath(); c.arc(0, 0, 83, 0, 2 * Math.PI); c.fill();
    c.strokeStyle = "#ffe5a4"; c.lineWidth = 6;
    c.beginPath(); c.ellipse(0, 0, 131, 39, -0.38, 0, 2 * Math.PI); c.stroke();
    c.fillStyle = "#ffda77";
    for (let i = 0; i < 8; i++) {
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 69, i * Math.PI / 4 + 0.05, (i + 1) * Math.PI / 4 - 0.05);
      c.fill();
    }
    c.textAlign = "center";
    c.fillStyle = "#ffeed1"; c.shadowColor = "#ff9b60"; c.shadowBlur = 10;
    c.font = "bold 133px sans-serif"; c.fillText("PERIHELION", 594, 16);
    c.fillStyle = "#ffbf79";
    c.font = "bold 47px monospace"; c.fillText("O R B I T A L    C A F É", 594, 97);
  });
  const plaque = group(bay, 1.38, 3.152, 0.16);
  plaque.rotation.y = 0.47;
  for (const x of [-0.758, 0.758]) m.box(plaque, brass, x, 1.336, -0.035, 0.033, 2.315, 0.033);
  m.box(plaque, brass, 0, 0, -0.041, 2.118, 0.615, 0.145, 0.069);
  m.box(plaque, plum, 0, 0, 0.009, 2.079, 0.577, 0.118, 0.057);
  decal(plaque, sign, 0, 0, 0.07, 2.003, 0.475);
  const counter = group(bay, 2.283, 0, 0);
  m.pool(counter, 0, 0.88, 0.14, 0.014, 0, 5.45, 2.11).rotation.x = -halfPi;
  for (const [y, h, depth, color] of [
    [0.109, 0.218, 0.866, graphite], [0.522, 0.746, 0.95, ocean],
    [0.202, 0.05, 0.989, brass], [0.861, 0.035, 0.999, light], [0.937, 0.135, 1.07, cream],
  ]) {
    m.part(counter, color, 0, y, 0, new T.BoxGeometry(2.207, h, depth), color === light);
    m.part(counter, color, 1.102, y, 0, new T.CylinderGeometry(depth / 2, depth / 2, h, 32), color === light);
  }
  for (let i = -7; i <= 7; i++) m.box(counter, 0x419286, i * 0.145, 0.526, 0.477, 0.038, 0.59, 0.017);
  const board = texture(768, 390, c => {
    c.fillStyle = "#173438"; c.fillRect(0, 0, 768, 390);
    c.fillStyle = "#ffbf74";
    c.font = "bold 40px monospace"; c.fillText("ALL DAY   /   DECK 04", 47, 61);
    for (const [j, dish] of ["Citrus toast", "Orchard bowl", "Tea for two"].entries()) {
      c.fillStyle = "#fff1db"; c.font = "bold 55px sans-serif"; c.fillText(dish, 47, j * 88 + 161);
      c.fillStyle = "#7fc8b9"; c.font = "36px monospace"; c.fillText("0" + (j + 1), 661, j * 88 + 156);
    }
  });
  m.box(counter, plum, 0.09, 1.699, -0.351, 2.38, 1.48, 0.25, 0.12);
  m.box(counter, brass, 0.09, 1.936, -0.223, 1.908, 0.972, 0.026, 0.013);
  decal(counter, board, 0.09, 1.936, -0.207, 1.862, 0.945);
  for (let i = 0; i < 3; i++) {
    const x = -0.555 + i * 0.432;
    m.part(counter, [coral, saffron, teal][i], x, 1.208, 0.028, new T.CylinderGeometry(0.126, 0.114, 0.392, 20));
    m.part(counter, brass, x, 1.411, 0.028, new T.CylinderGeometry(0.112, 0.13, 0.042, 20));
    m.box(counter, graphite, x, 1.164, 0.174, 0.063, 0.066, 0.142, 0.03);
  }
  return plaque;
}

function booth(m: Model, bench: T.Group, width: number, count: number, cloth: number) {
  m.pool(bench, 0, 0.8, 0, 0.012, 0, width * 1.7, 1.94).rotation.x = -halfPi;
  m.box(bench, plum, 0, 0.206, 0, width - 0.084, 0.412, 0.777, 0.087);
  m.strip(bench, light, 0, 0.164, 0.386, width - 0.174, 0.015, 0.012);
  m.box(bench, fig, 0, 0.835, -0.365, width, 1.095, 0.212, 0.1);
  m.box(bench, brass, 0, 1.302, -0.463, width - 0.157, 0.029, 0.024);
  const span = width / count;
  for (let j = 0; j < count; j++) {
    const x = span * (j + 0.5) - width / 2;
    m.box(bench, cloth, x, 0.467, 0.076, span - 0.008, 0.212, 0.81, 0.105);
    m.box(bench, brass, x, 0.467, 0.48, span - 0.164, 0.009, 0.006);
    for (const d of [-1, 0, 1]) {
      m.box(bench, cloth, x + d * span / 3, 0.931, -0.24, span / 3 - 0.004, 0.805, 0.215, 0.105).rotation.x = -0.126;
    }
  }
}

function cafeTable(m: Model, table: T.Group, width: number, depth: number) {
  m.pool(table, 0, 0.8, 0, 0.013, 0, width * 1.95, depth * 2.1).rotation.x = -halfPi;
  for (const s of [-1, 1]) {
    const x = width * s * 0.3;
    m.part(table, graphite, x, 0.381, 0, new T.CylinderGeometry(0.092, 0.116, 0.744, 16));
    m.part(table, brass, x, 0.042, 0, new T.CylinderGeometry(0.167, 0.219, 0.074, 16));
  }
  m.box(table, brass, 0, 0.746, 0, width, 0.112, depth, 0.055);
  m.box(table, cream, 0, 0.809, 0, width + 0.023, 0.057, depth + 0.023, 0.027);
  m.box(table, fig, 0, 0.84, 0, 0.381, 0.009, depth + 0.032);
  m.part(table, brass, 0, 0.872, 0, new T.CylinderGeometry(0.087, 0.115, 0.056, 20));
  m.part(table, light, 0, 0.989, 0, new T.CylinderGeometry(0.054, 0.082, 0.18, 20), true);
  m.pool(table, 0xffb66d, 0.51, 0, 1, 0.09, 0.8, 0.83);
  m.pool(table, 0xffaf4a, 0.39, 0, 0.847, 0, 1.09, 0.916).rotation.x = -halfPi;
}

// Two enamel prints hang opposite the windows. A cup forms the horizon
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

  // Tables, their contents and the booths use the same local coordinates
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
    mark(parent, id + "-lamp", "Perihelion lamp", "Amber light spills through the fins. The lower shade keeps glare off the windows.",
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
  function seats(id: string, name: string, x: number, z: number, width: number,
    count: number, yaw: number, cloth: number, description: string) {
    const bench = place(m.root, x, z, width, 0.97, yaw + Math.PI);
    booth(m, bench, width, count, cloth);
    const span = width / count;
    for (let j = 0; j < count; j++) {
      mark(bench, id + "-" + (j + 1), name + " · " + (j + 1), description,
        [span * (j + 0.5) - width / 2, 0.69, 0], [span, 1.38, 0.97], { seat: yaw });
    }
  }
  function diningTable(id: string, name: string, x: number, z: number, width: number, depth: number) {
    const tabletop = place(m.root, x, z, width, depth);
    cafeTable(m, tabletop, width, depth);
    mark(tabletop, id, name, "A satin ceramic top with two anchored feet. Someone has traced little circles in the condensation.",
      [0, 0.42, 0], [width, 0.84, depth]);
    mark(tabletop, id + "-votive", "Table light", "A sealed light cell. A little pulse in the diffuser gives the illusion of a flame.",
      [0, 0.965, 0], [0.219, 0.24, 0.219]);
    return tabletop;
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
      fruit: ["Orchard bowl", "Pear slices, grapes and strawberries chilled in the galley."],
      tea: ["Tea for two", "Steam from the pot smells of black tea and orange peel."],
    }[choice];
    for (const plate of plates) Object.assign(plate, { name, description });
  }
  setMeal("toast");

  const kitchen = place(m.root, 3.54, -1.57, 2.45, 1.15, -0.68);
  const plaque = galley(m, kitchen);
  mark(kitchen, "fabricator", "Galley fabricator", "A covered plate waits in the serving bay. Choose a dish here to change the setting at the crew table.",
    [0, 1.126, 0], [2.45, 2.247, 1.09], { action: "fabricator" });
  mark(plaque, "sign", "Perihelion", "The point in an orbit nearest the Sun. The cooks chose a slice of orange for their emblem.",
    [0, 0, -0.022], [2.118, 0.615, 0.184]);
  place(kitchen, 2.531, 0, 2.771, 1.069);
  mark(kitchen, "bar", "Citrus bar", "A curved ceramic counter. The little channels below the rim drain spilled juice back to the recycler.",
    [2.531, 0.502, 0], [2.771, 1.005, 1.069]);
  mark(kitchen, "menu", "All-day menu", "Citrus toast, orchard bowls and tea for two. A night watch ends at breakfast for somebody.",
    [2.373, 1.699, -0.314], [2.38, 1.481, 0.311], { action: "fabricator" });
  mark(kitchen, "press", "Cold press", "Each reservoir has a different blend. Today’s choices are blood orange, tangerine and mint.",
    [2.16, 1.221, 0.073], [1.157, 0.436, 0.371]);
  hang(kitchen, "bar", 3.093, 2.838, 0.59, 0.328, 4.84);
  for (let i = 0; i < 2; i++) {
    const x = 1.703 + i * 1.385;
    const stool = place(kitchen, x, 1.124, 0.72, 0.734, Math.PI);
    chair(m, stool, ember);
    mark(stool, "bar-chair-" + i, "Counter seat", "A padded seat beside the juice press. From here you can read the specials.",
      [0, 0.55, 0], [0.749, 1.105, 0.784], { seat: -0.68 });
  }
  cup(kitchen, "bar-mug", "Café mug", "A crew mug waiting at the end of the bar.", [3.271, 1.085, 0.245]);

  const scope = place(m.root, 0, -5.38, 0.76, 0.89);
  telescope(m, scope);
  mark(scope, "scope", "Observation telescope", "The glass is trained on Caelus. The mount compensates for Meridian’s motion.",
    [0, 0.79, 0], [0.76, 1.58, 0.91], { action: "observe" });

  for (const s of [-1, 1]) {
    const id = s < 0 ? "port" : "starboard";
    const x = s * 4.636;
    seats(id + "-window", "Window seat", x, -5.398, 3.888, 3, Math.PI, s < 0 ? ocean : ember,
      "A low banquette just below the viewing glass. The backrest hums quietly as the ship changes attitude.");
    const nook = diningTable(id + "-table", "Window table", x, -4.283, 2.429, 0.796);
    hang(nook, id + "-window", s * 0.708, 2.15, 0, 0.28);
    mark(nook, s < 0 ? "book" : "atlas", s < 0 ? "Field atlas" : "Pilot’s field atlas",
      s < 0 ? "An old café menu marks a page of star charts. Someone has corrected the marmalade recipe in pencil." : "The pages fall open at the next ring crossing.",
      [-s * 0.781, 0.858, 0.074], [0.21, 0.04, 0.28], { item: "book" });
    cup(nook, id + "-cup", "Window mug", "A warm ceramic mug. Its base has a rubber ring to keep it from slipping.",
      [s * 0.656, 0.918, 0.042]);
    const panel = group(m.root, s * 5.618, 2.159, 9.734);
    panel.rotation.y = Math.PI;
    print(m, panel, s < 0);
    mark(panel, id + "-print", s < 0 ? "First Light" : "Late Watch",
      "A print from the opening of Perihelion. The artists on each watch drew the view over their first cup of tea.",
      [0, 0, 0], [2.86, 1.66, 0.14]);
  }
  for (const [id, name, x, z, cloth] of [
    ["sun", "Sun booth", -5.765, -0.246, ember],
    ["ring", "Ring booth", -5.765, 5.428, ocean],
    ["moon", "Moon booth", 5.765, 5.428, ember],
  ] as const) {
    const guest = diningTable(id + "-table", name + " table", x, z, 2.233, 1.061);
    hang(guest, id, 0, 2.244, 0, 0.389, id === "sun" ? 0 : 4.8);
    for (const s of [-1, 1]) {
      seats(id + (s < 0 ? "-aft" : "-forward"), name, x, z + s * 1.018, 2.671, 2, s < 0 ? Math.PI : 0,
        cloth, s < 0 ? "A deep seat facing the lift. The high back softens the clink of the galley plates."
          : "A deep seat facing the observation windows. The usual spot for a quiet conversation after a watch.");
    }
    const aisle = -Math.sign(x);
    cup(guest, id + "-mug", "Tea mug", "A heavy stoneware mug from the café’s first set.", [aisle * 0.732, 0.918, 0.234]);
    mark(guest, id + "-orange", "Orange", "A ripe orange from the lounge trees, set out for the next watch.",
      [aisle * 0.408, 0.908, -0.209], [0.14, 0.14, 0.14], { item: "orange" });
  }

  citrus("orange-tree", -1.7, 2.1, 0, "A dwarf orange tree beside the aisle. The galley uses its peel to scent the tea.");
  citrus("bow-tree", -2.287, -3.671, 0.34, "Light from Caelus spills over the leaves. A few new blossoms are just opening.");
  citrus("press-tree", 6.981, 2.468, -halfPi, "A fruiting tree beside the press. Its water gauge glows under the glossy leaves.");
  citrus("aft-tree", 6.31, 7.967, Math.PI, "A late crop of small, fragrant oranges. The crew picks them on the way off shift.");

  return {
    solids, objects, setMeal,
    spots: [
      { id: "meal", x: table.position.x, y: 1.17, z: table.position.z },
      { id: "observe", x: scope.position.x, y: 1.55, z: scope.position.z },
      { id: "fabricator", x: 3.281, y: 1.657, z: -1.252 },
    ],
  };
}
