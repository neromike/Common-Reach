import * as T from "three";
import { cream, floorMap, light, oak, walnut } from "./interior";
import type { Readouts } from "./instruments";
import { decal, group, type Model, texture } from "./model";
import type { RoomPlan } from "./room";

const ink = 0x1d3038, enamel = 0x286266, orange = 0xe26534, copper = 0xbf6936;
const aqua = 0x69ffe2, gold = 0xffb757;
const quarterTurn = Math.PI / 2;

function pipe(m: Model, parent: T.Group, color: number, r: number, points: number[][]) {
  const path = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z)));
  m.part(parent, color, 0, 0, 0, new T.TubeGeometry(path, points.length * 3, r, 8));
}

function badge(parent: T.Group, label: string, x: number, y: number, z: number, width: number) {
  const map = texture(512, 96, c => {
    c.fillStyle = "#19343c";
    c.fillRect(0, 0, 512, 96);
    c.fillStyle = "#ffe3a8";
    c.textAlign = "center";
    c.font = "bold 52px monospace";
    c.fillText(label, 256, 66, 460);
  });
  return decal(parent, map, x, y, z, width, width * 96 / 512);
}

function shell(m: Model) {
  const floor = new T.Mesh(new T.PlaneGeometry(12.86, 13.04),
    new T.MeshLambertMaterial({ map: floorMap() }));
  floor.rotation.x = -quarterTurn;
  floor.position.z = 3.5;
  m.root.add(floor);
  m.box(m.root, cream, 0, 4.48, 3.5, 13, 0.16, 13.2);
  m.box(m.root, ink, 0, 0, 4.14, 2.38, 0.012, 11.34);
  m.box(m.root, 0x325356, 0, 0.006, 4.14, 2.22, 0.006, 11.34);
  for (let i = 0; i < 9; i++) {
    m.box(m.root, ink, 0, 0.01, -0.88 + i * 1.21, 2.2, 0.003, 0.018);
  }
  const front = group(m.root, 0, 0, -3);
  m.box(front, walnut, 0, 2.2, 0, 6.8, 4.4, 0.3);
  m.box(front, ink, 0, 2.2, 0.16, 6.38, 4.24, 0.14, 0.065);
  m.box(front, cream, 0, 3.99, -0.04, 12.9, 0.84, 0.22);
  m.box(front, enamel, 0, 0.43, -0.04, 12.9, 0.89, 0.22);
  for (const s of [-1, 1]) {
    m.box(front, oak, s * 4.82, 0.9, 0.08, 3.2, 0.12, 0.42, 0.045);
    m.box(front, oak, s * 4.82, 3.55, 0.06, 3.2, 0.15, 0.42, 0.045);
    m.strip(front, light, s * 4.82, 3.52, 0.27, 2.94, 0.03, 0.02);
    m.box(front, cream, s * 3.37, 2.2, 0.1, 0.21, 4.4, 0.49, 0.08);
    m.box(front, cream, s * 6.28, 2.2, 0.1, 0.24, 4.4, 0.49, 0.08);
    m.box(m.root, gold, s * 1.054, 0.01, 4.14, 0.044, 0.005, 11.31);
    for (const z of [3, 6, 9]) {
      for (let i = 0; i < 2; i++) {
        m.box(m.root, 0xd3b77d, s * 0.18, 0.011, z + i * 0.2, 0.4, 0.005, 0.04).rotation.y = -s * 0.45;
      }
    }
    // Overhead service trays run from the receiver to the aft bulkhead.
    m.box(m.root, enamel, s * 3.75, 4.33, 3.5, 1.28, 0.17, 13);
    for (const [dx, color] of [[-0.38, orange], [0, cream], [0.38, copper]]) {
      m.part(m.root, color, s * (3.75 + dx), 4.16, 3.5, new T.CylinderGeometry(0.13, 0.13, 13, 12)).rotation.x = quarterTurn;
    }
    for (let i = 0; i < 5; i++) {
      const z = -1.7 + i * 2.6;
      m.box(m.root, walnut, s * 1.46, 4.34, z, 0.63, 0.16, 2.38, 0.07);
      m.strip(m.root, 0xffecc1, s * 1.46, 4.25, z, 0.51, 0.026, 2.23);
      m.box(m.root, ink, s * 3.75, 4.17, z, 1.39, 0.42, 0.138);
      m.box(m.root, oak, s * 3.75, 3.96, z, 1.4, 0.063, 0.18);
    }
    // A shallow service wall keeps the entire perimeter walkable.
    const side = group(m.root, s * 6.4, 0, 3.5);
    side.rotation.y = -s * quarterTurn;
    m.box(side, enamel, 0, 2.2, 0, 13, 4.4, 0.18);
    m.box(side, ink, 0, 0.18, 0.11, 13, 0.36, 0.22);
    m.strip(side, gold, 0, 0.26, 0.23, 13, 0.028, 0.02);
    m.pool(side, 0, 0.7, 0, 0.012, 0.19, 21, 1.7).rotation.x = -quarterTurn;
    for (const [y, color] of [[3.12, cream], [3.39, orange], [3.66, copper]]) {
      m.part(side, color, 0, y, 0.24, new T.CylinderGeometry(0.098, 0.098, 13, 12)).rotation.z = quarterTurn;
    }
    for (let i = -2; i <= 2; i++) {
      const bay = group(side, i * 2.54, 0, 0.09);
      m.box(bay, oak, 1.24, 2.2, 0.096, 0.14, 4.4, 0.36, 0.04);
      m.box(bay, ink, 0, 1.58, 0.04, 2.22, 2.29, 0.09, 0.041);
      m.strip(bay, light, 0, 2.8, 0.11, 2.08, 0.045, 0.07);
      if (i % 2) {
        for (const x of [-0.54, 0.54]) {
          m.box(bay, cream, x, 1.58, 0.078, 1.056, 2.19, 0.15, 0.071);
          for (let row = 0; row < 5; row++) m.box(bay, ink, x, 2.18 + row * 0.055, 0.157, 0.64, 0.023, 0.012);
          m.box(bay, orange, x * 0.3, 1.44, 0.18, 0.068, 0.35, 0.08, 0.03);
          m.box(bay, copper, x, 0.72, 0.156, 1.03, 0.066, 0.016);
        }
      } else {
        // Removable equipment cases, each with a recessed carrying handle.
        for (let row = 0; row < 3; row++) {
          const y = 0.85 + 0.73 * row;
          m.box(bay, oak, 0, y - 0.34, 0.15, 2.18, 0.07, 0.29);
          for (let col = -1; col <= 1; col++) {
            const color = [0x3f8380, orange, 0xe0ad5a, 0x638293][(row * 2 + col + 3 + i) % 4];
            const x = col * 0.68;
            m.box(bay, color, x, y, 0.154, 0.62, 0.56, 0.2, 0.048);
            m.box(bay, ink, x, y + 0.067, 0.26, 0.29, 0.12, 0.02);
            m.box(bay, cream, x, y + 0.083, 0.28, 0.23, 0.046, 0.03);
            m.box(bay, cream, x - 0.134, y - 0.17, 0.257, 0.21, 0.053, 0.009);
          }
        }
      }
    }
  }
}

// A high-contrast physical dial remains readable from the entry. Its graduated
// arc marks the same 60% threshold that governs range uncertainty.
function heatDial(m: Model, hub: T.Group) {
  const map = texture(512, 512, () => {});
  const gauge = decal(hub, map, 0, 0, 0.563, 1.24, 1.24);
  gauge.material.alphaTest = 0.5;
  const lamp = new T.PointLight(aqua, 2.4, 2.9);
  lamp.position.set(0, 0, 1.1);
  hub.add(lamp);
  const halo = m.pool(hub, aqua, 0.23, 0, 0, 0.57, 3.6, 3.6);
  return ({ heat, isolated }: Readouts) => {
    const color = heat > 60 ? 0xff7048 : aqua;
    lamp.color.setHex(color);
    halo.material.color.setHex(color);
    const c = map.image.getContext("2d")!;
    c.save();
    c.translate(256, 256);
    c.fillStyle = "#0c232e";
    c.beginPath(); c.arc(0, 0, 256, 0, 2 * Math.PI); c.fill();
    const accent = heat > 60 ? "#ff9169" : "#83ffe5";
    c.save();
    c.rotate(-Math.PI * 0.75);
    for (let i = 0; i <= 100; i++) {
      c.fillStyle = i === 60 ? "#fff4d3" : i < heat ? accent : i > 60 ? "#854f3c" : "#345461";
      c.fillRect(-3, -232, 6, i % 10 ? 23 : 36);
      c.rotate(Math.PI * 1.5 / 100);
    }
    c.restore();
    c.textAlign = "center";
    c.fillStyle = "#ffedbf";
    c.font = "bold 35px monospace";
    c.fillText("HEAT", 0, -83);
    c.fillStyle = accent;
    c.font = "bold 108px monospace";
    c.fillText(heat + "%", 0, 33);
    c.font = "bold 32px monospace";
    c.fillText(isolated ? "INDEPENDENT" : "SHARED", 0, 110);
    c.restore();
    map.needsUpdate = true;
  };
}

function receiver(m: Model) {
  const hub = group(m.root, 0, 2.18, -2.6);
  const ring = (r: number, tube: number, z: number, color: number, lit = false) =>
    m.part(hub, color, 0, 0, z, new T.TorusGeometry(r, tube, 8, 64), lit);
  m.part(hub, enamel, 0, 0, 0.07, new T.CylinderGeometry(1.51, 1.57, 0.3, 64)).rotation.x = quarterTurn;
  ring(1.5, 0.05, 0.2, gold, true);
  ring(1.23, 0.15, 0.26, copper);
  ring(1.09, 0.042, 0.31, light, true);
  ring(0.8, 0.1, 0.37, copper);
  ring(0.645, 0.071, 0.49, cream);
  for (let i = 0; i < 24; i++) {
    const coil = group(hub, 0, 0, 0);
    coil.rotation.z = i * Math.PI / 12;
    m.box(coil, ink, 0, 1.23, 0.31, 0.195, 0.48, 0.28, 0.043);
    for (let j = -1; j <= 1; j++) m.box(coil, copper, j * 0.069, 1.23, 0.44, 0.05, 0.45, 0.062);
    m.box(coil, i % 3 ? enamel : orange, 0, 0.9, 0.35, 0.14, 0.39, 0.24).rotation.z = -0.24;
    m.strip(coil, aqua, 0, 0.941, 0.48, 0.061, 0.104, 0.015);
  }
  const updateHeat = heatDial(m, hub);
  const clocks = [-1, 1].map(s => {
    const ref = group(hub, s * 2.29, 0, 0);
    m.box(ref, enamel, 0, 0, 0, 1.3, 2.73, 0.24, 0.1);
    badge(ref, s < 0 ? "SHARED" : "INDEPENDENT", 0, 0.87, 0.125, 1.21);
    m.part(ref, copper, 0, 0, 0.16, new T.CylinderGeometry(0.5, 0.55, 0.24, 32)).rotation.x = quarterTurn;
    m.part(ref, cream, 0, 0, 0.29, new T.CylinderGeometry(0.46, 0.46, 0.025, 40)).rotation.x = quarterTurn;
    for (let i = 0; i < 12; i++) {
      const mark = group(ref, 0, 0, 0.304);
      mark.rotation.z = i * Math.PI / 6;
      m.box(mark, ink, 0, 0.38, 0, 0.031, i % 3 ? 0.05 : 0.098, 0.011);
    }
    // Moving clock hands and path indicators stay separate from the baked mesh.
    const hands = [0.21, 0.31].map((length, i) => {
      const hand = new T.Mesh(new T.BoxGeometry(i ? 0.023 : 0.043, length, 0.017).translate(0, length / 2, 0),
        new T.MeshBasicMaterial({ color: i ? orange : ink }));
      hand.position.z = 0.33 + 0.02 * i;
      ref.add(hand);
      return hand;
    });
    const route = new T.Mesh(new T.TorusGeometry(0.511, 0.025, 6, 32), new T.MeshBasicMaterial());
    route.position.z = 0.24;
    ref.add(route);
    for (const dy of [-0.12, 0.12]) {
      m.box(ref, copper, -s * 0.64, dy, 0.167, 0.38, 0.107, 0.11);
    }
    for (let i = 0; i < 3; i++) {
      const x = s * (2.03 + i * 0.26);
      pipe(m, hub, i === 1 ? orange : copper, 0.072, [[x, -0.61, 0.05], [x, -0.72, 0.32],
        [x, -1, 0.36], [x, -1.67, 0.36], [x, -1.92, 0.03], [x, -1.92, -0.22]]);
      m.box(hub, ink, x, -1.104, 0.421, 0.09, 0.592, 0.104);
      m.strip(hub, aqua, x, -1.104, 0.476, 0.034, 0.494, 0.012);
    }
    m.box(ref, ink, 0, -0.75, 0.24, 0.89, 0.13, 0.47, 0.04);
    m.box(ref, ink, 0, -1.53, 0.38, 1.04, 0.226, 0.29, 0.065);
    badge(ref, "COOLANT", 0, -1.53, 0.527, 0.97);
    return ({ time, isolated }: Readouts) => {
      const [hour, minute] = time.split(":").map(Number);
      hands[0].rotation.z = -(hour + minute / 60) * Math.PI / 6;
      hands[1].rotation.z = -minute * Math.PI / 30;
      route.material.color.setHex(isolated === (s > 0) ? aqua : ink);
    };
  });
  const panel = group(m.root, 0, 0, -1.57);
  m.pool(panel, 0, 0.96, 0, 0.015, 0, 5.5, 2.5).rotation.x = -quarterTurn;
  m.box(panel, ink, 0, 0.47, -0.1, 2.35, 0.94, 0.85, 0.11);
  m.box(panel, orange, 0, 0.95, 0, 2.6, 0.21, 0.85, 0.085);
  m.strip(panel, gold, 0, 0.165, 0.328, 2.1, 0.018, 0.019);
  m.pool(panel, gold, 0.32, 0, 0.016, 0.43, 3.1, 0.92).rotation.x = -quarterTurn;
  m.box(panel, enamel, 0, 1.05, -0.04, 2.44, 0.061, 0.65, 0.028);
  badge(panel, "RANGE RECEIVER", 0, 1.087, -0.01, 1.29).rotation.x = -quarterTurn;
  for (const s of [-1, 1]) {
    m.box(panel, enamel, s * 0.54, 0.54, 0.326, 1.05, 0.54, 0.069, 0.034);
    for (let i = 0; i < 5; i++) {
      m.box(panel, ink, s * 0.59, 0.404 + 0.067 * i, 0.362, 0.64, 0.028, 0.014);
    }
    m.box(panel, cream, s * 0.132, 0.54, 0.374, 0.042, 0.197, 0.047);
    for (let i = 0; i < 3; i++) {
      m.part(panel, cream, s * (0.76 + 0.158 * i), 1.125, -0.11, new T.CylinderGeometry(0.055, 0.066, 0.089, 16));
      m.strip(panel, i ? aqua : gold, s * (0.76 + 0.158 * i), 1.084, 0.111, 0.12, 0.01, 0.069);
    }
  }
  return (data: Readouts) => {
    updateHeat(data);
    clocks.forEach(update => update(data));
  };
}

function scout(m: Model, bench: T.Group) {
  // Recovered scouts sit on their charging cradle between flights.
  const craft = group(bench, -0.26, 1.35, 0);
  m.part(craft, ink, 0, -0.29, 0, new T.CylinderGeometry(0.36, 0.42, 0.18, 24));
  m.part(craft, aqua, 0, -0.21, 0, new T.CylinderGeometry(0.37, 0.37, 0.033, 24), true);
  m.box(craft, orange, 0, 0, 0, 0.64, 0.45, 0.82, 0.19);
  m.box(craft, cream, 0, 0, -0.087, 0.68, 0.49, 0.39, 0.143);
  m.box(craft, ink, 0, 0.251, -0.08, 0.17, 0.076, 0.15, 0.024);
  m.strip(craft, gold, 0, 0.3, -0.08, 0.074, 0.029, 0.069);
  for (const [radius, z, color] of [[0.175, 0.41, ink], [0.139, 0.44, aqua], [0.093, 0.454, 0x113361]]) {
    m.part(craft, color, 0, 0, z, new T.CylinderGeometry(radius, radius, 0.056, 24), color === aqua).rotation.x = quarterTurn;
  }
  m.pool(craft, aqua, 0.38, 0, 0, 0.491, 0.8, 0.8);
  for (const s of [-1, 1]) {
    m.box(craft, ink, s * 0.57, 0, -0.085, 0.58, 0.066, 0.49);
    for (let i = 0; i < 4; i++) {
      m.box(craft, 0x4870a5, s * (0.387 + i * 0.087), 0.034, -0.085, 0.073, 0.008, 0.421);
    }
    m.part(craft, cream, s * 0.82, 0, 0, new T.CylinderGeometry(0.117, 0.118, 0.54, 12)).rotation.x = quarterTurn;
    m.part(craft, orange, s * 0.82, 0, 0.178, new T.CylinderGeometry(0.12, 0.12, 0.09, 12)).rotation.x = quarterTurn;
    m.part(craft, ink, s * 0.82, 0, 0.25, new T.CylinderGeometry(0.078, 0.106, 0.128, 12)).rotation.x = quarterTurn;
    m.strip(craft, aqua, s * 0.82, 0, 0.318, 0.085, 0.018, 0.009);
  }
  badge(bench, "SCOUT BAY", 0.884, 0.977, 0.181, 0.63).rotation.x = -quarterTurn;
}

function manual(m: Model, bench: T.Group) {
  const book = group(bench, 0.29, 1.225, -0.02);
  book.rotation.x = -0.69;
  m.box(bench, walnut, 0.29, 1.117, -0.243, 0.47, 0.296, 0.105, 0.035);
  m.box(book, orange, 0, 0, 0, 1.037, 0.73, 0.062, 0.023);
  for (const s of [-1, 1]) {
    const page = group(book, s * 0.244, 0, 0.061);
    page.rotation.y = -s * 0.077;
    m.box(page, cream, 0, 0, 0, 0.48, 0.678, 0.074, 0.022);
    const map = texture(336, 480, c => {
      c.fillStyle = "#ffedc6";
      c.fillRect(0, 0, 336, 480);
      c.fillStyle = "#993e24";
      c.font = "bold 31px monospace";
      c.fillText(s < 0 ? "FIELD MANUAL" : "ACTIVE RANGE", 24, 56);
      c.fillRect(24, 72, 288, 4);
      c.strokeStyle = c.fillStyle = "#214547";
      c.font = "bold 20px monospace";
      c.fillText(s < 0 ? "01   RECEIVER" : "02   CLOCK PATHS", 26, 112);
      c.lineWidth = 4;
      for (const r of [36, 71, 89]) {
        c.beginPath();
        if (s < 0) c.arc(166, 249, r, 0, 2 * Math.PI);
        else c.ellipse(166, 249, r + 21, 43, r / 17, 0, 2 * Math.PI);
        c.stroke();
      }
      c.fillText(s < 0 ? "Above 60% heat" : "Shared bus", 26, 396);
      c.fillText(s < 0 ? "uncertainty doubles." : "Independent supply", 26, 431);
      if (s > 0) {
        c.fillText("84 kW", 251, 396);
        c.fillText("96 kW", 251, 431);
      }
    });
    decal(page, map, 0, 0, 0.039, 0.459, 0.65);
  }
  // A pool of light over the reading stand, spare wire and a tea mug.
  pipe(m, bench, copper, 0.024, [[-0.54, 0.96, -0.33], [-0.54, 1.62, -0.33],
    [-0.48, 1.79, -0.29], [-0.21, 1.79, -0.19], [-0.15, 1.7, -0.19]]);
  m.part(bench, orange, -0.15, 1.68, -0.19, new T.CylinderGeometry(0.076, 0.156, 0.135, 20));
  m.part(bench, light, -0.15, 1.61, -0.19, new T.CylinderGeometry(0.144, 0.144, 0.012, 20), true);
  const reading = new T.PointLight(0xffcd81, 0.52, 1.35);
  reading.position.set(-0.15, 1.56, -0.187);
  bench.add(reading);
  for (const y of [0.979, 1.153]) {
    m.part(bench, ink, -0.911, y, -0.11, new T.CylinderGeometry(0.142, 0.142, 0.021, 20));
  }
  m.part(bench, copper, -0.911, 1.064, -0.11, new T.CylinderGeometry(0.112, 0.112, 0.159, 20));
  m.part(bench, cream, -0.494, 1.04, 0.208, new T.CylinderGeometry(0.063, 0.055, 0.14, 16));
  m.part(bench, walnut, -0.494, 1.111, 0.208, new T.CylinderGeometry(0.057, 0.057, 0.003, 16));
  m.part(bench, cream, -0.562, 1.04, 0.208, new T.TorusGeometry(0.036, 0.009, 6, 16));
}

export function workroom(m: Model): RoomPlan {
  shell(m);
  const update = receiver(m);
  const spots: RoomPlan["spots"] = [{ id: "receiver", x: 0, y: 1.24, z: -1.45 }];
  const solids: RoomPlan["solids"] = [
    { x: 0, z: -2.47, width: 6.5, depth: 1.07 },
    { x: 0, z: -1.57, width: 2.6, depth: 0.85 },
  ];
  for (const s of [-1, 1]) {
    const x = s * 2.71, z = 1.21, angle = -s * 0.39;
    const bench = group(m.root, x, 0, z);
    bench.rotation.y = angle;
    m.pool(bench, 0, 1, 0, 0.014, 0, 5.1, 2.58).rotation.x = -quarterTurn;
    m.box(bench, ink, 0, 0.105, 0, 2.22, 0.21, 0.86, 0.045);
    m.box(bench, enamel, 0, 0.523, 0, 2.32, 0.666, 0.91, 0.062);
    m.box(bench, oak, 0, 0.891, 0, 2.48, 0.14, 1.09, 0.062);
    m.box(bench, ink, 0, 0.961, 0, 2.31, 0.017, 0.95);
    m.strip(bench, light, 0, 0.177, 0.435, 2.08, 0.018, 0.021);
    for (const col of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const y = 0.302 + i * 0.199;
        m.box(bench, i === 2 ? orange : 0x347678, col * 0.553, y, 0.459, 1.063, 0.18, 0.038);
        m.box(bench, ink, col * 0.553, y, 0.503, 0.35, 0.039, 0.057);
      }
    }
    if (s < 0) manual(m, bench);
    else scout(m, bench);
    solids.push({ x, z, width: 2.48, depth: 1.09, angle });
    const center = bench.localToWorld(new T.Vector3(-s * 0.285, 1.6, 0.09));
    spots.push({ id: s < 0 ? "manual" : "scout", x: center.x, y: center.y, z: center.z });
  }
  return { spots, solids, update };
}
