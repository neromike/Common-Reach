import * as T from "three";
import { decal, group, Model, texture } from "./model";
import { applications, type Assignments, type Place } from "./consoles";
import { desk } from "./locations";
import { amber, cyan, cream, graphite, pearl, slate, light } from "./finishes";

export interface Readouts {
  assignments: Assignments;
  slot: string;
  remaining: number;
  watch: number;
  completed: boolean;
  trace: number[];
  activePower: number;
  scoutRecovered: boolean;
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
        navigation: ["NAVIGATION", "CHART  /  MANUAL HELM"],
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
  const accent = side > 0 ? amber : cyan;
  const unit = group(m.root, side * desk.x, 0, desk.z);
  unit.rotation.y = -side * desk.angle;
  m.pool(unit, 0, 1, 0, 0.014, 0, 3.48, 2.74).rotation.x = -Math.PI / 2;
  m.box(unit, graphite, 0, 0.062, 0, 1.25, 0.124, 0.76, 0.05);
  m.strip(unit, accent, 0, 0.128, 0, 1.135, 0.022, 0.63);
  m.box(unit, pearl, 0, 0.19, 0, 1.16, 0.102, 0.65, 0.04);
  m.box(unit, slate, 0, 0.46, -0.185, 0.94, 0.54, 0.24, 0.025).rotation.x = -0.29;
  for (const s of [-1, 1]) {
    m.box(unit, cream, s * 0.505, 0.48, -0.02, 0.145, 0.65, 0.44, 0.05).rotation.x = -0.34;
    m.strip(unit, light, s * 0.505, 0.548, 0.196, 0.043, 0.35, 0.025).rotation.x = -0.34;
    m.box(unit, graphite, s * 0.57, 0.99, -0.27, 0.091, 0.23, 0.2, 0.03);
  }
  m.box(unit, graphite, 0, 0.71, 0, 1.5, 0.12, 0.75, 0.04);
  m.box(unit, cream, 0, 0.828, 0, desk.width, 0.178, desk.depth, 0.061);
  m.box(unit, graphite, 0, 0.917, 0, 1.57, 0.048, 0.81, 0.02);
  m.strip(unit, accent, 0, 0.819, 0.46, 1.25, 0.019, 0.011);
  m.pool(unit, accent, 0.32, 0, 0.8, 0.47, 1.91, 0.185);
  const screen = group(unit, 0, 1.209, -0.217);
  screen.rotation.x = -0.37;
  m.box(screen, pearl, 0, 0, 0, 1.59, 0.541, 0.114, 0.045);
  m.box(screen, graphite, 0, 0, 0.051, 1.564, 0.52, 0.055, 0.026);
  m.strip(screen, accent, 0, 0.247, 0.077, 0.27, 0.007, 0.007);
  const face = instrument(side > 0 ? "starboard" : "port");
  const display = decal(screen, face.map, 0, 0, 0.08, 1.49, 0.466);
  m.pool(screen, accent, 0.11, 0, 0, 0.088, 2, 0.8);
  touchPanel(m, unit, 0.945, 0.166, accent);
  return { display, anchor: group(screen, -side * 0.2, 0.208, 0.08), update: face.update };
}

export function touchPanel(m: Model, unit: T.Group, y: number, z: number, accent: number) {
  const keys = texture(1024, 256, c => {
    c.fillStyle = "#0a1d30";
    c.fillRect(0, 0, 1024, 256);
    c.font = "bold 19px monospace";
    c.textAlign = "center";
    const color = accent === cyan ? "#65f0ff" : "#ffbd73";
    ["LINK", "SYNC", "GAIN", "AUX"].forEach((label, i) => {
      c.fillStyle = "#25465a";
      c.fillRect(8, 12 + 60 * i, 126, 46);
      c.fillStyle = color;
      c.fillText(label, 71, 42 + 60 * i);
      for (let j = 0; j < 12; j++) {
        const x = j * 54 + 166;
        c.strokeStyle = "#86b5c4";
        c.strokeRect(x, 12 + i * 60, 48, 46);
        c.fillText("1234567890−+QWERTYUIOP[]ASDFGHJKL⇧↵·ZXCVBNM,./◁▷"[i * 12 + j], x + 24, 41 + i * 60);
      }
    });
    for (let i = 0; i < 48; i++) {
      c.strokeStyle = i % 4 === 0 ? "#f9f4e8" : color;
      c.lineWidth = 2;
      c.beginPath();
      c.arc(915, 128, 82, i * Math.PI / 24, (i + 0.6) * Math.PI / 24);
      c.stroke();
    }
    c.lineWidth = 8;
    c.beginPath();
    c.arc(915, 128, 58, -Math.PI / 2, 1.2 * Math.PI);
    c.stroke();
    c.fillText("NAV", 915, 136);
  });
  decal(unit, keys, 0, y, z, 1.45, 0.36).rotation.x = -Math.PI / 2;
  m.pool(unit, accent, 0.16, 0, y + 0.01, z, 1.83, 0.55).rotation.x = -Math.PI / 2;
}
