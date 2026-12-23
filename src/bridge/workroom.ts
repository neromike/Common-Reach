import * as T from "three";
import { amber, ceiling, cream, cyan, graphite, ivory, light, pearl, silver, slate, teal } from "./finishes";
import type { Readouts } from "./instruments";
import { decal, group, type Model, texture } from "./model";
import type { RoomPlan } from "./room";

const ink = 0x071324, blue = 0x158efe;
const quarter = Math.PI / 2, tau = Math.PI * 2;
type Context = CanvasRenderingContext2D;
type Update = (data: Readouts) => void;

function pipe(m: Model, parent: T.Group, color: number, r: number, points: number[][], lit = false) {
  const path = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z)));
  m.part(parent, color, 0, 0, 0, new T.TubeGeometry(path, points.length * 3, r, 8), lit);
}

// Flush, glass-fronted modules. The contents are real equipment behind the
// glass, so the baffles, cables and status strips separate as you walk past.
function serviceWall(m: Model, side: number) {
  const wall = group(m.root, side * 6.4, 0, 3.5);
  wall.rotation.y = -side * quarter;
  m.box(wall, graphite, 0, 2.2, -0.05, 13.1, 4.4, 0.14);
  m.box(wall, silver, 0, 0.16, 0.1, 13, 0.32, 0.26);
  m.strip(wall, cyan, 0, 0.25, 0.24, 13, 0.026, 0.02);
  m.pool(wall, 0, 0.78, 0, 0.012, 0.13, 22, 1.9).rotation.x = -quarter;
  const glaze = new T.MeshBasicMaterial({ color: 0x568bbc, transparent: true, opacity: 0.15, depthWrite: false });
  for (const y of [3.47, 3.69]) {
    m.part(wall, y < 3.5 ? silver : slate, 0, y, 0.23, new T.CylinderGeometry(0.081, 0.081, 13, 12)).rotation.z = quarter;
  }
  for (let i = -2; i <= 2; i++) {
    const bay = group(wall, i * 2.54, 0, 0);
    m.box(bay, cream, 0, 3.06, 0.14, 2.48, 0.46, 0.35, 0.09);
    m.box(bay, pearl, 0, 0.57, 0.12, 2.48, 0.45, 0.37, 0.073);
    m.strip(bay, light, 0, 2.836, 0.27, 1.83, 0.036, 0.069);
    m.box(bay, ink, 0, 1.81, 0.036, 2.15, 2.06, 0.074);
    for (const s of [-1, 1]) {
      m.box(bay, ivory, s * 1.155, 2.06, 0.18, 0.17, 3.52, 0.33, 0.046);
      m.box(bay, silver, s * 1.155, 3.89, 0.48, 0.16, 0.83, 0.28).rotation.x = 0.84;
      m.box(bay, slate, s * 1.044, 1.81, 0.165, 0.086, 2.08, 0.29);
      m.strip(bay, cyan, s * 1.044, 2.49, 0.314, 0.021, 0.39, 0.012);
    }
    if (i % 2) {
      for (let j = -3; j <= 3; j++) {
        const cassette = group(bay, j * 0.272, 1.8, 0.15);
        m.part(cassette, silver, 0, 0, 0, new T.CylinderGeometry(0.092, 0.092, 1.94, 12));
        m.box(cassette, slate, 0, 0, 0.084, 0.135, 1.47, 0.068);
        m.strip(cassette, j % 2 ? cyan : blue, 0, 0, 0.123, 0.04, 1.36, 0.012);
        for (const y of [-0.69, -0.56, 0.56, 0.69]) m.box(cassette, graphite, 0, y, 0.039, 0.21, 0.061, 0.205);
      }
    } else {
      for (let row = 0; row < 8; row++) {
        const r = group(bay, 0, 0.99 + 0.23 * row, 0.131);
        m.box(r, row % 2 ? graphite : slate, 0, 0, 0, 1.75, 0.19, 0.107);
        for (let j = 0; j < 20; j++) {
          m.box(r, ink, -0.73 + j * 0.061, 0, 0.063, 0.034, 0.107, 0.021).rotation.z = -0.27;
        }
        for (let j = 0; j < 4; j++) {
          m.strip(r, j === (row + 1) % 4 ? cyan : teal, 0.52 + 0.076 * j, 0, 0.061, 0.04, 0.04, 0.024);
        }
      }
      for (const s of [-1, 1]) m.box(bay, silver, s * 0.937, 1.81, 0.14, 0.059, 1.95, 0.136);
    }
    const pane = new T.Mesh(new T.PlaneGeometry(2.05, 2.07), glaze);
    pane.position.set(0, 1.81, 0.294);
    bay.add(pane);
  }
}

function metalDeck(m: Model) {
  const plate = texture(512, 512, c => {
    c.fillStyle = "#080f17";
    c.fillRect(0, 0, 512, 512);
    c.beginPath();
    c.moveTo(24, 3);
    for (const [x, y] of [[488, 3], [509, 24], [509, 488], [488, 509], [24, 509], [3, 488], [3, 24]]) c.lineTo(x, y);
    c.closePath();
    c.lineWidth = 3;
    c.strokeStyle = "#637078";
    c.stroke();
    c.clip();
    const steel = c.createLinearGradient(0, 0, 140, 520);
    steel.addColorStop(0, "#34404a");
    steel.addColorStop(0.42, "#252e38");
    steel.addColorStop(1, "#1c242e");
    c.fillStyle = steel;
    c.fill();
    let seed = 31;
    const noise = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 13000; i++) {
      c.fillStyle = i % 2 ? "#cceeff0a" : "#05071019";
      c.fillRect(noise() * 560 - 48, noise() * 512, noise() * 72, 1);
    }
    for (const x of [28, 484]) for (const y of [28, 484]) {
      c.fillStyle = "#0c1119";
      c.beginPath(); c.arc(x, y, 8, 0, 2 * Math.PI); c.fill();
      c.fillStyle = "#798896";
      c.fillRect(x - 4, y - 1, 8, 2);
    }
    for (const x of [50, 430]) for (let j = 0; j < 8; j++) {
      c.fillStyle = "#101922";
      c.fillRect(x, 218 + j * 10, 32, 5);
      c.fillStyle = "#58616b";
      c.fillRect(x, 223 + j * 10, 32, 1);
    }
  });
  plate.wrapS = plate.wrapT = T.RepeatWrapping;
  plate.repeat.set(6, 6);
  const floor = new T.Mesh(new T.PlaneGeometry(12.88, 13.04), new T.MeshPhongMaterial({
    map: plate, specular: 0x45586a, shininess: 36,
  }));
  floor.rotation.x = -quarter;
  floor.position.z = 3.5;
  m.root.add(floor);
}

function shell(m: Model) {
  metalDeck(m);
  ceiling(m, 0, 3.5, 12.9, 13.1, 4.4);
  const front = group(m.root, 0, 0, -3);
  m.box(front, ink, 0, 2.2, 0, 6.78, 4.4, 0.26);
  m.box(front, graphite, 0, 3.96, 0, 12.9, 0.9, 0.26);
  m.box(front, graphite, 0, 0.49, 0, 12.9, 0.98, 0.26);
  for (const s of [-1, 1]) {
    serviceWall(m, s);
    m.box(front, cream, s * 4.86, 0.57, 0.16, 2.9, 0.88, 0.33, 0.1);
    m.box(front, pearl, s * 4.86, 3.79, 0.16, 2.9, 0.59, 0.51, 0.11);
    m.strip(front, light, s * 4.86, 3.504, 0.27, 2.8, 0.026, 0.13);
    for (const x of [3.41, 6.22]) {
      m.box(front, silver, s * x, 2.2, 0.11, 0.28, 4.4, 0.45, 0.113);
      m.strip(front, cyan, s * x, 2.23, 0.334, 0.031, 2.3, 0.013);
    }
    // Recessed guide lights run between the removable service plates.
    const lane = group(m.root, s * 1.05, 0.009, 5.43);
    m.box(lane, slate, 0, 0, 0, 0.073, 0.009, 8.64);
    for (let i = -3; i <= 3; i++) {
      m.strip(lane, cyan, 0, 0.005, i * 1.23, 0.021, 0.003, 0.39);
      for (let j = -1; j <= 1; j++) {
        m.box(lane, slate, -s * 0.1, 0, i * 1.23 + 0.087 * j, 0.079, 0.007, 0.035).rotation.y = -s * 0.36;
      }
    }
    m.pool(front, 0, 0.8, s * 2.16, 0.014, 1.43, 5.83, 3.1).rotation.x = -quarter;
    for (const [dx, color] of [[0, slate], [0.22, silver], [0.44, teal]]) {
      pipe(m, front, color, 0.091, [[s * (2.55 + dx), 0.4, 1], [s * (2.55 + dx), 2.9, 1],
        [s * (2.55 + dx), 3.52, 1.09], [s * (2.55 + dx), 3.79, 1.47],
        [s * (2.55 + dx), 3.79, 2.51], [s * (2.55 + dx), 3.79, 13]]);
    }
    for (let i = 0; i < 6; i++) {
      const z = 1.9 + i * 2.14;
      m.box(front, graphite, s * 2.77, 3.87, z, 0.78, 0.42, 0.16);
      m.box(front, pearl, s * 2.77, 3.67, z, 0.82, 0.105, 0.24, 0.04);
      m.strip(front, cyan, s * 2.77, 3.613, z, 0.4, 0.013, 0.041);
    }
  }
}

// One texture upload per instrument only when the simulation updates.
// HUD plates have a translucent blue backing and an illuminated cut edge.
function display(parent: T.Group, x: number, y: number, z: number, width: number, height: number,
  draw: (c: Context, data: Readouts) => void, tilt = 0) {
  const map = texture(768, 384, () => {});
  const plate = decal(parent, map, x, y, z, width, height);
  plate.rotation.x = tilt;
  Object.assign(plate.material, { transparent: true, depthWrite: false });
  const update: Update = data => {
    const c = map.image.getContext("2d")!;
    c.save();
    c.clearRect(0, 0, 768, 384);
    c.beginPath();
    c.moveTo(2, 31); c.lineTo(31, 2); c.lineTo(765, 2);
    c.lineTo(765, 353); c.lineTo(736, 382); c.lineTo(2, 382); c.closePath();
    const wash = c.createLinearGradient(90, 0, 580, 384);
    wash.addColorStop(0, "#0a2249ee");
    wash.addColorStop(0.4, "#0b4161eb");
    wash.addColorStop(0.8, "#071d38f7");
    c.fillStyle = wash; c.fill();
    c.lineWidth = 4; c.strokeStyle = "#62d6ff"; c.stroke();
    c.clip();
    for (let i = 0; i < 384; i += 7) {
      c.fillStyle = "#a3e9ff0b"; c.fillRect(0, i, 768, 2);
    }
    c.fillStyle = "#74dffc";
    c.fillRect(38, 70, 690, 2);
    c.fillRect(37, 3, 161, 5);
    c.font = "bold 32px monospace";
    draw(c, data);
    c.restore();
    map.needsUpdate = true;
  };
  return { surface: plate, update };
}

function thermal(c: Context, { heat }: Readouts) {
  c.fillText("THERMAL BUFFER", 37, 53);
  c.fillText("36 MJ", 620, 53);
  c.fillStyle = heat > 60 ? "#ffc570" : "#c3faff";
  c.font = "bold 132px monospace";
  c.textAlign = "right";
  c.fillText(heat + "%", 728, 205);
  c.textAlign = "left";
  c.font = "bold 36px monospace";
  c.fillText(heat > 60 ? "UNCERTAINTY ×2" : "RECEIVER HEAT", 37, 185);
  c.font = "29px monospace";
  c.fillText("0", 40, 350); c.fillText("60", 438, 350); c.fillText("100%", 660, 350);
  for (let j = 0; j < 50; j++) {
    const color = j * 2 >= 60 ? "#ffc570" : "#87f4ff";
    c.fillStyle = j * 2 < heat ? color : color + "33";
    c.fillRect(40 + 13.79 * j, 249, 10, 57);
  }
  c.fillStyle = "#ffbe62";
  c.fillRect(449, 234, 3, 77);
}

function power(c: Context, { isolated, time, activePower }: Readouts) {
  c.fillText("RANGING POWER", 37, 53); c.fillText(time, 620, 53);
  c.fillStyle = "#cffaff";
  c.font = "bold 126px monospace"; c.fillText(activePower + " kW", 36, 199);
  c.font = "bold 32px monospace"; c.fillText("ACTIVE TEST", 509, 185);
  for (const [i, label] of ["SHARED CLOCK", "INDEPENDENT"].entries()) {
    const selected = isolated === !!i;
    c.fillStyle = selected ? "#58e9ff" : "#5a7f98";
    c.fillRect(40, 234 + i * 66, 688, 5);
    c.fillText(label, 40, 281 + i * 66);
    c.fillText(selected ? "LINKED" : "UNLINKED", 575, 281 + i * 66);
  }
}

function tracePlot(c: Context, { trace, watch }: Readouts) {
  c.fillText("LATEST TRACE", 37, 53);
  c.fillText("WATCH " + watch, 538, 53);
  c.font = "bold 38px monospace";
  c.fillStyle = "#d0fbff"; c.fillText("PEAK  " + Math.max(...trace) + " m", 36, 121);
  c.lineWidth = 7; c.beginPath();
  trace.forEach((v, i) => c.lineTo(51 + i * 95, 292 - v * 12));
  c.stroke();
  trace.forEach((v, i) => {
    const x = 51 + i * 95;
    c.fillStyle = "#7cdafe"; c.fillText(String(i + 1), x - 12, 351);
    c.fillStyle = "#9af6ff3f"; c.fillRect(x - 1, 130, 2, 179);
    c.fillStyle = "#ccfbff"; c.fillRect(x - 7, 285 - v * 12, 14, 14);
  });
}

// Paired emitter heads, an exposed double winding and a transparent sleeve.
// The central column is visible end-to-end from either service aisle.
function receiver(m: Model): Update {
  const hub = group(m.root, 0, 2.03, -1.48);
  m.pool(hub, 0, 1, 0, -2.016, 0, 5, 4.36).rotation.x = -quarter;
  for (const s of [-1, 1]) {
    for (const [level, radius, depth, color] of [
      [1.951, 1.24, 0.18, graphite], [1.778, 1.18, 0.18, silver], [1.55, 0.94, 0.32, slate],
      [1.368, 0.97, 0.038, blue], [1.308, 0.94, 0.076, graphite], [1.205, 1, 0.13, cream],
      [1.1, 0.91, 0.079, graphite], [1.047, 0.83, 0.036, cyan], [0.979, 0.77, 0.102, slate],
      [0.899, 0.62, 0.054, silver], [0.837, 0.44, 0.074, graphite], [0.78, 0.36, 0.037, cyan],
    ]) {
      m.part(hub, color, 0, s * level, 0, new T.CylinderGeometry(radius, radius, depth, 48), color === cyan || color === blue);
    }
    for (let i = 0; i < 24; i++) {
      const rib = group(hub, 0, s * 1.545, 0);
      rib.rotation.y = Math.PI * i / 12;
      m.box(rib, graphite, 0, 0, 0.969, 0.168, 0.309, 0.12);
      m.strip(rib, i % 6 ? cyan : amber, 0, 0, 1.031, 0.04, 0.176, 0.01);
      if (i % 3) continue;
      m.box(rib, pearl, 0, -s * 0.13, 1.058, 0.228, 0.69, 0.134, 0.048).rotation.x = s * 0.231;
      m.box(rib, graphite, 0, -s * 0.07, 1.128, 0.127, 0.315, 0.05).rotation.x = s * 0.231;
      m.strip(rib, light, 0, -s * 0.066, 1.157, 0.046, 0.203, 0.011).rotation.x = s * 0.231;
    }
    for (const x of [-1, 1]) {
      const clamp = group(hub, x * 0.91, s * 1.01, 0.332);
      m.box(clamp, graphite, 0, 0, 0, 0.27, 0.88, 0.42, 0.067);
      m.box(clamp, ivory, 0, 0, 0.191, 0.268, 0.716, 0.163, 0.07);
      for (let j = 0; j < 3; j++) {
        m.box(clamp, slate, 0, (j - 1) * 0.067, 0.276, 0.133, 0.023, 0.013);
      }
    }
    const coil = Array.from({ length: 41 }, (_, i) => {
      const t = i / 40;
      return [s * 0.412 * Math.cos(t * 4 * Math.PI), (t - 0.5) * 1.86, s * 0.412 * Math.sin(t * 4 * Math.PI)];
    });
    pipe(m, hub, s < 0 ? cyan : blue, 0.027, coil, true);
    m.part(hub, silver, s * 0.908, 0, 0.334, new T.CylinderGeometry(0.084, 0.084, 1.2, 16));
    m.strip(hub, blue, s * 0.908, 0, 0.422, 0.039, 1.2, 0.016);
    m.part(hub, graphite, 0, s * 0.793, 0, new T.CylinderGeometry(0.708, 0.708, 0.047, 44, 1, true));
  }
  const sleeve = texture(1024, 512, c => {
    c.fillStyle = "#3da8ff32"; c.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 8; i++) {
      const shine = c.createLinearGradient(128 * i, 0, 128 * i + 116, 0);
      shine.addColorStop(0, "#d4ffff61"); shine.addColorStop(0.24, "#abf5ff20"); shine.addColorStop(1, "#7ff3ff00");
      c.fillStyle = shine; c.fillRect(128 * i, 0, 116, 512);
      c.fillStyle = "#d5fbffda";
      for (let k = 0; k < 64; k++) c.fillRect(128 * i, k * 8, k % 8 ? 5 : 13, 1.5);
    }
    for (const y of [37, 44, 463, 470]) c.fillRect(0, y, 1024, 2);
  });
  hub.add(new T.Mesh(new T.CylinderGeometry(0.692, 0.692, 1.912, 48, 1, true, Math.PI / 8),
    new T.MeshBasicMaterial({ map: sleeve, transparent: true, depthWrite: false })));
  const plasma = new T.Mesh(new T.CylinderGeometry(0.221, 0.221, 1.59, 24), new T.MeshBasicMaterial());
  const glow = m.pool(hub, cyan, 0.58, 0, 0, 0.387, 2.3, 3.16);
  const lamp = new T.PointLight(cyan, 3.3, 3.48);
  lamp.position.set(0, 0, 0.39);
  hub.add(plasma, lamp);
  for (let i = -5; i <= 5; i++) {
    m.part(hub, graphite, 0, i * 0.136, 0, new T.CylinderGeometry(0.235, 0.235, 0.034, 24, 1, true));
  }
  return ({ heat }) => {
    const hot = heat > 60;
    lamp.color.setHex(hot ? amber : cyan);
    glow.material.color.copy(lamp.color);
    plasma.material.color.setHex(hot ? 0xffbd69 : 0x9af5ff);
  };
}

function circuit(m: Model, s: number): Update {
  const rack = group(m.root, s * 2.04, 0, -1.92);
  m.box(rack, graphite, 0, 2.06, -0.431, 1.83, 4.09, 0.76, 0.071);
  m.box(rack, slate, 0, 2.1, -0.069, 1.34, 3.36, 0.24, 0.09);
  for (const edge of [-1, 1]) {
    m.box(rack, ivory, edge * 0.78, 2.14, 0.05, 0.172, 3.47, 0.294, 0.07);
    m.strip(rack, light, edge * 0.78, 2.576, 0.205, 0.034, 1.06, 0.016);
  }
  for (const y of [0.36, 3.55]) {
    m.box(rack, pearl, 0, y, 0, 1.59, 0.45, 0.56, 0.091);
    for (let j = -7; j <= 7; j++) {
      m.box(rack, graphite, 0.089 * j, y, 0.278, 0.039, 0.213, 0.024).rotation.z = -0.37;
    }
  }
  const rails = [-1, 1].map(edge => {
    const offset = edge * 0.33;
    for (const j of [-1, 1]) {
      const x = offset + j * 0.131;
      m.part(rack, silver, x, 1.93, 0.193, new T.CylinderGeometry(0.067, 0.067, 2.75, 12));
      for (const y of [0.667, 1.341, 1.43, 2.991, 3.085]) {
        m.part(rack, graphite, x, y, 0.193, new T.CylinderGeometry(0.089, 0.089, 0.064, 12));
      }
    }
    const conduit = new T.Mesh(new T.CylinderGeometry(0.049, 0.049, 2.791, 12), new T.MeshBasicMaterial());
    conduit.position.set(offset, 1.93, 0.253);
    rack.add(conduit);
    return conduit;
  });
  for (const y of [0.82, 1.02, 3.116, 3.268]) {
    pipe(m, rack, y < 1 ? teal : slate, 0.067, [[0, y, 0.11], [-s * 0.21, y, 0.39],
      [-s * 0.72, y, 0.449], [-s * 0.91, y, 0.36], [-s * 1.23, y, 0.34]]);
  }
  const face = group(rack, 0, 2.618, 0.597);
  face.rotation.y = -s * 0.163;
  m.box(face, graphite, 0, -0.072, -0.135, 1.433, 0.77, 0.106, 0.052);
  m.strip(face, cyan, 0, -0.469, -0.056, 1.291, 0.025, 0.175);
  const { update } = display(face, 0, 0, 0.063, 1.591, 0.857, s < 0 ? thermal : power);
  m.pool(face, cyan, 0.28, 0, -0.456, 0.063, 2, 0.42);
  return data => {
    rails.forEach((rail, i) => {
      const color = s < 0 ? data.heat > 60 ? amber : cyan : data.isolated === !!i ? cyan : graphite;
      rail.material.color.setHex(color);
    });
    update(data);
  };
}

function consoleBase(m: Model, x: number, z: number, angle: number) {
  const base = group(m.root, x, 0, z);
  base.rotation.y = angle;
  m.pool(base, 0, 1, 0, 0.017, 0, 3.95, 2.21).rotation.x = -quarter;
  m.box(base, graphite, 0, 0.085, 0, 1.51, 0.17, 0.785, 0.08);
  m.box(base, silver, 0, 0.172, 0, 1.38, 0.107, 0.692, 0.046);
  m.box(base, slate, 0, 0.484, -0.109, 0.658, 0.64, 0.362, 0.08);
  m.box(base, graphite, 0, 0.437, 0.075, 0.373, 0.35, 0.031);
  for (let j = -2; j <= 2; j++) {
    m.strip(base, j ? blue : cyan, j * 0.048, 0.433, 0.094, 0.021, 0.258, 0.01);
  }
  for (const s of [-1, 1]) {
    const brace = group(base, s * 0.547, 0.474, 0.093);
    brace.rotation.z = -s * 0.446;
    m.box(brace, ivory, 0, 0, 0, 0.217, 0.738, 0.436, 0.071);
    m.box(brace, graphite, 0, 0, 0.215, 0.091, 0.444, 0.031);
    m.strip(brace, light, 0, 0, 0.232, 0.033, 0.301, 0.008);
    m.strip(base, cyan, s * 0.51, 0.096, 0.397, 0.302, 0.016, 0.011);
  }
  m.box(base, graphite, 0, 0.784, 0, 1.756, 0.167, 0.808, 0.082);
  m.box(base, pearl, 0, 0.886, 0, 1.942, 0.161, 1.021, 0.08);
  m.box(base, ink, 0, 0.959, 0, 1.821, 0.053, 0.921, 0.024);
  m.strip(base, cyan, 0, 0.802, 0.427, 1.465, 0.02, 0.06);
  m.pool(base, cyan, 0.25, 0, 0.791, 0.491, 2.12, 0.271);
  return base;
}

function manual(m: Model, base: T.Group) {
  m.box(base, slate, 0, 1.021, -0.084, 1.594, 0.071, 0.197, 0.034);
  m.strip(base, cyan, 0, 1.057, -0.084, 1.41, 0.015, 0.047);
  m.pool(base, blue, 0.53, 0, 1.114, -0.084, 2.33, 0.513);
  for (let i = -7; i <= 7; i++) {
    m.strip(base, i % 4 ? teal : cyan, 0.091 * i, 0.99, 0.199, 0.066, 0.009, 0.112);
  }
  return display(base, 0, 1.404, -0.106, 1.422, 0.713, (c, data) => {
    c.fillText("FIELD MANUAL", 37, 53);
    c.fillText("RANGING", 560, 53);
    c.lineWidth = 3;
    c.strokeStyle = "#82eaff";
    for (let i = -4; i <= 4; i++) {
      const r = Math.abs(i) > 2 ? 110 : 67;
      c.beginPath(); c.ellipse(174, 219 + i * 24, r, 23, 0, 0, tau); c.stroke();
    }
    c.fillStyle = "#ddfaff";
    c.font = "bold 30px monospace";
    c.fillText("RECEIVER", 340, 133);
    c.font = "28px monospace";
    c.fillText("Clock", 340, 187); c.fillText(data.isolated ? "Independent" : "Shared", 530, 187);
    c.fillText("Active", 340, 235); c.fillText(data.activePower + " kW", 530, 235);
    c.fillStyle = "#ffc780";
    c.fillText("Above 60% heat", 340, 301);
    c.fillText("uncertainty doubles.", 340, 339);
  }, -0.13);
}

function scout(m: Model, base: T.Group): Update {
  const drone = group(base, 0, 1.367, -0.043);
  m.part(drone, slate, 0, -0.319, 0, new T.CylinderGeometry(0.298, 0.39, 0.127, 8));
  m.part(drone, graphite, 0, -0.247, 0, new T.CylinderGeometry(0.281, 0.278, 0.109, 12));
  const cradle = new T.Mesh(new T.CylinderGeometry(0.311, 0.315, 0.031, 28), new T.MeshBasicMaterial());
  cradle.position.y = -0.256;
  drone.add(cradle);
  m.box(drone, pearl, 0, 0, 0, 0.493, 0.444, 0.668, 0.163);
  m.box(drone, slate, 0, 0, -0.023, 0.526, 0.472, 0.114, 0.055);
  for (const [radius, z, color] of [[0.188, 0.338, graphite], [0.149, 0.37, silver],
    [0.131, 0.389, ink], [0.091, 0.414, cyan], [0.064, 0.43, 0x083366]]) {
    m.part(drone, color, 0, 0, z, new T.CylinderGeometry(radius, radius, 0.04, 24), color === cyan).rotation.x = quarter;
  }
  m.pool(drone, blue, 0.56, 0, 0, 0.46, 0.63, 0.63);
  for (const s of [-1, 1]) {
    const wing = group(drone, s * 0.418, 0.067, -0.06);
    wing.rotation.z = s * 0.368;
    m.box(wing, graphite, 0, 0, 0, 0.57, 0.132, 0.244, 0.045);
    m.box(wing, ivory, 0, 0.066, 0, 0.51, 0.109, 0.31, 0.039);
    for (const x of [-0.05, 0.05]) m.strip(wing, blue, x, 0, 0.13, 0.047, 0.036, 0.017);
    const pod = group(wing, s * 0.268, 0, 0);
    for (const [r, z, d, color] of [[0.171, -0.07, 0.452, slate], [0.173, 0.018, 0.196, pearl],
      [0.152, 0.171, 0.052, ink], [0.115, 0.206, 0.034, cyan], [0.093, 0.223, 0.027, graphite]]) {
      m.part(pod, color, 0, 0, z, new T.CylinderGeometry(r, r, d, 8), color === cyan).rotation.x = quarter;
    }
    m.box(pod, ivory, 0, 0.162, 0, 0.066, 0.036, 0.328);
    m.strip(pod, amber, 0, 0.181, 0.073, 0.041, 0.006, 0.1);
    m.box(base, silver, s * 0.636, 1.186, -0.067, 0.162, 0.409, 0.226, 0.053);
  }
  const status = display(base, 0, 1.072, 0.356, 0.701, 0.191, (c, data) => {
    c.fillText("SCOUT BAY", 38, 51);
    c.fillStyle = data.scoutRecovered ? "#ffc780" : "#baffff";
    c.font = "bold 96px monospace";
    c.fillText(data.scoutRecovered ? "RECHARGING" : "DOCKED", 42, 254);
  }, -0.549);
  return data => {
    cradle.material.color.setHex(data.scoutRecovered ? amber : cyan);
    status.update(data);
  };
}

export function workroom(m: Model): RoomPlan {
  shell(m);
  const updates = [receiver(m), circuit(m, -1), circuit(m, 1)];
  const spots: RoomPlan["spots"] = [];
  const solids: RoomPlan["solids"] = [
    { x: 0, z: -2.02, width: 6.7, depth: 1.96 },
    { x: 0, z: -1.48, width: 2.48, depth: 2.48 },
  ];
  for (const side of [-1, 0, 1]) {
    const x = side * 2.33, z = side ? 0.832 : 0.368, angle = -side * 0.35;
    const base = consoleBase(m, x, z, angle);
    const id = side === 0 ? "receiver" : side < 0 ? "manual" : "scout";
    let surface: T.Mesh | undefined;
    if (id === "receiver") {
      const tilt = -0.772;
      m.box(base, graphite, 0, 1.166, 0, 1.398, 0.665, 0.118, 0.047).rotation.x = tilt;
      const plate = display(base, 0, 1.213, 0.049, 1.322, 0.598, tracePlot, tilt);
      surface = plate.surface;
      updates.push(plate.update);
    } else {
      const unit = group(base, -side * 0.087, 0, 0);
      if (id === "manual") {
        const plate = manual(m, unit);
        surface = plate.surface;
        updates.push(plate.update);
      } else updates.push(scout(m, unit));
    }
    const center = base.localToWorld(new T.Vector3(-side * 0.256, side ? 1.611 : 1.423, 0.059));
    spots.push({ id, surface, x: center.x, y: center.y, z: center.z });
    solids.push({ x, z, width: 1.94, depth: 1.021, angle });
  }
  const objects: RoomPlan["objects"] = [
    { id: "engineering-scanner", name: "Field scanner", item: "tool",
      description: "A hand scanner with a folding antenna. Its short-range probes can sample the room around you.",
      x: 0.814, y: 1.027, z: 0.66, width: 0.18, height: 0.08, depth: 0.3 },
    { id: "engineering-coils", name: "Receiver coils",
      description: "A pair of helical windings surrounds the ranging column. The glass jacket insulates the coil from the service aisles.",
      x: 0, y: 2.03, z: -1.48, width: 1.62, height: 3.6, depth: 1.62 },
  ];
  for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) {
    objects.push({ id: "engineering-bank-" + s + "-" + i, name: i % 2 ? "Coolant bank" : "Service rack",
      description: i % 2 ? "Sealed cartridges draw heat from the ranging buffer. The upper pipes carry it to the radiators."
        : "A glass-fronted equipment rack. The blue lights mark the timing paths between the receiver and the ship’s clock.",
      x: s * 6.13, y: 1.81, z: 3.5 + s * i * 2.54, width: 0.32, height: 2.34, depth: 2.44 });
  }
  return { spots, solids, objects, update(data) { updates.forEach(update => update(data)); } };
}
