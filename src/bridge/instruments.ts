import * as T from "three";
import { decal, group, Model, texture } from "./model";
import { applications, type Assignments, type Place } from "./consoles";
import { desk } from "./locations";
import { cocoa, cream, oak, walnut } from "./interior";

export interface Readouts {
  assignments: Assignments;
  slot: string;
  remaining: number;
  watch: number;
  completed: boolean;
  trace: number[] | null;
  heat: number;
  isolated: boolean;
  offset: boolean;
  time: string;
}

// Forward displays mirror public readings. All decisions and accessible
// measurement details remain in the station UI.
export function instrument(place: Place, aft = false) {
  function draw(c: CanvasRenderingContext2D, data: Readouts) {
    const app = data.assignments[place];
    const warm = app === "engineering" || app === "terminal" || app === "command";
    const accent = warm ? "#ffb66d" : "#53fbe1";
    const secondary = warm ? "#ffdfb4" : "#9bdeff";
    const wall = c.createLinearGradient(0, 0, 0, 320);
    wall.addColorStop(0, warm ? "#402627" : "#113747");
    wall.addColorStop(1, "#041321");
    c.fillStyle = wall;
    c.fillRect(0, 0, 1024, 320);
    const line = (x: number, y: number, w: number, h: number, color: string) => {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    };
    c.fillStyle = accent;
    c.font = "bold 26px monospace";
    c.fillText(applications[app].toUpperCase(), 26, 38);
    c.font = "18px monospace";
    c.fillText("MERIDIAN    //    " + data.time, 728, 36);
    line(24, 55, 978, 2, accent);
    if (app !== "science" && app !== "engineering") {
      c.shadowColor = accent;
      c.shadowBlur = 12;
      c.strokeStyle = secondary;
      c.lineWidth = 3;
      c.fillStyle = accent;
      if (app === "terminal") {
        c.strokeRect(119, 103, 282, 162);
        c.beginPath();
        c.moveTo(119, 103);
        c.lineTo(260, 202);
        c.lineTo(401, 103);
        c.stroke();
      } else if (app === "command" || app === "tactical" || app === "operations") {
        for (let i = 1; i <= 3; i++) {
          c.beginPath();
          c.arc(257, 184, 32 * i, 0, Math.PI * 2);
          c.stroke();
        }
        c.beginPath(); c.moveTo(90, 184); c.lineTo(424, 184); c.stroke();
        c.save();
        c.translate(257, 184);
        c.rotate(data.offset ? -Math.PI / 6 : 0);
        c.beginPath(); c.moveTo(85, 0); c.lineTo(109, -14); c.lineTo(109, 14); c.fill();
        c.restore();
      } else {
        for (let i = 0; i < 3; i++) {
          c.beginPath();
          c.ellipse(260, 184, 104 + 35 * i, 35 + 22 * i, app === "computer" ? i * 1.05 : -0.2, 0, 2 * Math.PI);
          c.stroke();
        }
        for (const [x, y, r] of [[260, 184, 29], [158, 205, 9], [392, 155, 12]]) {
          c.beginPath();
          c.arc(x, y, r, 0, 2 * Math.PI);
          c.fill();
        }
      }
      const text = {
        terminal: ["WATCH " + data.watch, "PERSONAL RECORDS"],
        survey: ["CAELUS", "ORBITAL SURVEY"],
        computer: ["MERIDIAN", "ASK THE SHIP"],
        command: ["KEPLER STATION", data.completed ? "REPORT FILED" : "ADVISORY OPEN"],
        tactical: ["SABLE  /  " + data.slot, data.completed ? "REPORT FILED" : data.remaining + " MIN LEFT"],
        operations: ["HELM", data.offset ? "30° OFF AXIS" : "ON AXIS"],
      }[app];
      c.font = "bold 46px monospace";
      c.fillText(text[0], 519, 173);
      c.font = "26px monospace";
      c.fillText(text[1], 519, 223);
      return;
    }
    if (!warm) {
      for (let x = 280; x < 797; x += 24) line(x, 78, 1, 200, "#ffffff35");
      for (let y = 82; y < 290; y += 22) line(280, y, 506, 1, "#ffffff35");
    }
    for (let i = warm ? 3 : 0; i < 5; i++) {
      c.beginPath();
      c.lineWidth = i === 4 ? 9 : 1.6;
      c.strokeStyle = warm && i === 4 ? "#ffbf7b46" : secondary;
      c.arc(136, 182, 20 + i * 18, i * 1.45, i * 1.45 + (warm ? 2 * Math.PI : 5.2));
      c.stroke();
    }
    c.shadowColor = accent;
    c.shadowBlur = 10;
    for (let i = 0; i < 48; i++) {
      const a = i * Math.PI / 24;
      line(134 + Math.cos(a) * 104, 180 + Math.sin(a) * 104, 4, 4, accent);
    }
    if (warm) {
      c.beginPath();
      c.arc(136, 182, 92, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * data.heat / 100);
      c.strokeStyle = accent;
      c.lineWidth = 15;
      c.stroke();
      c.textAlign = "center";
      c.font = "bold 37px monospace";
      c.fillText(data.heat + "%", 136, 185);
      c.font = "20px monospace";
      c.fillText("HEAT", 136, 213);
      c.textAlign = "left";
      c.font = "24px monospace";
      c.fillStyle = secondary;
      c.fillText("REFERENCE", 294, 118);
      c.fillText("BEARING", 626, 118);
      c.font = "bold 40px monospace";
      c.fillStyle = accent;
      c.fillText(data.isolated ? "ISOLATED" : "SHARED", 294, 173);
      c.fillText(data.offset ? "OFF AXIS 30°" : "ON AXIS", 626, 173);
      for (let i = 0; i < 50; i++) {
        line(294 + i * 14, 215, 9, 49, i * 2 < data.heat ? accent : "#ffbf7b46");
      }
      return;
    }
    if (data?.trace) {
      c.beginPath();
      c.lineWidth = 5;
      c.strokeStyle = accent;
      data.trace.forEach((metres, i) => {
        const x = 280 + 72 * i, y = 280 - 16.5 * metres;
        c.lineTo(x, y);
        line(x - 6, y - 6, 12, 12, secondary);
      });
      c.stroke();
      c.fillStyle = secondary;
      c.font = "24px monospace";
      c.fillText("PEAK", 829, 152);
      c.fillStyle = accent;
      c.font = "bold 42px monospace";
      c.fillText(Math.max(...data.trace) + " m", 829, 206);
      return;
    }
    for (let n = 0; n < 3; n++) {
      c.strokeStyle = [accent, secondary, "#69caff"][n];
      c.beginPath();
      c.lineWidth = 3;
      for (let i = 0; i < 510; i += 2) {
        const t = i * 0.035 + n * 2;
        const amplitude = 13 + 64 * Math.exp(-(((i - 227) / 110) ** 2));
        c.lineTo(280 + i, 147 + n * 17 + amplitude * Math.sin(t) * Math.sin(t * 1.46));
      }
      c.stroke();
    }
    for (let i = 0; i < 7; i++) {
      const y = 87 + i * 29;
      line(827, y, 164, 10, "#ffffff35");
      line(827, y, 90 + 43 * Math.sin(i * 1.7), 10, i % 3 ? accent : secondary);
    }
  }
  const map = texture(1024, aft ? 640 : 320, () => {});
  return {
    map,
    update(data: Readouts) {
      const c = map.image.getContext("2d")!;
      c.save();
      if (aft) {
        c.fillStyle = "#10232c";
        c.fillRect(0, 0, 1024, 640);
        c.fillStyle = "#ffe8bc";
        c.font = "42px monospace";
        c.fillText("01   /   BRIDGE", 38, 90);
        c.font = "28px monospace";
        c.fillStyle = "#abcfca";
        c.fillText("WATCH " + data.watch + "     •     " + (data.isolated ? "INDEPENDENT" : "SHARED") + " REFERENCE", 38, 572);
        c.translate(0, 150);
      }
      draw(c, data);
      c.restore();
      map.needsUpdate = true;
    },
  };
}

export function consoleDesk(m: Model, side: number) {
  const warm = side > 0;
  const accent = warm ? 0xffaa60 : 0x5ce2ed;
  const unit = group(m.root, side * desk.x, 0, desk.z);
  unit.rotation.y = -side * desk.angle;
  const dark = cocoa, frame = walnut, enamel = cream;
  m.pool(unit, 0, 1, 0, 0.014, 0, 3.34, 2.73).rotation.x = -Math.PI / 2;
  m.pool(unit, accent, 0.27, 0, 0.016, 0.6, 1.92, 0.95).rotation.x = -Math.PI / 2;
  m.box(unit, dark, 0, 0.12, 0, 1.34, 0.24, 0.76, 0.065);
  m.box(unit, frame, 0, 0.41, -0.05, 1.08, 0.51, 0.54, 0.051);
  m.box(unit, oak, 0, 0.79, 0, desk.width, 0.23, desk.depth, 0.08);
  m.box(unit, enamel, 0, 0.88, 0, 1.64, 0.092, 0.92, 0.045);
  m.box(unit, dark, 0, 0.925, 0, 1.55, 0.036, 0.83, 0.018);
  m.box(unit, frame, 0, 0.943, 0.37, 1.51, 0.024, 0.078, 0.011);
  m.strip(unit, accent, 0, 0.78, 0.463, 1.16, 0.009, 0.006);
  m.pool(unit, accent, 0.29, 0, 0.78, 0.473, 1.83, 0.143);
  for (const s of [-1, 1]) {
    m.box(unit, enamel, s * 0.54, 0.43, 0.05, 0.1, 0.61, 0.59, 0.042).rotation.x = 0.23;
    m.strip(unit, accent, s * 0.58, 0.21, 0.21, 0.025, 0.026, 0.24);
    m.box(unit, dark, s * 0.52, 1, -0.285, 0.1, 0.22, 0.19, 0.031);
    for (let i = 0; i < 4; i++) {
      m.box(unit, frame, s * (0.624 + i * 0.036), 0.784, 0.46, 0.018, 0.062, 0.009).rotation.z = -0.32;
    }
    for (let i = -1; i <= 1; i++) {
      m.part(unit, dark, s * 0.796, 0.927, i * 0.325, new T.CylinderGeometry(0.009, 0.009, 0.003, 6));
    }
  }
  const screen = group(unit, 0, 1.195, -0.217);
  screen.rotation.x = -0.37;
  m.box(screen, frame, 0, 0, 0, 1.56, 0.515, 0.112, 0.046);
  m.box(screen, dark, 0, 0, 0.047, 1.55, 0.507, 0.061, 0.028);
  m.strip(screen, accent, 0, 0.248, 0.069, 0.27, 0.006, 0.007);
  const face = instrument(warm ? "starboard" : "port");
  const display = decal(screen, face.map, 0, 0, 0.079, 1.448, 0.438);
  m.pool(screen, accent, 0.11, 0, 0, 0.088, 2, 0.8);
  m.pool(unit, accent, 0.29, 0, 0.979, 0.033, 2.05, 0.65).rotation.x = -Math.PI / 2;
  for (let j = 0; j < 4; j++) {
    for (let i = 0; i < 13; i++) {
      const x = (i - 6) * 0.069, z = 0.068 + j * 0.067;
      m.box(unit, j === 0 ? 0x596574 : frame, x, 0.951, z, 0.059, 0.019, 0.055);
      if ((i + j * 3) % 5 === 0 || j === 0) m.strip(unit, accent, x, 0.961, z, 0.031, 0.002, 0.008);
    }
    m.strip(unit, j % 3 ? accent : 0xffd09c, -0.611, 0.944, 0.053 + j * 0.068, 0.163, 0.002, 0.023);
    const x = 0.552 + (j % 2) * 0.121, z = 0.089 + Math.floor(j / 2) * 0.14;
    m.part(unit, frame, x, 0.97, z,
      new T.CylinderGeometry(0.041, 0.044, 0.05, 12));
    m.strip(unit, j === 1 ? 0xffcb88 : accent, x, 0.996, z - 0.028, 0.005, 0.003, 0.02);
    m.pool(unit, 0, 0.94, x, 0.946, z, 0.146, 0.16).rotation.x = -Math.PI / 2;
  }
  return { display, anchor: group(screen, -side * 0.2, 0.208, 0.08), update: face.update };
}
