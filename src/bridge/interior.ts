import * as T from "three";
import { decal, group, Model, texture } from "./model";
import { lift, office, podium } from "./locations";
import { rooms } from "./room";
import { carpet, ceiling, cream, ivory, pearl, graphite, slate, silver, cyan, light, teal } from "./finishes";

const { front, halfWidth } = rooms.bridge;
const height = 4.65;

function viewport(m: Model, bay: T.Group, span: number) {
  m.box(bay, cream, 0, 0.32, 0, span, 0.68, 0.36);
  m.box(bay, graphite, 0, 0.645, 0.04, span, 0.16, 0.48, 0.035);
  m.box(bay, ivory, 0, 0.748, 0.04, span, 0.073, 0.5, 0.024);
  m.strip(bay, cyan, 0, 0.64, 0.285, span, 0.02, 0.014);
  m.box(bay, slate, 0, 0.1, 0.19, span, 0.2, 0.08);
  m.box(bay, graphite, 0, height - 0.36, 0, span, 0.72, 0.55, 0.085);
  m.box(bay, cream, 0, height - 0.34, 0.2, span, 0.51, 0.37, 0.07);
  m.strip(bay, light, 0, height - 0.66, 0.281, span, 0.05, 0.025);
  m.pool(bay, 0, 0.65, 0, 0.01, 0.23, span * 1.6, 1.5).rotation.x = -Math.PI / 2;
}

function spar(m: Model, parent: T.Group, x: number, rake: number) {
  const frame = group(parent, x, height / 2, 0);
  frame.rotation.z = rake;
  m.box(frame, graphite, 0, 0, 0, 0.37, height, 0.55, 0.056);
  m.box(frame, ivory, 0, 0, 0.22, 0.28, height, 0.27, 0.06);
  m.strip(frame, light, 0, 0, 0.365, 0.041, 3.18, 0.02);
  for (const end of [-1, 1]) {
    m.box(frame, pearl, 0, end * 1.81, 0.23, 0.49, 0.47, 0.35, 0.085);
    m.box(frame, slate, 0, end * 1.63, 0.41, 0.25, 0.055, 0.013);
  }
}

// A composite bulkhead spans the back of the adjoining room. The two
// sections end at the door jambs, leaving a real opening in the wall.
function bulkhead(m: Model, start: number, end: number) {
  const wall = group(m.root, halfWidth, 0, (start + end) / 2);
  wall.rotation.y = -Math.PI / 2;
  const length = end - start;
  m.box(wall, slate, 0, height / 2, 0, length, height, 0.32);
  const n = Math.ceil(length / 1.65);
  const w = length / n;
  for (let i = 0; i < n; i++) {
    const x = w * (0.5 + i) - length / 2;
    for (const s of [-1, 1]) {
      m.box(wall, cream, x, 2.71, 0.164 * s, w - 0.025, 3.13, 0.164, 0.05);
      m.box(wall, pearl, x, 0.57, 0.174 * s, w - 0.02, 0.91, 0.17, 0.041);
      m.strip(wall, light, x, 1.087, s * 0.212, w - 0.035, 0.021, 0.045);
      m.box(wall, silver, x, 3.57, s * 0.245, w * 0.55, 0.12, 0.026);
    }
  }
  m.box(wall, teal, 0, 1.48, 0.253, length, 0.24, 0.035);
  m.strip(wall, light, 0, 3.98, 0.252, length, 0.09, 0.023);
}

export function interior(m: Model) {
  const length = lift.z - front, center = (lift.z + front) / 2;
  carpet(m, 0, center, 2 * halfWidth, length);
  ceiling(m, 0, center, 2 * halfWidth, length, height);
  const window = group(m.root, 0, 0, front);
  viewport(m, window, 2 * halfWidth);
  const port = group(m.root, -halfWidth, 0, center);
  port.rotation.y = Math.PI / 2;
  viewport(m, port, length);
  for (const x of [-4.2, 0, 4.2]) spar(m, port, x, 0);
  const corner = office.z - office.halfWidth;
  const starboard = group(m.root, halfWidth, 0, (front + corner) / 2);
  starboard.rotation.y = -Math.PI / 2;
  viewport(m, starboard, corner - front);
  spar(m, starboard, (corner - front) / 2, 0);
  bulkhead(m, corner, office.z - office.halfDoor);
  bulkhead(m, office.z + office.halfDoor, lift.z);
  for (const s of [-1, 1]) {
    spar(m, window, s * 7.88, 0);
    spar(m, window, s * 4.65, -s * 0.29);
    const sill = group(window, s * 2.05, 0.78, 0);
    for (let i = -12; i <= 12; i++) {
      m.strip(sill, i % 4 ? silver : cyan, i * 0.148, 0.035, 0.048, 0.012, i % 4 ? 0.05 : 0.13, 0.014);
    }
    // Side lighting trunks drop below the overhead service bays.
    const trunk = group(m.root, s * 3.55, height - 0.48, center);
    m.box(trunk, slate, 0, 0, 0, 0.54, 0.54, length, 0.086);
    m.strip(trunk, light, 0, -0.269, 0, 0.36, 0.046, length);
    for (let i = -3; i <= 3; i++) {
      m.box(trunk, ivory, 0, 0, i * 2.32, 0.63, 0.63, 0.16, 0.036);
    }
    m.box(m.root, slate, s * 0.77, 0.003, 4.59, 0.048, 0.006, 10.23);
    for (let i = 0; i < 13; i++) {
      m.strip(m.root, light, s * 0.77, 0.008, 0.03 + i * 0.78, 0.028, 0.004, 0.36);
    }
  }
  // The projected scale marks the physical footprint of Meridian's emitter.
  const scale = texture(512, 512, c => {
    c.translate(256, 256);
    for (let i = 0; i < 120; i++) {
      c.fillStyle = i % 5 ? "#40627b" : "#132e45";
      c.fillRect(-1.5, 203, 3, i % 5 ? 12 : 25);
      c.rotate(Math.PI / 60);
    }
    c.lineWidth = 8;
    c.strokeStyle = "#44677c";
    c.beginPath();
    c.arc(0, 0, 194, 0, 2 * Math.PI);
    c.stroke();
  });
  const ring = decal(m.root, scale, podium.x, 0.012, podium.z, 2.75, 2.75);
  ring.material.alphaTest = 0.45;
  ring.rotation.x = -Math.PI / 2;
}
