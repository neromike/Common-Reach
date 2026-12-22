import * as T from "three";
import { group, Model, texture } from "./model";

export const cream = 0xeadfc9, ivory = 0xfff7e7, pearl = 0xd4dbe0;
export const graphite = 0x182432, slate = 0x415369, silver = 0x9eafb9;
export const teal = 0x176777, cyan = 0x66f2ff, light = 0xf2fbff, amber = 0xffb465;

type Weave = "bridge" | "study" | "hall" | "cabin" | "lounge";

// The same two yarns form different motifs in each compartment.
function pattern(style: Weave, x: number, d: number, swell: number) {
  switch (style) {
    case "study": { // Concentric ripples echo the compass rose.
      const r = Math.hypot(x + 0.394, d - 2.65);
      return Math.cos(r * 2.37 + 0.51 * Math.sin(x + 1.47 * d));
    }
    case "hall":
      return Math.cos(2.22 * x - 0.46 * Math.sin(d * 1.8)) + 0.12 * Math.cos(d * 3.6);
    case "cabin": // Long overlapping dunes across the room.
      return Math.sin(d * 1.68 + 1.28 * Math.cos(0.87 * x + d * 0.56)) + 0.39 * Math.cos(1.5 * x);
    case "lounge": // Rounded islands with a narrow cream outline.
      return Math.sin(x * 1.42 + d * 0.54) * Math.cos(d * 1.18 - x * 0.51) + 0.22 * Math.sin(d * 2);
    case "bridge":
      return Math.cos(x * 1.13 + swell + 0.79 * Math.sin(x * 0.92 + d * 0.59)) + 0.28 * Math.sin(d * 1.26 - x * 0.5);
  }
}

export function carpet(m: Model, x: number, z: number, width: number, depth: number, style: Weave = "bridge") {
  // One uninterrupted inlay per room. Long flowing contours carry across
  // the width of the deck, with individual fibres visible at foot level.
  const map = texture(1024, 1024, c => {
    let seed = 525;
    const noise = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const pixels = c.createImageData(1024, 1024);
    for (let v = 0; v < 1024; v++) {
      const d = v * depth / 1024;
      const swell = 1.22 * Math.sin(0.64 * d) + 0.56 * Math.cos(d * 1.23);
      for (let u = 0; u < 1024; u++) {
        const x = (u / 1024 - 0.5) * width;
        const band = pattern(style, x, d, swell);
        const linen = band > 0.21 || (band > -0.085 && band < -0.014);
        const pile = noise() * 30 - 16 + (u % 2) * 3;
        const offset = (v * 1024 + u) * 4;
        pixels.data[offset] = (linen ? 225 : 139) + pile;
        pixels.data[offset + 1] = (linen ? 215 : 146) + pile;
        pixels.data[offset + 2] = (linen ? 196 : 153) + pile;
        pixels.data[offset + 3] = 255;
      }
    }
    c.putImageData(pixels, 0, 0);
  });
  // Fade the light where the carpet meets the wall without a shadow pass.
  const plane = new T.PlaneGeometry(width, depth, Math.ceil(width * 2), Math.ceil(depth * 2));
  const points = plane.attributes.position;
  const tint = new T.BufferAttribute(new Float32Array(points.count * 3), 3);
  for (let i = 0; i < points.count; i++) {
    const edge = Math.min(width / 2 - Math.abs(points.getX(i)), depth / 2 - Math.abs(points.getY(i)));
    const level = 1 - 0.58 * Math.exp(-edge * 2.1);
    tint.setXYZ(i, level, level, level);
  }
  plane.setAttribute("color", tint);
  const floor = new T.Mesh(plane, new T.MeshLambertMaterial({ map, vertexColors: true }));
  floor.position.set(x, 0, z);
  floor.rotation.x = -Math.PI / 2;
  m.root.add(floor);
}

export function ceiling(m: Model, x: number, z: number, width: number, depth: number, height: number) {
  const bay = group(m.root, x, height, z);
  m.box(bay, graphite, 0, 0.06, 0, width, 0.12, depth);
  const count = Math.round(depth / 2.65);
  const span = depth / count;
  const edge = width / 2;
  const rail = width * 0.29;
  for (const side of [-1, 1]) {
    const r = group(bay, 0, 0, 0);
    r.rotation.y = side === 1 ? 0 : Math.PI;
    for (const axis of [0.73, rail, edge - 0.64]) {
      m.box(r, slate, axis, -0.135, 0, 0.14, 0.27, depth);
      m.strip(r, axis === rail ? cyan : light, axis, -0.274, 0, 0.052, 0.012, depth);
    }
    for (let i = 0; i < count; i++) {
      const b = group(r, 0, 0, (i + 0.5) * span - depth / 2);
      m.box(b, pearl, (rail + 0.87) / 2, -0.085, 0, rail - 1.16, 0.17, span - 0.09, 0.035);
      m.box(b, cream, (rail + edge + 0.15) / 2, -0.08, 0, edge - rail - 1.07, 0.16, span - 0.08, 0.04);
      m.pool(b, 0xe9fbff, 0.37, 0.59, -0.327, 0, 2.64, span * 1.7).rotation.x = Math.PI / 2;
      m.box(b, silver, rail + 0.28, -0.08, 0, 0.11, 0.16, span - 0.04);
      m.strip(b, light, edge - 0.31, -0.12, 0, 0.29, 0.08, span - 0.16);
      for (let j = -4; j <= 4; j++) {
        m.box(b, graphite, rail - 0.5, -0.18, j * 0.085, 0.28, 0.028, 0.049);
      }
      m.box(b, graphite, 0.36, -0.15, 0, 0.64, 0.3, span - 0.06, 0.065);
      m.strip(b, light, 0.36, -0.302, 0, 0.46, 0.04, span - 0.29);
      m.strip(b, i % 3 === 0 ? amber : cyan, 0.34, -0.315, span / 2 - 0.09, 0.12, 0.036, 0.024);
      m.box(b, silver, rail / 2, -0.19, span / 2 - 0.04, rail + 0.22, 0.22, 0.07);
    }
  }
}
