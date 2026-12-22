import * as T from "three";
import { group, type Model } from "./model";

const walnut = 0x653e2b, oak = 0xc98751, ivory = 0xffe6b7, amber = 0xffba67;
const greens = [0x236750, 0x418b4b, 0x769f42, 0xa6c85b, 0x388463, 0x598e42];
const up = new T.Vector3(0, 1, 0);

// A folded oval has six faces per side. Avoid a sphere's hidden tessellation
// in the canopy while keeping each leaf visible and lit from below.
function leafSurface() {
  const outline = [
    [0, 0, 0], [-0.2, 0.07, 0.32], [-0.23, 0.1, 0.67],
    [0, 0, 1], [0.23, 0.1, 0.67], [0.2, 0.07, 0.32],
  ];
  const positions: number[] = [];
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length];
    positions.push(0, 0.21, 0.53, ...a, ...b, 0, 0.14, 0.53, ...b, ...a);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(new Float32Array(positions.length / 3 * 2), 2));
  geo.computeVertexNormals();
  return geo;
}

export function planting(m: Model) {
  const blade = leafSurface();
  function leaves(parent: T.Group, at: T.Vector3, count: number, size: number, angle: number) {
    for (let i = 0; i < count; i++) {
      const azimuth = i * 2.4 + angle;
      const length = size * (0.74 + Math.sin(azimuth * 2.6) * 0.23);
      const leaf = m.part(parent, greens[(i * 5 + count) % greens.length],
        at.x, at.y, at.z, blade.clone());
      leaf.scale.setScalar(length);
      leaf.rotation.set(0.6 - 1.8 * i / count, azimuth, Math.sin(azimuth * 3.2) * 0.7, "YXZ");
    }
  }

  function branch(parent: T.Group, from: T.Vector3, to: T.Vector3, radius: number) {
    const axis = to.clone().sub(from);
    const mid = from.clone().lerp(to, 0.5);
    const limb = m.part(parent, 0x815036, mid.x, mid.y, mid.z,
      new T.CylinderGeometry(radius * 0.54, radius, axis.length() + 0.018, 6, 1, true));
    limb.quaternion.setFromUnitVectors(up, axis.normalize());
  }

  // A pair of fruiting trees above a lower layer of broad-leaf herbs.
  return (parent: T.Group, x: number, z: number, side: number, tall: boolean) => {
    const bed = group(parent, x, 0, z);
    m.pool(bed, 0, 1, 0, 0.012, 0, 3.25, 1.78).rotation.x = -Math.PI / 2;
    m.box(bed, walnut, 0, 0.09, 0, 1.39, 0.18, 0.63, 0.06);
    m.box(bed, 0xce7548, 0, 0.31, 0, 1.55, 0.39, 0.76, 0.1);
    for (let i = -10; i <= 10; i++) {
      m.box(bed, oak, i * 0.069, 0.31, 0.375, 0.048, 0.31, 0.024);
    }
    m.box(bed, ivory, 0, 0.52, 0, 1.6, 0.13, 0.8, 0.06);
    m.box(bed, 0x422d25, 0, 0.58, 0, 1.44, 0.025, 0.66, 0.012);
    m.strip(bed, amber, 0, 0.105, 0.314, 1.34, 0.013, 0.014);
    m.pool(bed, amber, 0.3, 0, 0.016, 0.39, 2.2, 1.5).rotation.x = -Math.PI / 2;
    for (let i = -2; i <= 2; i++) {
      const stem = new T.Vector3(i * 0.266, 0.58, 0.09 * Math.cos(i * 3));
      const tuft = stem.clone().setY(0.745);
      branch(bed, stem, tuft, 0.013);
      leaves(bed, tuft, tall ? 11 : 8, 0.45, side + i);
    }
    const tree = group(bed, 0, 0.55, -0.05);
    if (tall) tree.scale.z = 0.83;
    else tree.scale.set(0.9, 0.74, 0.92);
    const root = new T.Vector3(side * 0.12, 0, 0);
    const fork = new T.Vector3(-side * 0.12, 0.71, 0);
    const crown = new T.Vector3(side * 0.08, 1.36, 0.03);
    branch(tree, root, fork, 0.069);
    branch(tree, fork, crown, 0.042);
    const sprays = tall ? 9 : 6;
    for (let i = 0; i < sprays; i++) {
      const a = i * 2.4 + side;
      const height = i / (sprays - 1);
      const span = height === 1 ? 0.17 : 0.51 + 0.14 * Math.cos(a * 2);
      const tip = new T.Vector3(Math.cos(a) * span, 0.9 + height, Math.sin(a) * 0.2);
      const start = fork.clone().lerp(crown, Math.max(0, (height - 0.25) / 0.75));
      const elbow = start.clone().lerp(tip, 0.63);
      elbow.y -= 0.095;
      branch(tree, start, elbow, 0.025);
      branch(tree, elbow, tip, 0.016);
      leaves(tree, elbow, tall ? 6 : 4, 0.29, a + 0.5);
      leaves(tree, tip, tall ? 13 : 9, 0.41, a);
      if (tall && i % 3 !== 2) {
        m.part(tree, i % 2 ? 0xffa129 : 0xf47923, tip.x, tip.y - 0.073, tip.z + 0.044,
          new T.SphereGeometry(0.059, 8, 5));
      }
    }
  };
}

function lamp(m: Model, wall: T.Group) {
  const base = group(wall, -3.08, 0, -0.19);
  m.pool(base, 0, 0.94, 0, 0.013, 0, 0.87, 0.87).rotation.x = -Math.PI / 2;
  m.part(base, walnut, 0, 0.032, 0, new T.CylinderGeometry(0.19, 0.245, 0.064, 24));
  m.part(base, oak, 0, 0.925, 0, new T.CylinderGeometry(0.019, 0.035, 1.8, 10));
  m.part(base, 0xffeab9, 0, 1.71, 0, new T.SphereGeometry(0.276, 24, 7), true).scale.y = 0.34;
  m.part(base, 0xb6512f, 0, 1.717, 0,
    new T.SphereGeometry(0.35, 24, 7, 0, 2 * Math.PI, 0, Math.PI / 2)).scale.y = 0.61;
  m.part(base, ivory, 0, 1.95, 0, new T.CylinderGeometry(0.045, 0.06, 0.05, 16));
  m.pool(base, amber, 0.46, 0, 1.64, 0.292, 1.25, 0.85);
  m.pool(base, amber, 0.22, 0, 0.017, 0, 2.1, 2.1).rotation.x = -Math.PI / 2;
}

export function windowSeat(m: Model, wall: T.Group, side: number) {
  const cloth = side > 0 ? 0x357c77 : 0xbb5839;
  const trim = side > 0 ? 0x194e50 : 0x863a28;
  m.pool(wall, 0, 1, 0, 0.012, -0.3, 10, 2.6).rotation.x = -Math.PI / 2;
  m.box(wall, walnut, 0, 0.145, -0.32, 5, 0.29, 0.73, 0.05);
  m.box(wall, oak, 0, 0.315, -0.32, 5.35, 0.125, 0.96, 0.059);
  m.strip(wall, amber, 0, 0.232, 0.046, 4.88, 0.019, 0.01);
  m.pool(wall, amber, 0.22, 0, 0.016, 0.1, 6, 1.45).rotation.x = -Math.PI / 2;
  for (let i = -2; i <= 2; i++) {
    const x = i * 1.02;
    m.box(wall, cloth, x, 0.46, -0.29, 1.017, 0.194, 0.88, 0.091);
    m.box(wall, cloth, x, 0.815, -0.636, 1.017, 0.73, 0.229, 0.112).rotation.x = -0.19;
    m.box(wall, trim, x, 0.459, 0.149, 0.88, 0.008, 0.009);
    for (const s of [-1, 1]) {
      m.part(wall, trim, x + s * 0.215, 0.84, -0.526, new T.SphereGeometry(0.018, 8, 5));
    }
  }
  for (const s of [-1, 1]) {
    m.box(wall, trim, s * 2.595, 0.54, -0.32, 0.18, 0.49, 0.95, 0.085);
    for (let i = 0; i < (s < 0 ? 2 : 1); i++) {
      const cushion = group(wall, s * (2.205 - 0.574 * i), 0.761, -0.284);
      cushion.rotation.set(-0.39, -s * 0.25, -s * (0.22 - i * 0.37));
      const color = i ? ivory : s < 0 ? 0xf7b43d : side > 0 ? 0xea784a : 0x38a399;
      m.box(cushion, color, 0, 0, 0, 0.56, 0.49, 0.268, 0.129);
      for (const shift of [-0.109, -0.081, 0.081, 0.109]) {
        m.box(cushion, i ? cloth : ivory, shift, 0, 0.134, 0.014, 0.26, 0.005);
      }
    }
  }
}

export function teaTable(m: Model, wall: T.Group) {
  const table = group(wall, 0.72, 0, 0.53);
  m.pool(table, 0, 0.93, 0, 0.014, 0, 1.07, 1.07).rotation.x = -Math.PI / 2;
  m.part(table, oak, 0, 0.29, 0, new T.CylinderGeometry(0.088, 0.206, 0.58, 24));
  m.part(table, walnut, 0, 0.565, 0, new T.CylinderGeometry(0.319, 0.29, 0.051, 32));
  m.part(table, ivory, 0, 0.591, 0, new T.CylinderGeometry(0.32, 0.318, 0.014, 32));
  const cup = group(table, 0.166, 0.598, -0.054);
  m.part(cup, 0x418581, 0, 0.055, 0, new T.CylinderGeometry(0.05, 0.039, 0.11, 20));
  m.part(cup, 0x53291a, 0, 0.111, 0, new T.CylinderGeometry(0.045, 0.045, 0.002, 20));
  m.part(cup, 0x418581, 0.054, 0.061, 0, new T.TorusGeometry(0.027, 0.008, 6, 16));
  for (let i = 0; i < 2; i++) {
    const book = group(table, -0.078, 0.613 + i * 0.03, 0.011);
    book.rotation.y = i ? 0.37 : -0.18;
    m.box(book, i ? 0xd16444 : 0x355060, 0, 0, 0, 0.176, 0.03, 0.244);
    m.box(book, ivory, 0.009, 0, 0, 0.161, 0.022, 0.246);
    m.box(book, amber, 0.012, 0.016, -0.044, 0.089, 0.003, 0.008);
  }
}

export function furnish(m: Model): void {
  const plant = planting(m);
  for (const side of [-1, 1]) {
    plant(m.root, side * 4.8, -5.85, side, true);
    // Local +Z always faces into the room, +X runs along the window.
    const wall = group(m.root, side * 7.09, 0, 1);
    wall.rotation.y = -side * Math.PI / 2;
    windowSeat(m, wall, side);
    lamp(m, wall);
    teaTable(m, wall);
    plant(wall, -4.9, -0.17, side, false);
    plant(wall, 4.36, -0.17, -side, false);
  }
}
