import * as T from "three";
import { sign, slidingDoors } from "./doors";
import { amber, carpet, ceiling, cream, cyan, graphite, ivory, light, pearl, silver, slate, teal } from "./finishes";
import { decal, group, type Model, texture } from "./model";
import { cabinDoorZ, doorHalfWidth, hallHalfWidth, imaniDoorZ, landingZ } from "./residential";
import type { Prop } from "./room";

const turn = Math.PI / 2;
const indigo = 0x414969;
const height = 3.88;

function panel(m: Model, wall: T.Group, x: number, width: number) {
  m.box(wall, pearl, x, height / 2, 0, width, height, 0.33);
  m.box(wall, slate, x, 0.165, 0.165, width, 0.33, 0.08);
  m.box(wall, ivory, x, 1.96, 0.154, width - 0.014, 3.195, 0.129, 0.046);
  m.box(wall, indigo, x, 1.43, 0.208, width, 0.272, 0.028);
  m.strip(wall, light, x, 0.286, 0.214, width, 0.025, 0.02);
  m.box(wall, silver, x, 3.389, 0.204, width, 0.134, 0.124);
  m.strip(wall, light, x, 3.3, 0.219, width, 0.038, 0.053);
}

function entrance(m: Model, x: number, z: number, angle: number, caption: string, mine = false) {
  const bay = group(m.root, x, 0, z);
  bay.rotation.y = angle;
  const doors = slidingDoors(bay, doorHalfWidth);
  doors.step(false, 0);
  m.box(bay, pearl, 0, 3.41, 0, doorHalfWidth * 2, 0.96, 0.332);
  m.box(bay, slate, 0, 0.007, 0, doorHalfWidth * 2, 0.014, 0.53);
  for (const side of [-1, 1]) {
    if (side === -1 && !mine) continue;
    const trim = group(bay, 0, 0, 0);
    trim.rotation.y = side === 1 ? 0 : Math.PI;
    const color = mine ? cyan : amber;
    m.box(trim, graphite, 0, 3.118, 0.195, 2.659, 0.54, 0.291, 0.059);
    decal(trim, sign(side === 1 ? caption : "03  /  HALL"), 0, 3.118, 0.344, 2.474, 0.414);
    m.strip(trim, color, 0, 2.855, 0.289, 2.077, 0.021, 0.063);
    for (const edge of [-1, 1]) {
      const j = edge * (doorHalfWidth + 0.131);
      m.box(trim, graphite, j, 1.46, 0.19, 0.273, 2.92, 0.2, 0.043);
      m.box(trim, pearl, j, 1.47, 0.288, 0.19, 2.918, 0.091, 0.041);
      m.strip(trim, color, j - edge * 0.097, 1.5, 0.303, 0.026, 2.694, 0.018);
      m.box(trim, slate, j, 1.387, 0.336, 0.159, 0.383, 0.033, 0.014);
      for (let k = -1; k <= 1; k++) {
        m.strip(trim, color, j, 1.387 + k * 0.062, 0.356, 0.084, 0.025, 0.009);
      }
    }
  }
  return doors;
}

// A duplicate of the cabin number at eye level remains legible close to the door.
function plaque(m: Model, bay: T.Group, letter: string, name: string, mine: boolean) {
  const face = texture(360, 512, c => {
    c.fillStyle = mine ? "#154854" : "#333c61";
    c.fillRect(0, 0, 360, 512);
    c.textAlign = "center";
    c.fillStyle = mine ? "#98ffed" : "#ffc078";
    c.fillRect(32, 37, 296, 7);
    c.font = "bold 182px sans-serif";
    c.fillText(letter, 180, 238);
    c.font = "bold 39px monospace";
    c.fillStyle = "#ffffff";
    c.fillText(name, 180, 329, 302);
    c.fillStyle = mine ? "#98ffed" : "#ffc078";
    c.font = "bold 35px monospace";
    c.fillText(mine ? "YOUR CABIN" : "PRIVATE", 180, 431);
  });
  m.box(bay, graphite, 0, 1.767, 0.224, 0.714, 0.993, 0.102, 0.045);
  decal(bay, face, 0, 1.767, 0.277, 0.653, 0.932);
}

function mural(m: Model, objects: Prop[]) {
  const frame = group(m.root, hallHalfWidth - 0.238, 1.886, 0.435);
  frame.rotation.y = -turn;
  const print = texture(1024, 512, c => {
    const sky = c.createLinearGradient(0, 0, 0, 512);
    sky.addColorStop(0, "#192744");
    sky.addColorStop(0.44, "#367482");
    sky.addColorStop(0.72, "#f6aa72");
    sky.addColorStop(1, "#d66162");
    c.fillStyle = sky;
    c.fillRect(0, 0, 1024, 512);
    c.fillStyle = "#f1ffff";
    for (let i = 0; i < 159; i++) {
      c.fillRect(i * 89 % 1021, (i * i * 3) % 224, i % 3 + 1, 2);
    }
    for (const [x, y, r] of [[340, 185, 107], [629, 106, 43]]) {
      c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.fill();
      c.strokeStyle = "#ffe7b8";
      c.lineWidth = 3;
      c.beginPath(); c.arc(x, y, r + 13, 0, 2 * Math.PI); c.stroke();
    }
    for (const [i, tone] of ["#aa5262", "#654562", "#273554", "#19253d"].entries()) {
      c.fillStyle = tone;
      c.beginPath(); c.moveTo(0, 512);
      for (let x = 0; x <= 1024; x += 16) {
        const wave = 52 * Math.sin(x * 0.013 + 2.1 * i) + 14 * Math.sin(x * 0.027 + i);
        c.lineTo(x, 268 + i * 54 + wave);
      }
      c.lineTo(1024, 512); c.fill();
    }
  });
  m.box(frame, graphite, 0, 0, 0, 3.149, 1.641, 0.09, 0.042);
  m.box(frame, cream, 0, 0, 0.043, 3.086, 1.578, 0.028);
  decal(frame, print, 0, 0, 0.058, 2.981, 1.49);
  m.box(frame, slate, 0, 0.942, 0.021, 1.955, 0.097, 0.205, 0.045);
  m.strip(frame, light, 0, 0.895, 0.077, 1.774, 0.016, 0.062);
  objects.push({ id: "quarters-mural", name: "Two moons", description: "Thin rings of gold catch the light around the moons. The larger moon is just slipping behind the far ridge.",
    x: frame.position.x, y: frame.position.y, z: frame.position.z, width: 3.149, height: 1.641, depth: 0.1, angle: -turn });
}

// The open doorway looks into a working cabin. The desk and berth flank
// Imani's path across the center of the room.
function imaniCabin(m: Model) {
  const room = group(m.root, 5.15, 0, imaniDoorZ);
  m.box(room, slate, 0, -0.039, 0, 5.59, 0.095, 5.33);
  m.box(room, pearl, 0, 3.88, 0, 5.59, 0.1, 5.32);
  for (const s of [-1, 1]) {
    m.box(room, cream, 0, 1.92, 2.63 * s, 5.59, 3.84, 0.15);
    m.box(room, graphite, 0, 0.19, 2.539 * s, 5.59, 0.38, 0.042);
    m.strip(room, light, 0, 3.023, 2.538 * s, 5.59, 0.048, 0.039);
  }
  m.box(room, pearl, 2.765, 1.92, 0, 0.12, 3.84, 5.32);
  m.box(room, indigo, 2.67, 1.85, 0, 0.071, 3.411, 2.919);
  const print = texture(512, 512, c => {
    c.fillStyle = "#14233c"; c.fillRect(0, 0, 512, 512);
    c.translate(256, 256);
    c.strokeStyle = "#6bb6cf"; c.lineWidth = 2;
    for (let i = 0; i < 11; i++) {
      c.beginPath(); c.ellipse(0, 0, 215, 68, Math.PI * i / 11, 0, Math.PI * 2); c.stroke();
    }
    c.fillStyle = "#ffbe75"; c.beginPath(); c.arc(0, 0, 42, 0, Math.PI * 2); c.fill();
  });
  decal(room, print, 2.626, 1.975, 0, 2.25, 2.25).rotation.y = -turn;
  m.box(room, graphite, 0.803, 0.424, -1.997, 1.802, 0.842, 0.751, 0.061);
  m.box(room, ivory, 0.803, 0.893, -1.997, 2.318, 0.14, 0.967, 0.064);
  m.box(room, slate, 0.8, 1.107, -2.16, 0.117, 0.39, 0.115);
  m.box(room, graphite, 0.8, 1.462, -2.16, 1.038, 0.581, 0.095, 0.045);
  m.strip(room, 0x6ce6da, 0.8, 1.462, -2.11, 0.956, 0.51, 0.008);
  m.box(room, graphite, 0.591, 0.231, 1.89, 2.232, 0.439, 1.054, 0.112);
  m.box(room, cream, 0.591, 0.534, 1.89, 2.434, 0.286, 1.286, 0.141);
  m.box(room, teal, 0.361, 0.678, 1.89, 1.96, 0.186, 1.339, 0.088);
  m.box(room, ivory, 1.503, 0.752, 1.89, 0.646, 0.234, 1.156, 0.113);
}

export function hallway(m: Model, objects: Prop[]) {
  carpet(m, 0, 4, 10.82, 12, "hall");
  ceiling(m, 0, 4, 10.82, 12, height);
  const home = entrance(m, 0, cabinDoorZ, 0, "03A  /  YOUR CABIN", true);
  const end = group(m.root, 0, 0, cabinDoorZ);
  for (const s of [-1, 1]) {
    panel(m, end, s * (5.43 + doorHalfWidth) / 2, 5.43 - doorHalfWidth);
    m.box(end, indigo, s * 3.16, 1.43, -0.163, 3.887, 0.272, 0.021);
    m.box(end, slate, s * 3.23, 0.144, -0.16, 3.812, 0.288, 0.026);
  }
  plaque(m, group(end, -1.697, 0, 0), "A", "OFFICER", true);
  const crew = [
    { x: -hallHalfWidth, z: 0.126, letter: "B", name: "Tomas Reed" },
    { x: hallHalfWidth, z: imaniDoorZ, letter: "C", name: "Imani Vale" },
    { x: -hallHalfWidth, z: 4.431, letter: "D", name: "Duty pilot" },
  ];
  for (const s of [-1, 1]) {
    const angle = -s * turn;
    const wall = group(m.root, s * hallHalfWidth, 0, 0);
    wall.rotation.y = angle;
    let from = cabinDoorZ;
    for (const { x, z } of crew) {
      if (Math.sign(x) !== s) continue;
      const to = z - doorHalfWidth;
      panel(m, wall, s * (from + to) / 2, to - from);
      from = z + doorHalfWidth;
    }
    panel(m, wall, s * (from + landingZ) / 2, landingZ - from);

    // A wider landing keeps the lift directory accessible from the hall.
    const corner = group(m.root, s * 3.899, 0, landingZ);
    panel(m, corner, 0, 3.099);
    const flank = group(m.root, s * 5.4, 0, 8.625);
    flank.rotation.y = angle;
    panel(m, flank, 0, 2.79);
    m.box(corner, slate, -s * 1.548, 1.887, 0.04, 0.45, 3.8, 0.44, 0.129);
    m.strip(corner, light, -s * 1.548, 1.893, 0.268, 0.066, 3.241, 0.023);
    m.box(corner, graphite, 0, 2.145, 0.208, 2.058, 0.458, 0.189, 0.062);
    decal(corner, sign(s < 0 ? "B  /  D" : "C  /  PRIVATE"), 0, 2.145, 0.307, 1.931, 0.325);

    for (let i = 0; i < 6; i++) {
      const z = -0.97 + i * 1.575;
      m.box(m.root, teal, s * 0.836, 0.003, z, 0.052, 0.005, 1.541);
      m.box(m.root, graphite, s * 0.703, 0.003, z, 0.106, 0.005, 0.354).rotation.y = s * 0.48;
    }
  }
  mural(m, objects);
  const doors = crew.map(({ x, z, letter, name }) => {
    const angle = -Math.sign(x) * turn;
    const label = group(m.root, x, 0, z + 1.623);
    label.rotation.y = angle;
    plaque(m, label, letter, name.toUpperCase(), false);
    objects.push({
      id: "quarters-private-" + letter.toLowerCase(), name: "03" + letter + " · " + name,
      description: "Private cabin. Only the assigned crew member has access.",
      x, y: 1.49, z, width: 2.085, height: 2.978, depth: 0.24, angle,
    });
    return entrance(m, x, z, angle, "03" + letter + "  /  " + name.toUpperCase());
  });
  imaniCabin(m);
  const resident = doors[crew.findIndex(o => o.z === imaniDoorZ)];
  return {
    get open() { return home.open; },
    step(p: { x: number; z: number }, dt: number, imani?: { x: number; z: number }) {
      const moving = home.step(Math.abs(p.z - cabinDoorZ) < 2.86 && Math.abs(p.x) < 1.85, dt);
      const crossing = !!imani && Math.abs(imani.z - imaniDoorZ) < 1.34 && Math.abs(imani.x - hallHalfWidth) < 1.49;
      return resident.step(crossing, dt) || moving;
    },
  };
}
