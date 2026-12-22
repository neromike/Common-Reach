import * as T from "three";
import { decal, group, Model, texture } from "./model";
import { atDoor, inCabin, lift } from "./locations";
import { cocoa, cream, light, linen, oak, walnut } from "./interior";

function sign(text: string) {
  return texture(768, 128, c => {
    c.fillStyle = "#284243";
    c.fillRect(0, 0, 768, 128);
    c.textAlign = "center";
    c.fillStyle = "#ffdda6";
    c.font = "bold 58px monospace";
    c.fillText(text, 384, 84);
  });
}

function door(side: number) {
  const m = new Model();
  const width = lift.halfDoor;
  m.box(m.root, walnut, 0, 1.47, 0, width, 2.94, 0.13, 0.024);
  for (const s of [-1, 1]) {
    m.box(m.root, oak, 0, 1.48, s * 0.061, width - 0.12, 2.8, 0.038, 0.017);
    m.strip(m.root, light, -side * 0.489, 1.48, s * 0.083, 0.017, 2.68, 0.017);
    for (let i = 0; i < 3; i++) {
      m.box(m.root, linen, side * 0.31, 0.27 + i * 0.06, s * 0.082, 0.26, 0.012, 0.008);
    }
    // The split medallion meets when the doors close.
    const arc = m.part(m.root, cream, -side * width / 2, 1.53, s * 0.092,
      new T.TorusGeometry(0.29, 0.018, 8, 44, Math.PI));
    arc.rotation.z = -side * Math.PI / 2;
  }
  return m.bake();
}

export function buildLift(m: Model, aft: T.Group) {
  const w = lift.halfCabin, d = lift.depth;
  for (const s of [-1, 1]) {
    m.box(aft, cream, s * 4.61, 2.7, 0, 7, 5.44, 0.39);
    // Door pockets sit behind the two rounded jambs.
    m.box(aft, walnut, s * 1.25, 1.6, 0.16, 0.31, 3.28, 0.38, 0.089);
    m.box(aft, cream, s * 1.25, 1.59, 0.28, 0.265, 3.22, 0.29, 0.093);
    m.strip(aft, light, s * 1.114, 1.51, 0.335, 0.039, 2.97, 0.067);
    m.pool(aft, 0xffb75d, 0.43, s * 1.12, 1.51, 0.397, 0.48, 4.8);
    m.box(aft, oak, s * w, 1.55, -d / 2, 0.16, 3.2, d + 0.08);
    m.box(aft, linen, s * (w - 0.085), 1.89, -d / 2, 0.14, 1.59, d - 0.18, 0.06);
    m.box(aft, walnut, s * (w - 0.18), 0.99, -d / 2, 0.08, 0.086, d - 0.37, 0.032);
    m.strip(aft, light, s * (w - 0.165), 0.14, -d / 2, 0.02, 0.035, d - 0.15);
    m.pool(aft, 0, 0.55, s * 1.29, 0.022, 0.27, 1.2, 1.1).rotation.x = -Math.PI / 2;
    m.box(aft, cream, s * 1.42, 1.48, -0.24, 0.67, 3.1, 0.15);
  }
  m.box(aft, cream, 0, 4.19, 0, 2.26, 2.57, 0.45);
  m.box(aft, walnut, 0, 3.14, 0.13, 2.79, 0.53, 0.5, 0.12);
  decal(aft, sign("01   /   BRIDGE"), 0, 3.15, 0.385, 2.01, 0.335);
  m.box(aft, cocoa, 0, -0.064, -d / 2, 3.4, 0.12, d + 0.21);
  m.box(aft, 0x42645f, 0, -0.009, -d / 2, 2.85, 0.036, d - 0.26, 0.013);
  m.box(aft, oak, 0, 1.56, -d, 3.4, 3.2, 0.28);
  m.box(aft, cream, 0, 1.6, -d + 0.15, 2.22, 2.61, 0.14, 0.068);
  m.box(aft, walnut, 0, 1.58, -d + 0.23, 1.25, 0.43, 0.135, 0.06);
  const panel = decal(aft, sign("04 / LOUNGE"), 0, 1.58, -d + 0.301, 1.14, 0.19);
  m.box(aft, walnut, 0, 3.17, -d / 2, 3.4, 0.29, d);
  m.strip(aft, light, 0, 3.01, -d / 2, 2.6, 0.06, 2.39);

  // Dynamic doors are baked separately from the static cabin.
  const leaves = [door(-1), door(1)];
  aft.add(...leaves);
  let progress = 0, called = false, traveling = false;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  return {
    panel,
    call() { called = true; },
    ride(position: T.Vector3) {
      if (!inCabin(position)) return;
      traveling = true;
      position.set(0, 1.65, lift.z + 1.45);
    },
    get traveling() { return traveling; },
    get open() { return progress * progress * (3 - 2 * progress); },
    step(p: T.Vector3, dt: number) {
      if (atDoor(p)) called = false;
      const target = !traveling && (called || atDoor(p)) ? 1 : 0;
      progress = T.MathUtils.clamp(progress + (target ? 1 : -1) * (reduced.matches ? 1 : dt / 0.5), 0, 1);
      leaves.forEach((leaf, i) => {
        leaf.position.x = (2 * i - 1) * lift.halfDoor * (0.5 + this.open);
      });
      if (traveling && progress === 0) {
        traveling = false;
        return "arrived";
      }
      return progress !== target ? "moving" : "idle";
    },
  };
}
