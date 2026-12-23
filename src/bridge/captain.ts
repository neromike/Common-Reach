import * as T from "three";
import { decal, group, type Model, texture } from "./model";
import { amber, carpet, ceiling, cream, cyan, graphite, ivory, light, pearl, silver, slate, teal } from "./finishes";
import { commandSeat } from "./locations";
import { teaTable, windowSeat } from "./garden";
import type { Readouts } from "./instruments";
import type { Prop, RoomPlan } from "./room";

const ink = 0x142742, blue = 0x284868, gold = 0xeab56d;
const halfPi = Math.PI / 2;

// A stepped, chamfered surround keeps the actual sky visible from either seat.
function windowBay(m: Model, bay: T.Group, width: number) {
  function frame(inset: number) {
    const x = width / 2 - inset, y = 2.025 - inset;
    const d = inset ? 0.61 - inset * 0.39 : 0;
    return new T.Shape([
      [-x + d, -y], [x - d, -y], [x, -y + d], [x, y - d],
      [x - d, y], [-x + d, y], [-x, y - d], [-x, -y + d],
    ].map(([a, b]) => new T.Vector2(a, b)));
  }
  for (const [outer, inner, depth, color] of [
    [0, 0.51, 0.12, pearl], [0.27, 0.565, 0.205, cream],
    [0.565, 0.638, 0.17, silver], [0.638, 0.73, 0.139, graphite],
  ]) {
    const shape = frame(outer);
    shape.holes.push(frame(inner));
    const shell = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    m.part(bay, color, 0, 2.025, 0, shell);
  }
  m.box(bay, slate, 0, 0.28, 0.125, width, 0.56, 0.17);
  m.box(bay, ivory, 0, 0.617, 0.166, width, 0.155, 0.32, 0.053);
  m.strip(bay, light, 0, 0.526, 0.216, width - 0.41, 0.023, 0.02);
  m.strip(bay, light, 0, 3.559, 0.209, width - 1.34, 0.036, 0.015);
  for (const s of [-1, 1]) {
    m.box(bay, silver, s * (width / 2 - 0.107), 2.02, 0.141, 0.199, 4.04, 0.262, 0.087);
    for (let j = 0; j < 4; j++) {
      m.box(bay, slate, s * (width / 2 - 0.412), 0.98 + j * 0.071, 0.209, 0.131, 0.021, 0.009);
    }
  }
}

// An embroidered compass rose under the command desk.
function medallion(m: Model, desk: T.Group) {
  const cloth = texture(768, 768, c => {
    c.translate(384, 384);
    c.fillStyle = "#233955";
    c.beginPath(); c.arc(0, 0, 382, 0, Math.PI * 2); c.fill();
    for (const [r, w, color] of [[364, 25, "#182942"], [371, 3, "#ecbd73"],
      [347, 2, "#f6d395"], [306, 2, "#8395a5"], [272, 1, "#b1cdd2"]] as const) {
      c.lineWidth = w;
      c.strokeStyle = color;
      c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke();
    }
    for (let i = 0; i < 96; i++) {
      c.fillStyle = i % 4 ? "#7397ac" : "#f6c67a";
      c.fillRect(-1.55, 317, 3.1, i % 4 ? 7 : 18);
      if (i % 12 === 0) {
        c.fillStyle = "#4a647e";
        c.beginPath();
        c.moveTo(-43, 55); c.lineTo(0, i % 24 ? 192 : 287);
        c.lineTo(43, 55); c.fill();
      }
      c.rotate(Math.PI / 48);
    }
  });
  const mat = decal(desk, cloth, 0, 0.007, 0, 4.13, 4.13);
  mat.material.alphaTest = 0.5;
  mat.rotation.x = -halfPi;
}

function chair(m: Model, seat: T.Group, executive: boolean) {
  const fabric = executive ? ink : blue;
  m.pool(seat, 0, 0.94, 0, 0.014, 0, 1.85, 1.82).rotation.x = -halfPi;
  m.part(seat, graphite, 0, 0.062, 0, new T.CylinderGeometry(0.29, 0.37, 0.107, 32));
  m.part(seat, silver, 0, 0.243, 0, new T.CylinderGeometry(0.092, 0.138, 0.27, 18));
  m.box(seat, pearl, 0, 0.422, 0, 0.871, 0.156, 0.783, 0.077);
  m.box(seat, fabric, 0, 0.51, 0.038, 0.747, 0.147, 0.725, 0.073);
  const back = group(seat, 0, 0.479, -0.31);
  back.rotation.x = -0.153;
  const h = executive ? 1.112 : 0.745;
  m.box(back, pearl, 0, h / 2, -0.046, 0.831, h, 0.194, 0.094);
  m.box(back, fabric, 0, h * 0.49, 0.046, 0.79, h * 0.954, 0.169, 0.084);
  if (executive) {
    m.box(back, blue, 0, h - 0.143, 0.13, 0.65, 0.211, 0.14, 0.068);
    m.box(back, gold, 0, h - 0.284, 0.13, 0.369, 0.016, 0.014);
  }
  for (const s of [-1, 1]) {
    m.box(seat, pearl, s * 0.393, 0.596, -0.083, 0.13, 0.438, 0.654, 0.064);
    m.box(seat, fabric, s * 0.393, 0.788, -0.061, 0.141, 0.085, 0.598, 0.041);
  }
}

// The bridge uses the same upholstered seat as the study, on a wider
// command pedestal with twin control pads and a rank insignia on the back.
export function commandChair(m: Model): Prop {
  const seat = group(m.root, commandSeat.x, 0, commandSeat.z);
  const yaw = 0;
  seat.rotation.y = yaw + Math.PI;
  chair(m, seat, true);
  m.part(seat, graphite, 0, 0.042, 0, new T.CylinderGeometry(0.478, 0.541, 0.084, 48));
  m.part(seat, gold, 0, 0.086, 0, new T.CylinderGeometry(0.448, 0.472, 0.022, 48));
  m.part(seat, slate, 0, 0.194, 0, new T.CylinderGeometry(0.197, 0.412, 0.204, 40));
  m.part(seat, cyan, 0, 0.297, 0, new T.CylinderGeometry(0.193, 0.195, 0.009, 40), true);
  const back = group(seat, 0, 0.479, -0.31);
  back.rotation.x = -0.153;
  m.box(back, ink, 0, 0.596, -0.143, 0.708, 0.882, 0.123, 0.06);
  m.box(back, gold, 0, 0.129, -0.147, 0.477, 0.021, 0.03);
  m.part(back, gold, 0, 0.727, -0.209, new T.TorusGeometry(0.102, 0.011, 8, 32));
  m.strip(back, cyan, 0, 0.727, -0.219, 0.323, 0.013, 0.014).rotation.z = -0.44;
  for (const s of [-1, 1]) {
    m.box(back, blue, s * 0.296, 0.49, 0.124, 0.148, 0.642, 0.156, 0.071);
    m.box(seat, ivory, s * 0.467, 0.633, 0.054, 0.193, 0.418, 0.746, 0.075);
    m.box(seat, ink, s * 0.442, 0.81, -0.074, 0.239, 0.086, 0.535, 0.042);
    m.box(seat, gold, s * 0.57, 0.674, 0.076, 0.012, 0.022, 0.541);
    const pad = group(seat, s * 0.465, 0.861, 0.332);
    pad.rotation.x = -0.187;
    m.box(pad, graphite, 0, 0, 0, 0.237, 0.089, 0.366, 0.042);
    m.box(pad, teal, 0, 0.045, 0.021, 0.188, 0.008, 0.177);
    for (let j = -2; j <= 2; j++) {
      m.strip(pad, j === 1 ? amber : cyan, 0, 0.05, 0.019 + j * 0.03, 0.082 + 0.03 * Math.cos(j * s + 1), 0.004, 0.011);
    }
    for (let j = -1; j <= 1; j++) {
      m.part(pad, j ? silver : amber, 0.059 * j, 0.052, -0.113, new T.CylinderGeometry(0.019, 0.022, 0.015, 16), !j);
    }
  }
  return { id: "bridge-chair", name: "Captain’s chair", seat: yaw, angle: yaw,
    description: "A high-backed command seat with a clear view of the forward consoles. The two armrests carry matching control pads.",
    x: seat.position.x, y: 0.812, z: seat.position.z, width: 1.18, height: 1.624, depth: 1.196 };
}

function briefingDesk(m: Model, desk: T.Group) {
  medallion(m, desk);
  m.pool(desk, 0, 1, 0, 0.014, 0, 4.35, 2.73).rotation.x = -halfPi;
  m.box(desk, ink, 0, 0.525, 0.278, 2.358, 0.658, 0.158, 0.075);
  for (const s of [-1, 1]) {
    const leg = group(desk, s * 1.11, 0.392, 0);
    leg.rotation.z = -s * 0.21;
    m.box(leg, pearl, 0, 0, 0, 0.265, 0.823, 0.871, 0.125);
    m.box(leg, silver, 0, 0, 0.432, 0.091, 0.583, 0.02);
    m.strip(leg, light, 0, 0.075, 0.444, 0.033, 0.365, 0.01);
    for (let i = 0; i < 3; i++) {
      m.box(desk, blue, s * (0.859 - i * 0.081), 0.473, 0.355, 0.032, 0.396, 0.022)
        .rotation.z = s * 0.216;
    }
  }
  m.box(desk, silver, 0, 0.772, 0, 2.697, 0.148, 1.006, 0.073);
  m.box(desk, ivory, 0, 0.855, 0, 2.771, 0.148, 1.087, 0.073);
  m.box(desk, graphite, 0, 0.93, 0, 2.578, 0.02, 0.949, 0.009);
  m.strip(desk, cyan, 0, 0.781, 0.505, 2.393, 0.012, 0.009);
  m.part(desk, gold, 0, 0.461, 0.365, new T.TorusGeometry(0.174, 0.009, 6, 42));
  for (const s of [-1, 1]) {
    m.box(desk, gold, 0, 0.461, 0.366, 0.028, 0.251, 0.012).rotation.z = s * 0.785;
  }
  m.box(desk, gold, 0, 0.461, 0.366, 0.026, 0.431, 0.012);
  m.box(desk, gold, 0, 0.461, 0.366, 0.453, 0.019, 0.012);

  // Only the face above the captain’s keyboard carries the live briefing.
  const map = texture(1024, 384, () => {});
  m.box(desk, silver, 0, 1.01, 0.115, 0.536, 0.166, 0.132, 0.038);
  m.box(desk, ink, 0, 1.333, 0.115, 1.538, 0.638, 0.088, 0.043);
  decal(desk, map, 0, 1.333, 0.07, 1.458, 0.547).rotation.y = Math.PI;
  m.box(desk, slate, 0, 1.333, 0.16, 1.448, 0.554, 0.023, 0.011);
  for (let i = -7; i <= 7; i++) m.box(desk, ink, i * 0.052, 1.133, 0.172, 0.029, 0.022, 0.004);
  m.pool(desk, cyan, 0.26, 0, 0.943, 0.087, 2.22, 0.784).rotation.x = -halfPi;
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 12; j++) {
      m.box(desk, i === 0 ? silver : slate, j * 0.069 - 0.38, 0.949, -0.092 - i * 0.069, 0.059, 0.017, 0.059);
    }
    m.strip(desk, i ? teal : amber, -0.538, 0.95, -0.092 - i * 0.069, 0.136, 0.012, 0.037);
  }
  const notes = group(desk, 0.977, 0.94, -0.094);
  notes.rotation.y = -0.239;
  m.box(notes, blue, 0, 0.025, 0, 0.338, 0.05, 0.452, 0.024);
  m.box(notes, cream, 0, 0.054, 0, 0.32, 0.011, 0.44);
  m.box(notes, gold, 0.092, 0.069, -0.019, 0.015, 0.013, 0.265).rotation.y = 0.227;
  return (data: Readouts) => {
    const c = map.image.getContext("2d")!;
    c.fillStyle = "#0a2138";
    c.fillRect(0, 0, 1024, 384);
    c.fillStyle = "#ffc576";
    c.font = "bold 42px monospace";
    c.fillText("COMMAND", 48, 69);
    c.font = "32px monospace";
    c.fillText("WATCH " + data.watch + "    " + data.time, 604, 68);
    c.fillRect(48, 99, 928, 3);
    c.fillStyle = "#f3fbff";
    c.font = "bold 66px sans-serif";
    c.fillText("Kepler Station", 48, 216);
    c.fillStyle = "#8ef6fd";
    c.font = "40px monospace";
    c.fillText(data.completed ? "Report filed" : "Sable   /   " + data.slot, 48, 301);
    c.strokeStyle = "#54849e";
    c.lineWidth = 6;
    c.beginPath(); c.arc(843, 237, 94, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = "#73ffff";
    c.lineWidth = 17;
    const turn = data.completed ? 1 : data.remaining / 60;
    c.beginPath(); c.arc(843, 237, 94, -halfPi, Math.PI * 2 * turn - halfPi); c.stroke();
    c.save();
    c.textAlign = "center";
    c.font = "bold 68px monospace";
    c.fillText(data.completed ? "✓" : String(data.remaining), 843, 250);
    c.font = "22px monospace";
    c.fillText(data.completed ? "FILED" : "MIN LEFT", 843, 291);
    c.restore();
    map.needsUpdate = true;
  };
}

function library(m: Model, wall: T.Group) {
  m.box(wall, slate, 0, 2.025, 0, 3.92, 4.05, 0.203);
  m.box(wall, pearl, 0, 1.793, 0.133, 3.315, 3.724, 0.225, 0.112);
  m.box(wall, graphite, 0, 2.035, 0.243, 2.798, 1.707, 0.149, 0.073);
  m.box(wall, silver, 0, 0.517, 0.242, 2.932, 1.016, 0.46, 0.112);
  m.box(wall, ivory, 0, 1.026, 0.323, 3.09, 0.114, 0.669, 0.054);
  m.strip(wall, cyan, 0, 0.949, 0.489, 2.636, 0.018, 0.014);
  m.pool(wall, cyan, 0.26, 0, 0.83, 0.5, 3.386, 0.489);
  m.pool(wall, 0, 0.77, 0, 0.016, 0.312, 5.615, 1.624).rotation.x = -halfPi;
  for (let i = -1; i <= 1; i++) {
    m.box(wall, cream, i * 0.915, 0.532, 0.473, 0.902, 0.777, 0.048, 0.022);
    m.box(wall, graphite, i * 0.915, 0.784, 0.496, 0.161, 0.034, 0.017);
  }
  for (const s of [-1, 1]) {
    m.strip(wall, light, s * 1.509, 2.035, 0.244, 0.028, 1.635, 0.023);
    m.box(wall, silver, s * 1.699, 1.929, 0.132, 0.095, 3.824, 0.116, 0.042);
    m.box(wall, graphite, s * 1.51, 3.278, 0.247, 0.108, 0.042, 0.017);
  }
  const screen = texture(1024, 608, c => {
    const gradient = c.createLinearGradient(0, 0, 1024, 608);
    gradient.addColorStop(0, "#0b162e");
    gradient.addColorStop(1, "#224964");
    c.fillStyle = gradient;
    c.fillRect(0, 0, 1024, 608);
    c.fillStyle = "#93f8fd";
    for (let i = 1; i < 341; i++) {
      c.fillRect((i ** 3 * 31) % 1021, (i ** 2 * 47) % 607, 1 + i % 2, 1 + i % 2);
    }
    c.font = "bold 28px monospace";
    c.fillText("MERIDIAN   /   SCIENCE", 58, 82);
    c.fillRect(58, 113, 371, 3);
    c.font = "bold 75px sans-serif";
    c.fillStyle = "#f0f6ff";
    c.fillText("Research", 53, 246);
    c.fillText("library", 53, 326);
    // An atlas illustration of Caelus with its ring plane behind the night side.
    c.save();
    c.translate(749, 286);
    c.rotate(-0.357);
    c.strokeStyle = "#7ad7f1";
    c.lineWidth = 2;
    for (const radius of [215, 228]) {
      c.beginPath(); c.arc(0, 0, radius, 0, 2 * Math.PI); c.stroke();
    }
    for (const layer of [0, 1]) {
      if (layer) {
        const planet = c.createRadialGradient(-119, -99, 25, -67, -65, 211);
        planet.addColorStop(0, "#97ece7");
        planet.addColorStop(0.62, "#328baa");
        planet.addColorStop(0.95, "#0d2340");
        c.beginPath(); c.arc(0, 0, 171, 0, 2 * Math.PI);
        c.fillStyle = planet;
        c.fill();
      }
      for (const r of [204, 211, 239, 245, 260, 281, 288]) {
        c.strokeStyle = "#faca90";
        c.lineWidth = r === 260 ? 16 : 3;
        c.beginPath();
        c.ellipse(0, 0, r, r * 0.198, 0, Math.PI * (1 - layer), Math.PI * (2 - layer));
        c.stroke();
      }
    }
    c.restore();
  });
  const surface = decal(wall, screen, 0, 2.035, 0.319, 2.662, 1.58);
  const update = ({ watch, completed }: Readouts) => {
    const reports = completed ? watch : watch - 1;
    const c = screen.image.getContext("2d")!;
    c.fillStyle = "#0c2037";
    c.fillRect(52, 464, 497, 84);
    c.fillStyle = "#ffcb89";
    c.font = "bold 35px monospace";
    c.fillText(reports + (reports === 1 ? " REPORT" : " REPORTS") + " ON FILE", 74, 519);
    screen.needsUpdate = true;
  };
  return { surface, update };
}

// A framed print of a distant coast above a shelf of the captain's paper books.
function gallery(m: Model, wall: T.Group) {
  m.box(wall, pearl, 0, 2.025, 0, 6.24, 4.05, 0.21);
  m.box(wall, slate, 0, 0.127, 0.121, 6.21, 0.254, 0.11);
  m.box(wall, blue, 0, 1.946, 0.087, 3.68, 3.461, 0.104, 0.051);
  m.box(wall, silver, 0, 2.239, 0.151, 3.18, 1.692, 0.081, 0.039);
  m.box(wall, cream, 0, 2.239, 0.193, 3.098, 1.615, 0.046);
  const print = texture(1024, 512, c => {
    const sky = c.createLinearGradient(0, 0, 0, 505);
    sky.addColorStop(0, "#478aa4");
    sky.addColorStop(0.58, "#ffdb9a");
    sky.addColorStop(1, "#d77665");
    c.fillStyle = sky;
    c.fillRect(0, 0, 1024, 512);
    c.fillStyle = "#fff4c9";
    c.beginPath(); c.arc(630, 196, 122, 0, Math.PI * 2); c.fill();
    for (const [k, color] of ["#cb7d65", "#834f57", "#44435a", "#1b314c"].entries()) {
      c.fillStyle = color;
      c.beginPath(); c.moveTo(0, 512);
      for (let i = 0; i <= 32; i++) {
        const slope = 1 - Math.abs(i - 19) / 18;
        const ridge = 47 * Math.sin(i * 0.661 + k) + 21 * Math.cos(i * 12.9 - k) + 13 * Math.sin(i ** 2);
        c.lineTo(i * 32, 88 + slope * 226 + k * 53 + ridge);
      }
      c.lineTo(1024, 512);
      c.fill();
    }
  });
  decal(wall, print, 0, 2.239, 0.217, 2.935, 1.467);
  m.box(wall, ivory, 0, 0.857, 0.249, 3.459, 0.097, 0.474, 0.048);
  m.strip(wall, light, 0, 0.808, 0.387, 3.144, 0.019, 0.041);
  m.pool(wall, light, 0.26, 0, 0.651, 0.148, 4.55, 1.134);
  for (let i = 0; i < 13; i++) {
    const x = i * 0.072 - 1.46, h = 0.223 + 0.027 * (i ** 2 % 5);
    const cover = [teal, cream, gold, ink, 0xb7604e, slate][i % 6];
    m.box(wall, cover, x, 0.905 + h / 2, 0.27, 0.069, h, 0.202);
    m.box(wall, ivory, x, 0.968, 0.373, 0.041, 0.019, 0.006);
  }
  m.part(wall, teal, 1.023, 1.053, 0.273, new T.SphereGeometry(0.142, 16, 8)).scale.y = 1.146;
  m.part(wall, teal, 1.023, 1.216, 0.273, new T.CylinderGeometry(0.059, 0.087, 0.131, 16));
  m.part(wall, gold, 1.023, 1.283, 0.273, new T.CylinderGeometry(0.064, 0.064, 0.015, 16));
  for (const s of [-1, 1]) {
    m.box(wall, silver, s * 1.839, 1.943, 0.159, 0.144, 3.503, 0.141, 0.064);
    m.strip(wall, light, s * 1.839, 2.03, 0.231, 0.038, 2.392, 0.018);
  }
}

export function captain(m: Model): RoomPlan {
  // Tuck the leading carpet edge under the door sill.
  carpet(m, 0, -4.42, 8.4, 8.76, "study");
  ceiling(m, 0, -4.4, 8.4, 8.8, 4.05);
  windowBay(m, group(m.root, -1.3, 0, -8.8), 5.8);
  const port = group(m.root, -4.2, 0, -4.42);
  port.rotation.y = halfPi;
  windowBay(m, port, 8.76);
  const galleryWall = group(m.root, 4.2, 0, -3.16);
  galleryWall.rotation.y = -halfPi;
  gallery(m, galleryWall);

  const objects: Prop[] = [];
  const solids: RoomPlan["solids"] = [];
  function place(x: number, z: number, width: number, depth: number, angle = 0) {
    const node = group(m.root, x, 0, z);
    node.rotation.y = angle;
    solids.push({ x, z, width, depth, angle });
    return node;
  }

  const desk = place(-0.394, -6.15, 2.77, 1.09);
  const command = briefingDesk(m, desk);
  const captainSeat = place(desk.position.x, -7.329, 0.93, 1.062);
  const guest = place(2.441, -3.074, 0.93, 0.962, -2.393);
  chair(m, captainSeat, true);
  chair(m, guest, false);
  objects.push(
    { id: "captain-desk", action: "brief", name: "Command desk", description: "The gold compass on the front matches the one woven into the carpet. The briefing display faces the captain’s chair.",
      x: desk.position.x, y: 0.47, z: desk.position.z, width: 2.77, height: 0.94, depth: 1.09 },
    { id: "captain-terminal", action: "brief", name: "Briefing display",
      description: "The command terminal connects to Kepler traffic control. Its display faces the captain’s seat.",
      x: desk.position.x, y: 1.333, z: desk.position.z + 0.115, width: 1.538, height: 0.638, depth: 0.112 },
    { id: "captain-chair", name: "Captain’s chair", description: "The armrests have worn smooth. From here, the whole room is in view over the briefing display.",
      x: captainSeat.position.x, y: 0.8, z: captainSeat.position.z, width: 0.93, height: 1.6, depth: 1.062, seat: Math.PI },
    { id: "captain-guest", name: "Visitor’s chair", description: "A low swivel chair angled toward the desk. Its padded arms are edged in cream.",
      x: guest.position.x, y: 0.61, z: guest.position.z, width: 0.93, height: 1.22, depth: 0.962, angle: guest.rotation.y, seat: guest.rotation.y + Math.PI },
    { id: "captain-notes", name: "Writing pad", description: "A brass stylus rests across the page. Under the top sheet, you can feel the impression of a sketched orbit.",
      x: desk.position.x + 0.977, y: 0.981, z: desk.position.z - 0.094, width: 0.338, height: 0.08, depth: 0.452, angle: -0.239 },
    { id: "captain-compass", name: "Compass rug", description: "The long point of this compass rose lines up with the desk. There are ninety-six gold and blue stitches around the rim.",
      x: desk.position.x, y: 0.005, z: desk.position.z, width: 3.64, height: 0.01, depth: 4.13 },
  );
  const corner = place(2.85, -7.45, 3.92, 1.32, -Math.PI / 4);
  const archive = library(m, corner);
  solids.push({ x: 3.975, z: -3.12, width: 0.54, depth: 3.5 });
  objects.push(
    { id: "captain-files", action: "archive", name: "Archive drawers", description: "Flat drawers under the research display hold folded charts, sample envelopes and hard copies of older reports.",
      x: 2.62, y: 0.54, z: -7.22, width: 3.09, height: 1.08, depth: 0.67, angle: corner.rotation.y },
    { id: "captain-landscape", name: "Coastal sunset", description: "A pale sun hangs above four ridges. From the desk, the dark valley between them looks like the entrance to a harbor.",
      x: 4.03, y: 2.239, z: -3.16, width: 3.18, height: 1.69, depth: 0.11, angle: -halfPi },
    { id: "captain-shelf", name: "Bound journals", description: "Each spine carries a little white label with the name of a port. A few names turn up more than once.",
      x: 3.93, y: 1.052, z: -4.188, width: 0.94, height: 0.31, depth: 0.21, angle: -halfPi },
    { id: "captain-vase", name: "Ceramic vase", description: "A hairline seam runs through the blue glaze. Someone repaired the neck and added a ring of gold around the lip.",
      x: 3.927, y: 1.099, z: -2.137, width: 0.29, height: 0.39, depth: 0.29 },
  );

  const sofa = group(m.root, -3.038, 0, -3.609);
  sofa.rotation.y = halfPi;
  sofa.scale.x = 0.74;
  windowSeat(m, sofa, -1);
  teaTable(m, sofa);
  solids.push({ x: -3.336, z: -3.609, width: 1.032, depth: 3.98 },
    { x: -2.508, z: -4.142, width: 0.474, depth: 0.641 });
  for (let i = -2; i <= 2; i++) {
    objects.push({ id: "captain-sofa-" + (i + 3), name: "Window sofa", seat: -halfPi, angle: halfPi,
      description: "A deep blue cushion under the long viewport. The fabric is warm where the light falls across it.",
      x: sofa.position.x - 0.29, y: 0.655, z: sofa.position.z - i * 1.02 * sofa.scale.x,
      width: 1.017 * sofa.scale.x, height: 1.063, depth: 0.94 });
  }
  objects.push(
    { id: "captain-table", settings: [{ x: 0, z: 0 }], name: "Tea table", description: "The small oval top fits a mug and a book, with very little room to spare.",
      x: -2.508, y: 0.299, z: -4.142, width: 0.474, height: 0.598, depth: 0.641 },
    { id: "captain-atlas", item: "book", name: "Field atlas", description: "A paper atlas of the Reach. Someone has marked the long return legs in pencil.",
      x: -2.58, y: 0.618, z: -4.102, width: 0.21, height: 0.04, depth: 0.28, angle: halfPi },
    { id: "captain-tree", item: "tree", name: "Orange tree", description: "A dwarf citrus tree with glossy leaves and thin-skinned fruit. The reservoir feeds the roots through a mat of fine fibers.",
      x: -3.109, y: 1.3, z: -7.748, width: 1.6, height: 2.6, depth: 0.8, angle: 0.342 },
    { id: "captain-door-tree", item: "tree", name: "Orange tree", description: "A little tree with a curved trunk and clusters of white buds. Its waxy leaves smell faintly of citrus.",
      x: 2.88, y: 1.3, z: -0.922, width: 1.6, height: 2.6, depth: 0.8, angle: -2.82 },
  );
  const lamp = new T.PointLight(0xfff3d8, 7.7, 5.61);
  lamp.position.set(-0.55, 3.329, -5.196);
  m.root.add(lamp);
  return {
    objects, solids,
    spots: [
      { id: "brief", x: desk.position.x, y: 1.648, z: desk.position.z + 0.172 },
      { id: "archive", surface: archive.surface, x: corner.position.x - 0.25, y: 2.72, z: corner.position.z + 0.25 },
    ],
    update(data) { command(data); archive.update(data); },
  };
}
