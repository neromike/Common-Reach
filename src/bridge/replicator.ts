import * as T from "three";
import { amber, cyan, graphite, ivory, light, pearl, silver, slate } from "./finishes";
import { decal, group, Model, texture } from "./model";
import { mealNames, type Meal } from "./room";

const ink = 0x0b1724, alloy = 0x324b61, gold = 0xd8a360;
const tau = 2 * Math.PI;

function readout(name: string) {
  return texture(1280, 240, c => {
    const panel = c.createLinearGradient(0, 0, 1280, 240);
    panel.addColorStop(0, "#103747");
    panel.addColorStop(0.58, "#071a2a");
    panel.addColorStop(1, "#123746");
    c.fillStyle = panel;
    c.fillRect(0, 0, 1280, 240);
    c.save();
    c.translate(133, 120);
    for (let j = 0; j < 3; j++) {
      c.beginPath();
      c.lineWidth = 8;
      c.strokeStyle = j === 0 ? "#ffc577" : "#80fff2";
      c.ellipse(0, 0, 75, 31, j * Math.PI / 3, 0, tau);
      c.stroke();
    }
    c.fillStyle = "white";
    c.beginPath(); c.arc(0, 0, 10, 0, tau); c.fill();
    c.restore();
    c.font = "bold 31px monospace";
    c.fillStyle = "#80fff2";
    c.fillText("G A L L E Y    /    0 4", 280, 71);
    c.fillStyle = "#fff8e8";
    c.font = "bold 78px sans-serif";
    c.fillText(name, 274, 166, 580);
    c.fillStyle = "#6297a8";
    c.fillRect(922, 48, 2, 144);
    c.fillStyle = "#ffc577";
    c.font = "bold 39px monospace";
    c.fillText("READY", 1000, 102);
    c.fillStyle = "#92ffed";
    for (let i = 0; i < 13; i++) c.fillRect(1002 + i * 16, 135, 10, 27);
  });
}

function emitter(m: Model, bay: T.Group, y: number, side: number) {
  const disk = group(bay, 0, y, 0.135);
  if (side < 0) disk.rotation.x = Math.PI;
  m.part(disk, alloy, 0, 0, 0, new T.CylinderGeometry(0.386, 0.433, 0.071, 64));
  m.part(disk, ink, 0, 0.042, 0, new T.CylinderGeometry(0.355, 0.37, 0.021, 64));
  for (const [r, width, color] of [[0.352, 0.006, light], [0.303, 0.004, cyan], [0.26, 0.012, cyan]]) {
    m.part(disk, color, 0, 0.054, 0, new T.RingGeometry(r - width, r, 64), true).rotation.x = -Math.PI / 2;
  }
  for (let i = 0; i < 48; i++) {
    const tick = group(disk, 0, 0, 0);
    tick.rotation.y = i * tau / 48;
    m.strip(tick, i % 4 ? 0x3296af : amber, 0, 0.055, 0.328, i % 4 ? 0.009 : 0.022, 0.003, 0.019);
  }
  m.pool(disk, cyan, 0.48, 0, 0.066, 0, 1.44, 1.44).rotation.x = -Math.PI / 2;
}

// A wall-mounted fabrication chamber. Keep only the light field and current
// serving separate from the static housing so the latter can be batched.
export function replicator(m: Model, bay: T.Group, serving: (meal: Meal) => T.Group) {
  m.pool(bay, 0, 0.81, 0, 0.016, -0.34, 4.51, 1.91).rotation.x = -Math.PI / 2;
  m.box(bay, graphite, 0, 1.494, -0.393, 2.245, 2.774, 0.331, 0.155);
  m.box(bay, ink, 0, 1.48, -0.268, 2.062, 2.567, 0.18, 0.084);
  m.box(bay, slate, 0, 0.61, -0.113, 1.84, 0.816, 0.461, 0.127);
  m.box(bay, ivory, 0, 0.595, 0.075, 1.404, 0.675, 0.174, 0.084);
  m.box(bay, graphite, 0, 0.55, 0.164, 1.241, 0.309, 0.03, 0.015);
  for (let j = -12; j <= 12; j++) {
    m.box(bay, alloy, j * 0.046, 0.55, 0.187, 0.019, 0.242, 0.025).rotation.z = -0.25;
  }
  m.strip(bay, amber, 0, 0.295, 0.163, 0.824, 0.012, 0.006);
  m.box(bay, graphite, 0, 2.36, -0.033, 1.88, 0.566, 0.902, 0.117);
  m.box(bay, pearl, 0, 2.635, -0.002, 1.936, 0.205, 0.804, 0.099);
  m.box(bay, gold, 0, 2.553, 0.398, 1.553, 0.02, 0.018);
  m.box(bay, ink, 0, 2.335, 0.412, 1.674, 0.374, 0.064, 0.03);
  m.box(bay, ivory, 0, 0.995, 0.105, 1.946, 0.173, 0.948, 0.084);
  m.box(bay, graphite, 0, 1.072, 0.105, 1.806, 0.066, 0.958, 0.032);
  m.strip(bay, cyan, 0, 1.031, 0.581, 1.462, 0.011, 0.009);
  for (const s of [-1, 1]) {
    const rail = group(bay, 0.93 * s, 1.604, 0.05);
    m.box(rail, graphite, 0, 0, 0, 0.311, 2.406, 0.598, 0.135);
    m.box(rail, ivory, 0.05 * s, 0, 0.031, 0.212, 2.357, 0.66, 0.102);
    m.box(rail, gold, -0.071 * s, 0, 0.291, 0.031, 1.853, 0.106, 0.015);
    m.strip(rail, light, -0.139 * s, 0, 0.299, 0.019, 1.314, 0.025);
    m.pool(rail, cyan, 0.31, -0.139 * s, 0, 0.33, 0.24, 2.34);
    m.box(rail, alloy, -0.247 * s, 0, -0.086, 0.227, 0.98, 0.271, 0.067);
    m.box(rail, ink, -0.247 * s, 0, 0.053, 0.147, 0.879, 0.033, 0.016);
    for (let i = -7; i <= 7; i++) {
      const y = i * 0.055;
      m.strip(rail, Math.abs(i) === 7 ? amber : cyan, -0.247 * s, y, 0.073, i % 3 ? 0.054 : 0.107, 0.012, 0.008);
    }
    for (const d of [-1, 1]) {
      const brace = group(rail, -0.303 * s, d * 0.428, 0.073);
      brace.rotation.z = d * s * 0.61;
      m.box(brace, silver, 0, 0, 0, 0.425, 0.114, 0.311, 0.038);
      m.box(brace, graphite, 0, 0, 0.149, 0.348, 0.077, 0.034, 0.016);
      m.strip(brace, amber, 0, 0, 0.167, 0.192, 0.011, 0.003);
      for (const end of [-1, 1]) {
        m.part(brace, gold, end * 0.133, 0, 0.17, new T.CylinderGeometry(0.015, 0.015, 0.016, 12))
          .rotation.x = Math.PI / 2;
      }
    }
  }
  emitter(m, bay, 1.102, 1);
  emitter(m, bay, 2.067, -1);
  m.part(bay, pearl, 0, 1.171, 0.135, new T.CylinderGeometry(0.217, 0.171, 0.028, 48));
  const lamp = new T.PointLight(0xfff1d6, 0.98, 1.7);
  lamp.position.set(0, 1.838, 0.451);
  bay.add(lamp);

  // A transparent rotating cylinder carries fine vertical light filaments
  // between the rings. The central opening leaves the dish easy to see.
  const map = texture(1024, 512, c => {
    const gradient = c.createLinearGradient(0, 0, 0, 512);
    for (const [f, a] of [[0, 1], [0.18, 0.34], [0.53, 0.09], [0.91, 0.47], [1, 1]]) {
      gradient.addColorStop(f, "rgba(85,228,255," + a + ")");
    }
    c.fillStyle = gradient;
    c.globalAlpha = 0.39;
    c.fillRect(0, 0, 1024, 512);
    c.globalAlpha = 1;
    for (let i = 0; i < 48; i++) c.fillRect(i * 1024 / 48, 0, i % 4 ? 1 : 3, 512);
    for (let i = 0; i < 167; i++) c.fillRect(i * 173 % 1024, i * 407 % 512, 3, 6);
  });
  const field = new T.Mesh(new T.CylinderGeometry(0.285, 0.285, 0.848, 48, 1, true),
    new T.MeshBasicMaterial({ map, transparent: true, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending }));
  field.position.set(0, 1.585, 0.135);
  bay.add(field);
  const scan = new T.Mesh(new T.TorusGeometry(0.294, 0.003, 6, 72),
    new T.MeshBasicMaterial({ color: cyan, transparent: true, opacity: 0.76, depthWrite: false }));
  scan.rotation.x = Math.PI / 2;
  scan.position.set(0, 1.64, 0.135);
  bay.add(scan);

  const settings = (Object.keys(mealNames) as Meal[]).map(meal => {
    const course = serving(meal);
    course.position.set(0, 1.185, 0.135);
    bay.add(course);
    const screen = decal(bay, readout(mealNames[meal]), 0, 2.335, 0.446, 1.599, 0.3);
    return { meal, course, screen };
  });
  return {
    setMeal(choice: Meal) {
      for (const { meal, course, screen } of settings) course.visible = screen.visible = meal === choice;
    },
    animate(time: number) {
      field.rotation.y = time * 0.00018;
      scan.position.y = 1.585 + Math.cos(time * 0.00173) * 0.343;
    },
  };
}
