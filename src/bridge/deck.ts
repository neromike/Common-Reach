import * as T from "three";
import { consoleDesk, instrument, type Readouts } from "./instruments";
import { decal, group, Model, texture } from "./model";

const trim = 0x0e1824, steel = 0x405366, porcelain = 0xb9c2c6;
const amber = 0xffbb78, pearl = 0xfef0ce;

function planter(m: Model, x: number) {
  const tray = group(m.root, x, 0.77, -3.96);
  m.box(tray, porcelain, 0, 0, 0, 1.32, 0.29, 0.39, 0.067);
  m.box(tray, trim, 0, 0.14, 0, 1.2, 0.027, 0.32, 0.012);
  for (let i = 0; i < 36; i++) {
    const leaf = group(tray, Math.sin(i * 3.96) * 0.48, 0.15, Math.cos(i * 0.74) * 0.084);
    leaf.rotation.set(Math.sin(i) * 0.57, i * 0.27, Math.cos(i * 2.61) * 1.13);
    const height = 0.28 + 0.25 * Math.sin(i * 1.56) ** 2;
    const blade = m.part(leaf, i % 3 ? 0x427e60 : 0x9cb96b, 0, height / 2, 0,
      new T.SphereGeometry(1, 6, 4));
    blade.scale.set(0.066, height / 2, 0.014);
  }
}

function canopy(m: Model) {
  const front = group(m.root, 0, 0, -4);
  m.box(front, trim, 0, 0.32, 0, 11, 0.66, 0.55);
  m.box(front, steel, 0, 0.62, 0.06, 11, 0.17, 0.61, 0.065);
  m.box(front, trim, 0, 0.727, -0.1, 11, 0.074, 0.34);
  m.box(front, trim, 0, 4.25, 0.29, 11, 0.89, 0.92, 0.11);
  m.box(front, steel, 0, 3.84, 0, 11, 0.19, 0.46, 0.04);
  m.box(front, trim, 0, 3.738, -0.12, 11, 0.09, 0.27);
  for (let i = -4; i <= 4; i++) {
    m.box(front, steel, i * 1.2, 0.29, 0.28, 1.17, 0.355, 0.038, 0.017);
    m.box(front, trim, i * 1.2, 0.291, 0.299, 0.96, 0.181, 0.017);
    for (let j = -1; j <= 1; j++) {
      m.box(front, steel, i * 1.2, 0.291 + j * 0.053, 0.311, 0.90, 0.024, 0.028);
    }
    m.box(front, steel, i * 1.2, 4.11, 0.74, 1.18, 0.54, 0.08, 0.035);
    m.strip(front, amber, i * 1.2, 0.519, 0.29, 1.13, 0.027, 0.015);
    m.pool(front, amber, 0.44, i * 1.2, 0.526, 0.37, 2.1, 0.45);
    m.pool(front, 0, 0.88, i * 1.2, 0.02, 0.31, 2.85, 1.09).rotation.x = -Math.PI / 2;
    m.pool(front, amber, 0.18, i * 1.2, 0.018, 0.87, 1.9, 1.37).rotation.x = -Math.PI / 2;
  }
  for (const s of [-1, 1]) {
    const rib = group(front, s * 3.57, 2.2, 0.024);
    rib.rotation.z = -s * 0.34;
    m.box(rib, trim, 0, 0, -0.074, 0.27, 3.27, 0.29, 0.039);
    m.box(rib, steel, 0, 0, 0.127, 0.19, 3.22, 0.21, 0.037);
    m.box(rib, porcelain, 0, 0, 0.239, 0.118, 2.89, 0.082, 0.035);
    m.strip(rib, amber, -s * 0.087, 0, 0.241, 0.014, 1.93, 0.011);
    for (const j of [-1, 1]) {
      m.box(rib, trim, 0, j * 1.28, 0.11, 0.245, 0.36, 0.43, 0.048);
      m.box(rib, steel, 0, j * 1.28, 0.321, 0.14, 0.22, 0.058, 0.028);
    }
    m.box(front, trim, s * 5.14, 2.05, 0.16, 0.81, 4.2, 0.73);
    m.box(front, steel, s * 4.81, 2.05, 0.18, 0.46, 4.1, 0.53);
    planter(m, s * 3.78);
  }
}

function cabin(m: Model) {
  m.box(m.root, trim, 0, -0.1, 0.8, 11, 0.14, 10.8);
  m.box(m.root, trim, 0, 4.19, 0.8, 11, 0.36, 10.8);
  for (let i = -4; i <= 4; i++) {
    for (let j = -3; j <= 4; j++) {
      m.box(m.root, i === 0 ? 0x364658 : 0x253548, i * 1.2, -0.021, j * 1.2 + 0.6, 1.187, 0.042, 1.19);
    }
    m.box(m.root, steel, i * 1.2, 4.02, 1, 1.13, 0.13, 9.48, 0.051);
  }
  for (const s of [-1, 1]) {
    const wall = group(m.root, s * 5, 0, 1);
    wall.rotation.y = -s * Math.PI / 2;
    m.box(wall, trim, 0, 2.03, -0.18, 10.1, 4.16, 0.37);
    m.box(wall, steel, 0, 0.39, 0.16, 9.68, 0.67, 0.29);
    m.strip(wall, amber, 0, 0.74, 0.245, 9.8, 0.025, 0.022);
    for (let i = -2; i < 3; i++) {
      const bay = group(wall, i * 1.93, 0, 0);
      m.box(bay, porcelain, 0, 2.07, 0.065, 1.84, 2.34, 0.091, 0.04);
      m.box(bay, steel, 0, 2.03, 0.109, 1.7, 1.75, 0.084, 0.039);
      m.box(bay, trim, 0, 2, 0.15, 1.58, 1.51, 0.056, 0.027);
      for (let j = -2; j <= 2; j++) {
        m.box(bay, steel, 0, 2 + j * 0.21, 0.18, 1.36, 0.025, 0.084);
      }
      m.box(bay, steel, 0, 3.55, 0.36, 1.86, 0.98, 0.46, 0.085).rotation.x = -0.75;
      if (i * s !== -2) m.strip(bay, pearl, 0, 3.55, 0.692, 1.55, 0.055, 0.055);
    }
    for (let j = -3; j <= 4; j++) {
      const z = j * 1.2 + 0.6;
      m.box(m.root, trim, s * 0.515, 0.002, z, 0.061, 0.005, 1.16);
      m.strip(m.root, amber, s * 0.515, 0.006, z, 0.013, 0.003, 0.99);
      m.pool(m.root, amber, 0.25, s * 0.515, 0.011, z, 0.39, 1.68).rotation.x = -Math.PI / 2;
      if (j !== -3) m.strip(m.root, pearl, s * 2.77, 3.944, z, 0.109, 0.032, 1.09);
      m.box(m.root, trim, s * 0.353, 0.001, z, 0.022, 0.004, 0.98);
      m.box(m.root, steel, s * 0.168, 0.001, z - 0.416, 0.346, 0.004, 0.023).rotation.y = -s * 0.27;
      for (let i = 0; i < 4; i++) {
        m.box(m.root, porcelain, s * 0.428, 0.003, z + 0.27 + i * 0.049, 0.064, 0.006, 0.016).rotation.y = -0.32 * s;
      }
    }
  }
  const aft = group(m.root, 0, 0, 5.7);
  aft.rotation.y = Math.PI;
  m.box(aft, steel, 0, 2, -0.17, 10.6, 4.3, 0.35);
  m.box(aft, porcelain, 0, 1.59, 0.18, 2.3, 3.54, 0.43, 0.19);
  m.box(aft, trim, 0, 1.34, 0.304, 1.75, 2.98, 0.27, 0.123);
  for (const s of [-1, 1]) {
    m.box(aft, steel, s * 0.391, 1.33, 0.44, 0.75, 2.77, 0.09, 0.041);
    m.strip(aft, amber, s * 0.914, 1.42, 0.401, 0.032, 2.43, 0.029);
    m.pool(aft, amber, 0.4, s * 0.914, 1.42, 0.453, 0.43, 3.61);
    m.pool(aft, amber, 0.23, s * 0.914, 0.011, 0.49, 0.8, 2.45).rotation.x = -Math.PI / 2;
    m.pool(aft, 0, 0.95, s * 0.52, 0.008, 0.376, 2.61, 1.48).rotation.x = -Math.PI / 2;
    for (let i = 0; i < 6; i++) {
      m.box(aft, trim, s * 0.393, 0.16 + 0.061 * i, 0.485, 0.52, 0.027, 0.01);
    }
    m.box(aft, trim, s * 3.1, 1.61, 0.019, 3.4, 2.24, 0.18, 0.08);
    for (let i = -1; i <= 1; i++) {
      m.box(aft, steel, s * 3.1, 1.61 + i * 0.68, 0.132, 3.16, 0.603, 0.12, 0.043);
    }
  }
  const ship = texture(768, 96, (c) => {
    c.fillStyle = "#172938";
    c.fillRect(0, 0, 768, 96);
    c.fillStyle = "#ffefdc";
    c.textAlign = "center";
    c.font = "bold 53px monospace";
    c.fillText("MERIDIAN   /   BRIDGE", 384, 66);
  });
  decal(aft, ship, 0, 3.057, 0.411, 1.7, 0.21);
  return aft;
}

function wallStation(m: Model, aft: T.Group, title: string, side: number) {
  const bay = group(aft, side * 3.1, 1.5, 0.26);
  m.box(bay, porcelain, 0, 0, 0, 2.39, 0.98, 0.29, 0.09);
  m.box(bay, trim, 0, 0, 0.15, 2.25, 0.84, 0.09, 0.038);
  decal(bay, instrument(title, side > 0, true).map, 0, 0, 0.2, 2.089, 0.677);
  m.box(bay, trim, 0, -0.59, 0, 2.28, 0.13, 0.69, 0.055);
  m.strip(bay, pearl, 0, -0.583, 0.348, 1.95, 0.022, 0.008);
  m.pool(bay, 0, 0.94, 0, -1.49, 0.28, 4.76, 1.91).rotation.x = -Math.PI / 2;
  m.pool(bay, side > 0 ? amber : 0x7ed7eb, 0.15, 0, -1.487, 0.67, 3.86, 1.66).rotation.x = -Math.PI / 2;
  if (side > 0) {
    const cup = group(bay, 0.94, -0.456, 0.26);
    m.part(cup, porcelain, 0, 0, 0, new T.CylinderGeometry(0.056, 0.046, 0.14, 22));
    m.part(cup, 0x4e2716, 0, 0.07, 0, new T.CylinderGeometry(0.048, 0.048, 0.002, 22));
    m.part(cup, porcelain, -0.059, 0.003, 0, new T.TorusGeometry(0.031, 0.009, 8, 18));
    m.pool(cup, 0, 1, 0, -0.067, 0, 0.2, 0.15).rotation.x = -Math.PI / 2;
  }
  return group(bay, 0, 0.51, 0.21);
}

export function buildDeck() {
  const m = new Model();
  canopy(m);
  const aft = cabin(m);
  const science = consoleDesk(m, -1), engineering = consoleDesk(m, 1);
  const stations = {
    science: science.anchor,
    engineering: engineering.anchor,
    terminal: wallStation(m, aft, "Personal terminal", 1),
    survey: wallStation(m, aft, "Orbital survey", -1),
  };
  return {
    deck: m.bake(), stations,
    update(data: Readouts) {
      science.update(data);
      engineering.update(data);
    },
  };
}
