import * as T from "three";
import { amber, cream, cyan, graphite, ivory, silver, slate, teal } from "./finishes";
import { planting } from "./garden";
import { decal, group, Model, texture } from "./model";
import { serving } from "./serving";
import type { ItemKind } from "./room";

function mug(m: Model, empty: boolean) {
  const cup = group(m.root, -0.019, 0, 0);
  // The inner wall and foot remain visible after the last sip.
  const profile = [[0, 0], [0.052, 0], [0.058, 0.008], [0.071, 0.156],
    [0.069, 0.16], [0.064, 0.16], [0.051, 0.016], [0, 0.016]];
  m.part(cup, ivory, 0, 0, 0, new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 28));
  m.part(cup, teal, 0, 0.117, 0, new T.CylinderGeometry(0.069, 0.067, 0.024, 28, 1, true));
  m.part(cup, 0xe8a650, 0, 0.139, 0, new T.CylinderGeometry(0.07, 0.07, 0.005, 28, 1, true));
  const handle = m.part(cup, ivory, 0.068, 0.082, 0, new T.TorusGeometry(0.032, 0.009, 8, 22, Math.PI + 0.42));
  handle.rotation.z = -Math.PI / 2 - 0.21;
  if (!empty) m.part(cup, 0x652811, 0, 0.139, 0, new T.CylinderGeometry(0.063, 0.063, 0.003, 24));
}

function atlas(m: Model) {
  m.box(m.root, cream, 0.003, 0.02, 0, 0.196, 0.032, 0.271, 0.003);
  for (const y of [0.002, 0.038]) m.box(m.root, teal, 0, y, 0, 0.21, 0.004, 0.28);
  m.box(m.root, teal, -0.099, 0.02, 0, 0.012, 0.04, 0.28, 0.006);
  for (const z of [-0.114, -0.102, 0.098, 0.106]) {
    m.box(m.root, 0xd8a65d, -0.105, 0.02, z, 0.001, 0.032, 0.004);
  }
  const cover = texture(384, 512, c => {
    c.fillStyle = "#104b5b";
    c.fillRect(0, 0, 384, 512);
    c.strokeStyle = c.fillStyle = "#ffd788";
    c.lineWidth = 4;
    c.strokeRect(10, 10, 364, 492);
    c.textAlign = "center";
    c.font = "bold 43px serif";
    c.fillText("FIELD ATLAS", 192, 84);
    c.font = "22px monospace";
    c.fillText("M E R I D I A N", 192, 462);
    c.translate(192, 270);
    c.rotate(-0.42);
    for (let i = 0; i < 5; i++) {
      c.beginPath(); c.ellipse(0, 0, 123, 24 + i * 24, 0, 0, Math.PI * 2); c.stroke();
    }
    c.beginPath(); c.arc(0, 0, 39, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(-105, -25, 14, 0, Math.PI * 2); c.fill();
  });
  decal(m.root, cover, 0.005, 0.0405, 0, 0.193, 0.264).rotation.x = -Math.PI / 2;
}

function scanner(m: Model, active: boolean) {
  m.box(m.root, graphite, 0, 0.035, 0, 0.18, 0.07, 0.3, 0.021);
  m.box(m.root, silver, 0, 0.068, 0, 0.164, 0.018, 0.283, 0.008);
  m.box(m.root, graphite, 0, 0.076, -0.041, 0.145, 0.007, 0.167);
  for (const s of [-1, 1]) {
    m.part(m.root, active ? cyan : teal, s * 0.047, 0.037, -0.15,
      new T.CylinderGeometry(0.019, 0.019, 0.003, 14), active).rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++) {
      m.part(m.root, s > 0 && i === 2 ? amber : slate, s * 0.039, 0.078, 0.068 + i * 0.028,
        new T.CylinderGeometry(0.011, 0.011, 0.004, 12));
    }
  }
  for (let i = 0; i < 19; i++) {
    const h = active ? 0.011 + Math.sin(i * 0.76) ** 2 * 0.067 : 0.004;
    m.part(m.root, active ? cyan : teal, (i - 9) * 0.0066, 0.08, -0.042, new T.BoxGeometry(0.004, 0.001, h), active);
  }
}

// The low shelf pots and the two large floor plants share the same leaves.
export function plant(m: Model, parent: T.Group, x: number, y: number, z: number, size: number, watered = false) {
  const pot = group(parent, x, y, z);
  pot.scale.setScalar(size);
  m.part(pot, ivory, 0, 0.125, 0, new T.CylinderGeometry(0.16, 0.115, 0.25, 18));
  m.part(pot, slate, 0, 0.225, 0, new T.CylinderGeometry(0.165, 0.161, 0.041, 18));
  m.part(pot, watered ? 0x1c222a : 0x593e32, 0, 0.25, 0, new T.CylinderGeometry(0.148, 0.148, 0.015, 18));
  const greens = [0x799438, 0x357047, 0xa7bb54, 0x58994f, 0x418552];
  for (let i = 0; i < 19; i++) {
    const leaf = group(pot, 0, 0.246, 0);
    leaf.rotation.set(i / 13, 2.4 * i, 0, "YXZ");
    const r = 0.31 - 0.006 * i + Math.sin(i * 7) * 0.04;
    m.part(leaf, greens[i % greens.length], 0, r, 0, new T.SphereGeometry(1, 6, 5)).scale.set(0.071, r, 0.029);
    if (watered && i % 3 === 0) {
      m.part(leaf, 0x98dce4, 0, 1.38 * r, -0.026, new T.SphereGeometry(0.016, 8, 6));
    }
  }
}

// Bake each item in its own coordinate system so the caller can put its
// origin directly on a tabletop or floor, even after carrying it to a new deck.
export function portable(item: ItemKind, used = false): T.Group {
  const m = new Model();
  switch (item) {
    case "tree": {
      const bed = group(m.root, 0, 0, 0);
      bed.scale.y = 0.93;
      planting(m)(bed, 0, 0, 1, true, used);
      break;
    }
    case "toast": case "fruit": case "tea": serving(m, item); break;
    case "mug": mug(m, used); break;
    case "book": atlas(m); break;
    case "orange":
      m.part(m.root, 0xff8419, 0, 0.065, 0, new T.SphereGeometry(0.07, 18, 12)).scale.y = 0.93;
      m.part(m.root, 0x568536, 0, 0.129, 0, new T.CylinderGeometry(0.006, 0.016, 0.009, 8));
      m.part(m.root, 0x779b40, 0.016, 0.13, 0, new T.SphereGeometry(0.017, 9, 5)).scale.set(1.4, 0.26, 0.68);
      break;
    case "plant": plant(m, m.root, 0, 0, 0, 0.48, used); break;
    case "tool": scanner(m, used); break;
  }
  return m.bake();
}
