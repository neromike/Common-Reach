import * as T from "three";
import { decal, group, Model, texture } from "./model";
import { amber, cream, cyan, graphite, ivory, light, pearl, slate, teal } from "./finishes";
import { office } from "./locations";

export function sign(text: string) {
  return texture(768, 128, c => {
    c.fillStyle = "#102537";
    c.fillRect(0, 0, 768, 128);
    c.textAlign = "center";
    c.fillStyle = "#d8fcff";
    c.font = "bold 58px monospace";
    c.fillText(text, 384, 84, 700);
    for (const x of [8, 750]) {
      c.fillStyle = "#65f6ff";
      c.fillRect(x, 22, 10, 84);
    }
  });
}

function door(side: number, width: number) {
  const m = new Model();
  m.box(m.root, graphite, 0, 1.47, 0, width, 2.94, 0.13, 0.024);
  for (const s of [-1, 1]) {
    const panel = group(m.root, 0, 0, s * 0.068);
    panel.rotation.y = s > 0 ? 0 : Math.PI;
    const edge = side * s;
    m.box(panel, pearl, 0, 1.48, 0, width - 0.1, 2.8, 0.035, 0.017);
    m.box(panel, cream, edge * 0.05, 1.66, 0.02, width - 0.2, 2.41, 0.04, 0.02);
    m.strip(panel, cyan, -edge * (width / 2 - 0.115), 1.47, 0.023, 0.029, 2.76, 0.013);
    m.box(panel, teal, edge * 0.045, 1.43, 0.042, width - 0.19, 0.27, 0.014);
    for (let i = 0; i < 3; i++) {
      for (const axis of [-1, 1]) {
        m.strip(panel, light, edge * (i * 0.12 - 0.2), 1.43 + axis * 0.044, 0.055,
          0.028, 0.116, 0.012).rotation.z = axis * edge * 0.6;
      }
      m.box(panel, slate, edge * 0.26, 0.21 + i * 0.06, 0.032, 0.37, 0.018, 0.014);
    }
  }
  return m.bake();
}

// The same eased aperture drives the meshes and the walkable gap.
export function slidingDoors(parent: T.Group, width: number) {
  const leaves = [door(-1, width), door(1, width)];
  parent.add(...leaves);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let progress = 0;
  return {
    get open() { return progress * progress * (3 - 2 * progress); },
    step(opening: boolean, dt: number) {
      progress = T.MathUtils.clamp(progress + (opening ? 1 : -1) * (reduced.matches ? 1 : dt / 0.5), 0, 1);
      leaves.forEach((leaf, i) => {
        leaf.position.x = (2 * i - 1) * width * (0.5 + this.open);
      });
      return progress !== Number(opening);
    },
  };
}

export function officePassage(m: Model) {
  const portal = group(m.root, office.x, 0, office.z);
  portal.rotation.y = -Math.PI / 2;
  const doors = slidingDoors(portal, office.halfDoor);
  m.box(portal, cream, 0, 3.82, 0, 2 * office.halfDoor + 0.02, 1.82, 0.36);
  m.box(portal, slate, 0, 0.008, 0, 2 * office.halfDoor, 0.016, 0.62);
  for (const side of [-1, 1]) {
    const trim = group(portal, 0, 0, 0);
    trim.rotation.y = side === 1 ? 0 : Math.PI;
    m.box(trim, graphite, 0, 3.13, 0.205, 3.1, 0.52, 0.28, 0.07);
    decal(trim, sign(side > 0 ? "01A / CAPTAIN’S ROOM" : "01 / BRIDGE"), 0, 3.13, 0.35, 2.36, 0.39);
    for (const s of [-1, 1]) {
      const x = s * (office.halfDoor + 0.18);
      m.box(trim, slate, x, 1.49, 0.19, 0.39, 3, 0.25, 0.052);
      m.box(trim, ivory, x, 1.49, 0.29, 0.24, 2.95, 0.18, 0.035);
      m.strip(trim, light, x - s * 0.14, 1.5, 0.32, 0.035, 2.72, 0.03);
      m.strip(trim, amber, x, 1.48, 0.388, 0.086, 0.12, 0.025);
    }
  }
  return {
    get open() { return doors.open; },
    step(p: T.Vector3, dt: number) {
      return doors.step(Math.abs(p.x - office.x) < 2.7 && Math.abs(p.z - office.z) < 1.84, dt);
    },
  };
}
