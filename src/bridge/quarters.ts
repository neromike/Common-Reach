import * as T from "three";
import { hallway } from "./cabins";
import { amber, carpet, ceiling, cream, cyan, graphite, ivory, light, pearl, silver, slate, teal } from "./finishes";
import { aisle } from "./garden";
import { decal, group, Model, texture } from "./model";
import { plant } from "./portable";
import { cabinDoorZ } from "./residential";
import type { Prop, RoomPlan } from "./room";

const marine = 0x374f70, woven = 0x516f91, apricot = 0xe4a672;
const covers = [0xc86d52, marine, teal, apricot, 0x865b71, cream, 0x7295ae];
const turn = Math.PI / 2;
const nightstand = { x: -1.76, z: -0.585, width: 0.8, depth: 0.725 };

function shadow(m: Model, parent: T.Group, x: number, z: number, w: number, d: number, opacity = 0.95) {
  m.pool(parent, 0, opacity, x, 0.013, z, w * 2, d * 2).rotation.x = -turn;
}

// A stitched contour map woven into the coverlet.
function coverlet() {
  return texture(768, 1024, c => {
    c.fillStyle = "#315470";
    c.fillRect(0, 0, 768, 1024);
    c.lineWidth = 1.6;
    for (let j = -5; j < 44; j++) {
      c.strokeStyle = j % 4 ? "#82bbc570" : "#c5ddd79c";
      c.beginPath();
      for (let i = 0; i <= 768; i += 4) {
        const ridge = 69 * Math.sin(i / 126 + j / 9) + 24 * Math.sin(i / 41 - j / 7);
        c.lineTo(i, 26 * j + ridge);
      }
      c.stroke();
    }
    for (const y of [0, 960]) {
      c.fillStyle = "#243e56"; c.fillRect(0, y, 768, 64);
      c.fillStyle = "#d4e4eb"; c.fillRect(0, y + 28, 768, 6);
    }
    c.fillStyle = "#101c311c";
    for (let y = 0; y < 1024; y += 3) c.fillRect(0, y, 768, 1);
    c.fillStyle = "#fff2cf17";
    for (let x = 0; x < 768; x += 4) c.fillRect(x, 0, 1, 1024);
  });
}

function viewport(m: Model) {
  const wall = group(m.root, 0, 1.88, -1.43);
  // An actual opening, so both the thick reveal and sky read correctly
  // when standing right at the sill and looking along it.
  function outline(w: number, h: number, r: number) {
    const path = new T.Shape();
    path.moveTo(-w + r, -h);
    path.lineTo(w - r, -h); path.quadraticCurveTo(w, -h, w, -h + r);
    path.lineTo(w, h - r); path.quadraticCurveTo(w, h, w - r, h);
    path.lineTo(-w + r, h); path.quadraticCurveTo(-w, h, -w, h - r);
    path.lineTo(-w, -h + r); path.quadraticCurveTo(-w, -h, -w + r, -h);
    return path;
  }
  const frame = outline(5.6, 1.95, 0);
  frame.holes.push(outline(2.97, 1.65, 0.92));
  m.part(wall, pearl, 0, 0, 0, new T.ExtrudeGeometry(frame, { depth: 0.18, bevelEnabled: false }));
  for (const [pad, color] of [[0.15, silver], [0.1, ivory], [0.05, slate], [0, graphite]]) {
    const rim = outline(2.84 + pad, 1.52 + pad, 0.79 + pad);
    rim.holes.push(outline(2.77 + pad, 1.45 + pad, 0.72 + pad));
    m.part(wall, color, 0, 0, -0.05, new T.ExtrudeGeometry(rim, {
      depth: 0.28 - pad * 0.28, bevelSize: 0.009, bevelThickness: 0.01, bevelSegments: 2,
    }));
  }
  m.box(wall, ivory, 0, -1.51, 0.23, 4.75, 0.1, 0.42, 0.045);
  m.strip(wall, light, 0, -1.58, 0.34, 4.53, 0.024, 0.021);
  for (const s of [-1, 1]) {
    const mullion = group(wall, s * 3.013, 0, 0.17);
    m.box(mullion, ivory, 0, 0, 0, 0.227, 3.57, 0.211, 0.1);
    m.box(mullion, slate, 0, 0.117, 0.103, 0.087, 1.819, 0.022, 0.01);
    m.strip(mullion, light, 0, 0.117, 0.116, 0.027, 1.72, 0.007);
  }
}

function shell(m: Model) {
  carpet(m, 0, 4.325, 10.92, 11.35, "cabin");
  aisle(m, 1.4, 8.5);
  ceiling(m, 0, 4.38, 11, 11.5, 3.65);
  for (const s of [-1, 1]) {
    const side = group(m.root, s * 5.4, 0, 4.38);
    side.rotation.y = -s * turn;
    m.box(side, silver, 0, 1.8, -0.1, 11.55, 3.75, 0.2);
    for (let i = -2; i <= 2; i++) {
      m.box(side, ivory, i * 2.264, 2.148, 0.006, 2.25, 2.406, 0.084, 0.041);
      m.box(side, pearl, i * 2.264, 0.556, 0.012, 2.25, 0.726, 0.118, 0.058);
    }
    m.box(side, graphite, 0, 0.094, 0.031, 11.32, 0.188, 0.099);
    m.strip(side, light, 0, 0.157, 0.084, 11.32, 0.015, 0.016);
    m.box(side, cream, 0, 3.412, 0.118, 11.32, 0.496, 0.27, 0.13);
    m.pool(side, light, 0.18, 0, 3.124, 0.066, 18, 1.7);
  }
  viewport(m);
}

function succulent(id: string, x: number, base: number, z: number): Prop {
  return { id: "quarters-plant-" + id, item: "plant", name: "Potted succulent",
    description: "A cutting from the ship’s nursery. Each new leaf opens in the center of the rosette.",
    x, y: base + 0.22, z, width: 0.42, height: 0.44, depth: 0.42 };
}

// Both lamps use an open annular diffuser. Keep the diffuser outside the
// static mesh batch so the light can follow the cabin setting.
function ringLight(m: Model, x: number, z: number, base: number, height: number) {
  const lamp = group(m.root, x, base, z);
  lamp.rotation.y = Math.atan2(-x, 4 - z);
  m.part(lamp, graphite, 0, 0.031, 0, new T.CylinderGeometry(0.176, 0.194, 0.062, 32));
  m.part(lamp, ivory, 0, 0.075, 0, new T.CylinderGeometry(0.084, 0.176, 0.028, 32));
  m.box(lamp, silver, 0, (height - 0.14) / 2, 0, 0.086, height - 0.25, 0.063, 0.03);
  m.part(lamp, graphite, 0, height, 0, new T.TorusGeometry(0.239, 0.039, 10, 55));
  const diffuser = new T.Mesh(new T.TorusGeometry(0.201, 0.026, 10, 55), new T.MeshBasicMaterial());
  diffuser.position.y = height;
  lamp.add(diffuser);
  const glow = m.pool(lamp, light, 0.21, 0, height, 0.061, 1.2, 1.2);
  const bulb = new T.PointLight(light, 0.81, 3.6);
  bulb.position.y = height;
  lamp.add(bulb);
  return (warm: boolean) => {
    const tint = warm ? amber : light;
    bulb.intensity = warm ? 3.8 : 0.81;
    bulb.color.setHex(tint);
    diffuser.material.color.setHex(warm ? 0xffcb7f : light);
    glow.material.color.setHex(tint);
    glow.material.opacity = warm ? 0.55 : 0.21;
  };
}

function bed(m: Model) {
  const b = group(m.root, -3.55, 0, -0.61);
  shadow(m, b, 0, 1.38, 2.9, 3.7);
  m.box(b, graphite, 0, 0.21, 1.37, 2.17, 0.42, 2.66, 0.084);
  m.box(b, ivory, 0, 0.455, 1.37, 2.47, 0.19, 2.98, 0.082);
  m.strip(b, light, 0, 0.348, 2.718, 2.04, 0.017, 0.026);
  m.pool(b, light, 0.24, 0, 0.015, 2.955, 3.4, 1.31).rotation.x = -turn;
  m.box(b, cream, 0, 0.664, 1.37, 2.25, 0.26, 2.81, 0.125);
  m.box(b, silver, 0, 0.96, -0.21, 2.61, 1.43, 0.23, 0.114);
  for (let i = -3; i <= 3; i++) m.box(b, marine, 0.344 * i, 1.14, -0.085, 0.34, 0.92, 0.2, 0.1);
  for (const s of [-1, 1]) {
    const pillow = group(b, s * 0.532, 1.009, 0.26);
    pillow.rotation.set(-0.56, -0.1 * s, 0.069 * s);
    m.box(pillow, cream, 0, 0, 0, 1.06, 0.64, 0.305, 0.151);
    m.box(pillow, pearl, 0, 0, 0, 1.071, 0.653, 0.03, 0.014);
  }
  const cushion = group(b, 0.085, 1.026, 0.586);
  cushion.rotation.x = -0.33;
  m.box(cushion, apricot, 0, 0, 0, 0.86, 0.43, 0.29, 0.14);
  for (const x of [-0.26, -0.22, 0.22, 0.26]) m.box(cushion, cream, x, 0, 0.145, 0.018, 0.25, 0.01);
  // Fold the sides down over the mattress. Low-amplitude ripples in the
  // mesh catch raking light at the stitched boundaries of the squares.
  const cloth = new T.PlaneGeometry(3.18, 2.62, 72, 80);
  const points = cloth.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const u = points.getX(i), v = 1.31 - points.getY(i);
    const seam = Math.abs(Math.sin((u + 1.59) * Math.PI * 6 / 3.18) * Math.sin(v * Math.PI * 8 / 2.62));
    const edge = Math.max(0, Math.abs(u) - 1.1), foot = Math.max(0, v - 2.01);
    const curl = (t: number) => t - 0.095 * (1 - Math.exp(-t * 10));
    points.setXYZ(i, u - Math.sign(u) * curl(edge), 0.94 - Math.max(curl(edge), curl(foot)) +
      0.025 * seam + 0.014 * Math.sin(u * 13 + v * 6), 0.717 + v - curl(foot));
  }
  cloth.computeVertexNormals();
  b.add(new T.Mesh(cloth, new T.MeshLambertMaterial({ map: coverlet(), side: T.DoubleSide })));
  m.box(b, woven, 0, 0.88, 0.774, 2.35, 0.22, 0.29, 0.107);
  m.box(b, cream, 0, 0.978, 0.78, 2.17, 0.031, 0.18, 0.015);
  const stand = group(m.root, nightstand.x, 0, nightstand.z);
  shadow(m, stand, 0, 0, 0.92, 0.88);
  m.box(stand, graphite, 0, 0.34, 0, 0.735, 0.68, 0.64, 0.05);
  m.box(stand, ivory, 0, 0.72, 0, 0.8, 0.105, 0.725, 0.05);
  for (const y of [0.23, 0.51]) {
    m.box(stand, ivory, 0, y, 0.33, 0.687, 0.26, 0.038, 0.016);
    m.box(stand, slate, 0, y + 0.058, 0.356, 0.19, 0.027, 0.014, 0.007);
  }
  // Someone kicked these off in a hurry.
  for (const s of [-1, 1]) {
    const shoe = group(b, 1.5 + s * 0.107, 0.032, 1.72 + s * 0.064);
    shoe.rotation.y = -0.39 + s * 0.22;
    m.pool(shoe, 0, 0.7, 0, -0.02, 0, 0.43, 0.74).rotation.x = -turn;
    m.box(shoe, graphite, 0, 0, 0, 0.144, 0.064, 0.36, 0.032);
    m.box(shoe, woven, 0, 0.039, -0.083, 0.15, 0.102, 0.21, 0.05);
    m.box(shoe, cream, 0, 0.052, -0.004, 0.148, 0.092, 0.041, 0.019);
  }
}

// A landscape print from home. The postcard pinned above the desk depicts
// the same stretch of water later in the evening.
function print(m: Model, parent: T.Group, x: number, y: number, z: number, width: number, night = false) {
  const canvas = texture(768, 512, c => {
    const sky = c.createLinearGradient(0, 0, 0, 384);
    sky.addColorStop(0, night ? "#244377" : "#ef854e");
    sky.addColorStop(1, night ? "#d1a6ad" : "#ffda95");
    c.fillStyle = sky; c.fillRect(0, 0, 768, 512);
    c.fillStyle = "#fff5c8";
    c.beginPath(); c.arc(490, night ? 115 : 219, night ? 45 : 109, 0, Math.PI * 2); c.fill();
    for (const [height, col] of [[225, "#ce6854"], [263, "#a05054"], [301, "#664155"], [334, "#273749"]] as const) {
      c.fillStyle = col;
      c.beginPath(); c.moveTo(0, 512);
      for (let i = 0; i <= 768; i += 12) {
        const h = 0.1 + Math.abs(i - 480) / 390;
        c.lineTo(i, height + h * (53 * Math.sin(i * 0.023 + height) + 11 * Math.sin(i * 0.07) - 56));
      }
      c.lineTo(768, 512); c.fill();
    }
    c.fillStyle = "#337177"; c.fillRect(0, 358, 768, 154);
    for (let i = 0; i < 210; i++) {
      const u = i * 127 % 768;
      c.fillStyle = Math.abs(u - 463) < 65 ? "#ffdd9abe" : "#ffa98765";
      c.fillRect(u, 358 + (i * 47) % 154, 12 + i % 32, 2);
    }
  });
  m.box(parent, graphite, x, y, z, width * 1.13, width * 0.793, 0.063, 0.025);
  m.box(parent, cream, x, y, z + 0.028, width * 1.08, width * 0.743, 0.016);
  decal(parent, canvas, x, y, z + 0.038, width, width * 2 / 3);
}

function desk(m: Model, objects: Prop[]) {
  const d = group(m.root, 3.4, 0, 0.15);
  d.rotation.y = -0.22;
  shadow(m, d, 0, 0, 2.9, 1.6, 0.61);
  const ledge = group(m.root, 4.038, 2.52, -1.035);
  m.box(ledge, ivory, 0, 0, 0, 1.797, 0.091, 0.448, 0.038);
  m.strip(ledge, light, 0, -0.052, 0.098, 1.636, 0.02, 0.042);
  m.pool(ledge, light, 0.33, 0, -0.096, -0.21, 2.88, 1.36);
  objects.push(succulent("ledge", ledge.position.x + 0.53, 2.566, ledge.position.z + 0.042));
  for (let i = 0; i < 8; i++) {
    const h = 0.367 + Math.cos(i * 34) * 0.05;
    m.box(ledge, covers[i % covers.length], i * 0.078 - 0.701, h / 2 + 0.046, 0, 0.075, h, 0.262);
  }
  m.box(d, graphite, 0, 0.757, 0, 2.67, 0.115, 1.05, 0.057);
  m.box(d, ivory, 0, 0.832, 0, 2.69, 0.06, 1.063, 0.029);
  for (const s of [-1, 1]) {
    m.box(d, silver, s * 1.062, 0.373, 0, 0.433, 0.74, 0.84, 0.055);
    for (let i = 0; i < 3; i++) {
      m.box(d, ivory, s * 1.062, 0.195 + i * 0.2, 0.425, 0.42, 0.19, 0.051, 0.024);
      m.box(d, slate, s * 1.062, 0.238 + i * 0.2, 0.451, 0.16, 0.024, 0.012);
    }
  }
  const screen = group(d, -0.126, 1.39, -0.171);
  screen.rotation.x = -0.14;
  m.box(screen, graphite, 0, 0, 0, 1.084, 0.73, 0.089, 0.044);
  const inbox = texture(640, 400, c => {
    c.fillStyle = "#0d2531"; c.fillRect(0, 0, 640, 400);
    c.fillStyle = "#ffb871"; c.font = "bold 25px monospace"; c.fillText("M E R I D I A N    /    0 3", 42, 62);
    c.fillStyle = "#ffffff"; c.font = "49px sans-serif"; c.fillText("Messages", 41, 136);
    c.strokeStyle = "#8ceace"; c.lineWidth = 6;
    c.strokeRect(495, 72, 99, 65);
    c.beginPath(); c.moveTo(495, 72); c.lineTo(544, 109); c.lineTo(594, 72); c.stroke();
    for (const y of [206, 272, 338]) {
      c.fillStyle = "#86d7bf"; c.fillRect(46, y, 18, 18);
      c.fillRect(88, y, 216, 8);
      c.fillStyle = "#437c82"; c.fillRect(88, y + 16, y * 1.24, 6);
      c.fillRect(527, y, 66, 8);
    }
  });
  decal(screen, inbox, 0, 0, 0.046, 1, 0.625);
  m.box(d, graphite, -0.126, 1.02, -0.27, 0.128, 0.305, 0.09);
  m.box(d, graphite, -0.126, 0.88, -0.24, 0.484, 0.036, 0.26, 0.018);
  m.box(d, marine, -0.066, 0.871, 0.236, 1.26, 0.016, 0.473);
  m.box(d, graphite, -0.126, 0.902, 0.216, 0.689, 0.041, 0.268, 0.019);
  for (let i = 0; i < 12; i++) {
    for (let j = 0; j < 4; j++) m.box(d, pearl, -0.413 + i * 0.052, 0.926, 0.132 + j * 0.052, 0.048, 0.01, 0.046);
  }
  // A small, slightly tilted silver model of an inhabited world.
  const model = group(d, -0.957, 1.178, -0.125);
  m.part(model, graphite, 0, -0.285, 0, new T.CylinderGeometry(0.122, 0.161, 0.062, 20));
  m.part(model, silver, 0, -0.214, 0, new T.CylinderGeometry(0.018, 0.027, 0.1, 12));
  m.part(model, 0x4495b8, 0, 0, 0, new T.SphereGeometry(0.166, 24, 16));
  m.part(model, silver, 0, 0, 0, new T.TorusGeometry(0.216, 0.013, 6, 36)).rotation.y = 0.55;
  m.part(model, cream, 0, 0, 0, new T.TorusGeometry(0.168, 0.009, 6, 32)).rotation.set(1.52, 0.37, 0);
  const photo = group(d, 0.858, 1.018, -0.178);
  photo.rotation.set(-0.22, -0.48, 0);
  print(m, photo, 0, 0, 0, 0.4, true);
  const chair = group(m.root, 3.04, 0, 1.34);
  chair.rotation.y = -0.51;
  shadow(m, chair, 0, 0, 1.32, 1.25, 0.62);
  m.part(chair, graphite, 0, 0.043, 0, new T.CylinderGeometry(0.254, 0.319, 0.086, 32));
  m.part(chair, silver, 0, 0.232, 0, new T.CylinderGeometry(0.095, 0.091, 0.306, 24));
  m.box(chair, silver, 0, 0.385, 0, 0.79, 0.108, 0.722, 0.053);
  m.box(chair, woven, 0, 0.473, 0, 0.81, 0.164, 0.733, 0.081);
  const back = group(chair, 0, 0.826, 0.323);
  back.rotation.x = 0.13;
  m.box(back, ivory, 0, 0, 0.046, 0.799, 0.817, 0.142, 0.07);
  m.box(back, marine, 0, 0.046, -0.051, 0.756, 0.659, 0.15, 0.074);
  m.box(back, slate, 0, 0.193, 0.119, 0.34, 0.067, 0.019, 0.009);
  m.strip(back, cyan, 0, 0.193, 0.132, 0.208, 0.013, 0.004);

  // Convert desk accessories from their angled work surface to room coordinates.
  const onDesk = (x: number, z: number) => {
    const v = d.localToWorld(new T.Vector3(x, 0, z));
    return { x: v.x, z: v.z, angle: d.rotation.y };
  };
  objects.push(
    { id: "quarters-desk", action: "messages", name: "Writing desk", description: "A soft blue mat muffles the keyboard. A single cable runs through the back of the desk to the message terminal.",
      ...onDesk(0, 0), y: 0.431, width: 2.69, height: 0.862, depth: 1.063 },
    { id: "quarters-chair", seat: d.rotation.y, angle: chair.rotation.y, name: "Desk chair", description: "The chair turns on a single post. The blue light on the back makes it easy to find in low light.",
      x: chair.position.x, y: 0.62, z: chair.position.z, width: 0.81, height: 1.24, depth: 0.854 },
    { id: "quarters-mug", item: "mug", name: "Tea mug", description: "The glaze is still warm. You can smell citrus peel in the tea.",
      ...onDesk(0.757, 0.275), y: 0.942, width: 0.18, height: 0.16, depth: 0.15 },
    { id: "quarters-globe", name: "Desktop globe", description: "A silver hoop follows the tilted axis of a blue world. Its equator is a finer band of pale enamel.",
      ...onDesk(-0.957, -0.125), y: 1.135, width: 0.446, height: 0.547, depth: 0.367 },
    { id: "quarters-postcard", name: "Postcard from home", description: "The same mountains as the print above the bed, a few hours later. The last sunlight has left the water.",
      ...onDesk(0.858, -0.178), angle: d.rotation.y + photo.rotation.y, y: 1.018, width: 0.454, height: 0.32, depth: 0.125 },
    { id: "quarters-reference", name: "Reference shelf", description: "The jackets are sun-bleached on one edge. These books have spent a long time next to a window.",
      x: 3.61, y: 2.75, z: -1.035, width: 0.627, height: 0.397, depth: 0.263 },
  );
}

function library(m: Model, objects: Prop[]) {
  const shelf = group(m.root, 4.98, 0, 4.15);
  shelf.rotation.y = -turn;
  shadow(m, shelf, 0, 0, 3.5, 1.19);
  m.box(shelf, slate, 0, 1.43, -0.183, 3.47, 2.86, 0.147, 0.065);
  for (const i of [-1, 0, 1]) {
    const x = 1.1 * i;
    m.box(shelf, graphite, x, 0.33, 0, 1.13, 0.66, 0.56);
    m.box(shelf, ivory, x, 0.34, 0.294, 1.083, 0.55, 0.05, 0.022);
    m.box(shelf, slate, x, 0.485, 0.323, 0.24, 0.028, 0.012);
    for (let row = 0; row < 4; row++) {
      const y = 0.725 + row * 0.528;
      if (row === 1 && i === 0) {
        // A small silver and enamel model of the world outside the window.
        const globe = group(shelf, 0, y + 0.255, 0.114);
        m.part(globe, teal, 0, 0, 0, new T.SphereGeometry(0.163, 24, 16));
        m.part(globe, silver, 0, 0, 0, new T.CylinderGeometry(0.32, 0.32, 0.014, 42)).rotation.z = 0.39;
        m.part(globe, graphite, 0, -0.213, 0, new T.CylinderGeometry(0.05, 0.112, 0.091, 16));
      } else if ((i + row) % 4 === 2) {
        objects.push(succulent("shelf-" + (i + 1), shelf.position.x - 0.139, y + 0.001, shelf.position.z + x));
      } else {
        for (let j = 0; j < 12; j++) {
          const n = j * 3 + row * 2 + i + 1;
          const h = 0.278 + 0.034 * (n % 5) + Math.sin(j * 17) * 0.027;
          const u = x - 0.427 + j * 0.077;
          m.box(shelf, covers[n % covers.length], u, y + h / 2, 0.076, 0.074, h, 0.325);
          m.box(shelf, cream, u, y + h - 0.083, 0.239, 0.05, 0.014, 0.005);
        }
      }
    }
  }
  for (let j = 0; j < 5; j++) {
    m.box(shelf, ivory, 0, 0.687 + j * 0.528, 0.096, 3.492, 0.077, 0.583, 0.033);
    m.strip(shelf, light, 0, 0.645 + j * 0.528, 0.303, 3.35, 0.014, 0.027);
  }
  for (const i of [-1.5, -0.5, 0.5, 1.5]) m.box(shelf, silver, i * 1.1, 1.417, 0.028, 0.094, 2.82, 0.55, 0.044);
}

// The outer panel on each rail stays fixed. Its partner slides across it,
// exposing the hanging space and folded clothes on the shelf below.
function wardrobe(m: Model, closet: T.Group, side: number) {
  const unit = group(closet, side * 0.866, 0, 0);
  m.box(unit, slate, 0, 1.444, -0.411, 1.732, 2.888, 0.112);
  for (const x of [-0.845, 0.845]) m.box(unit, graphite, x, 1.444, 0, 0.042, 2.888, 0.876);
  for (const y of [0.08, 0.807, 2.826]) {
    m.box(unit, graphite, 0, y, -0.033, 1.727, 0.115, 0.779);
  }
  m.strip(unit, light, 0, 2.758, 0.117, 1.582, 0.025, 0.118);
  m.box(unit, silver, 0, 2.581, -0.104, 1.657, 0.028, 0.028);
  for (let i = 0; i < 3; i++) {
    const x = -side * (0.291 + i * 0.185);
    const color = covers[i + (side < 0 ? 1 : 3)];
    const shirt = group(unit, x, 1.752, -0.107);
    shirt.rotation.y = 0.278;
    m.box(shirt, silver, 0, 0.726, 0, 0.017, 0.209, 0.018);
    m.box(shirt, color, 0, 0, 0, 0.124, 1.339, 0.418, 0.061);
    m.box(shirt, color, 0, 0.276, 0, 0.134, 0.618, 0.56, 0.064);
    m.box(shirt, cream, 0, 0.652, 0, 0.127, 0.086, 0.222, 0.039);
    m.box(shirt, apricot, 0, 0.111, 0.282, 0.116, 0.022, 0.014);
    m.box(unit, color, -side * 0.487, 0.21 + 0.133 * i, -0.009, 0.51, 0.132, 0.511, 0.059);
  }

  const panel = new Model();
  const leaf = 0.415 * side;
  m.box(unit, ivory, leaf, 1.439, 0.347, 0.825, 2.614, 0.075, 0.035);
  m.box(unit, pearl, leaf, 2.222, 0.389, 0.723, 0.885, 0.024, 0.01);
  panel.box(panel.root, ivory, 0, 1.439, 0, 0.832, 2.614, 0.088, 0.039);
  panel.box(panel.root, pearl, 0, 2.222, 0.054, 0.723, 0.885, 0.024, 0.01);
  const latch = group(panel.root, side * 0.247, 1.345, 0.054);
  panel.box(latch, graphite, 0, 0, 0, 0.131, 0.51, 0.032, 0.016);
  panel.box(latch, silver, 0, -0.056, 0.03, 0.035, 0.26, 0.058, 0.016);
  panel.strip(latch, cyan, 0, 0.151, 0.018, 0.039, 0.039, 0.009);
  for (const y of [0.391, 0.441, 0.491]) panel.box(panel.root, slate, 0, y, 0.046, 0.411, 0.026, 0.01);
  const sliding = panel.bake();
  sliding.position.set(-leaf, 0, 0.466);
  unit.add(sliding);
  return (open: number) => { sliding.position.x = leaf * (2 * open - 1); };
}

function dresserDrawers(m: Model, dresser: T.Group) {
  m.box(dresser, slate, 0, 0.334, 0, 2.71, 0.668, 0.69, 0.065);
  m.box(dresser, slate, 0, 0.832, -0.307, 2.71, 0.344, 0.075);
  m.box(dresser, ivory, 0, 1.053, 0, 2.845, 0.106, 0.788, 0.05);
  for (const x of [-1.327, 0, 1.327]) {
    m.box(dresser, slate, x, 0.831, 0, 0.051, 0.356, 0.665);
  }
  const top = new Model();
  for (const x of [-0.658, 0.658]) {
    for (const y of [0.236, 0.52, 0.804]) {
      const batch = y > 0.7 ? top : m;
      const parent = batch === top ? top.root : dresser;
      batch.box(parent, ivory, x, y, 0.345, 1.294, 0.265, 0.064, 0.031);
      batch.box(parent, slate, x, y + 0.049, 0.379, 0.31, 0.031, 0.013);
    }
    top.box(top.root, graphite, x, 0.694, 0.044, 1.239, 0.037, 0.557);
    top.box(top.root, silver, x, 0.798, -0.231, 1.239, 0.229, 0.031);
    for (const s of [-1, 1]) top.box(top.root, silver, x + 0.61 * s, 0.8, 0.044, 0.03, 0.226, 0.559);
    top.box(top.root, woven, x, 0.719, 0.053, 1.18, 0.018, 0.513);
    top.box(top.root, apricot, x - 0.368, 0.769, 0.116, 0.356, 0.089, 0.289, 0.044);
  }
  const drawers = top.bake();
  dresser.add(drawers);
  return (open: number) => { drawers.position.z = 0.452 * open; };
}

function aft(m: Model) {
  const closet = group(m.root, -4.76, 0, 7.62);
  closet.rotation.y = turn;
  shadow(m, closet, 0, 0, 3.8, 1.72);
  const left = wardrobe(m, closet, -1), right = wardrobe(m, closet, 1);
  const dresser = group(m.root, -4.91, 0, 3.95);
  dresser.rotation.y = turn;
  shadow(m, dresser, 0, 0, 2.8, 1.25);
  const drawers = dresserDrawers(m, dresser);
  const chart = texture(896, 512, c => {
    c.fillStyle = "#153345"; c.fillRect(0, 0, 896, 512);
    c.strokeStyle = "#fece81"; c.lineWidth = 3; c.strokeRect(10, 10, 876, 492);
    for (const x of [237, 659]) {
      c.save();
      c.translate(x, 256);
      c.strokeStyle = "#e6be7b"; c.lineWidth = 2;
      c.beginPath(); c.arc(0, 0, 202, 0, 2 * Math.PI); c.stroke();
      c.strokeStyle = "#68baba89"; c.lineWidth = 1;
      for (let r = 40; r <= 200; r += 40) {
        c.beginPath(); c.arc(0, 0, r, 0, 2 * Math.PI); c.stroke();
      }
      for (let i = 0; i < 12; i++) {
        c.beginPath(); c.moveTo(0, -200); c.lineTo(0, 200); c.stroke();
        c.rotate(Math.PI / 12);
      }
      for (let i = 0; i < 410; i++) {
        c.rotate(x * 0.021 + Math.sin(i * 25));
        c.fillStyle = i % 8 ? "#f7ece1" : "#ffc06e";
        const r = (i * 107 % 194);
        c.beginPath(); c.arc(0, r, i % 8 ? 1.33 : 3.64, 0, Math.PI * 2); c.fill();
      }
      c.restore();
    }
  });
  m.box(dresser, graphite, 0, 2.24, -0.426, 2.519, 1.481, 0.085, 0.038);
  decal(dresser, chart, 0, 2.24, -0.382, 2.374, 1.357);
  for (let i = 0; i < 4; i++) {
    const book = group(dresser, 0.812, 1.143 + i * 0.071, 0.032);
    book.rotation.y = Math.sin(i * 7.1) * 0.43;
    m.box(book, covers[i], 0, 0, 0, 0.32, 0.071, 0.44);
    m.box(book, cream, 0.01, 0, 0, 0.307, 0.051, 0.443);
  }
  const chair = group(m.root, 3.05, 0, 7.33);
  chair.rotation.y = -2.43;
  shadow(m, chair, 0, 0, 1.92, 1.58);
  m.box(chair, graphite, 0, 0.212, 0, 1.41, 0.417, 1.165, 0.107);
  m.box(chair, woven, 0, 0.475, 0.076, 1.334, 0.279, 1.121, 0.135);
  m.box(chair, marine, 0, 0.851, -0.511, 1.598, 1.2, 0.345, 0.17).rotation.x = -0.239;
  for (const s of [-1, 1]) m.box(chair, marine, s * 0.702, 0.605, 0, 0.238, 0.648, 1.291, 0.106);
  m.box(chair, apricot, 0.227, 0.894, -0.14, 0.676, 0.648, 0.28, 0.136).rotation.set(-0.3, -0.18, 0.34);
  plant(m, m.root, 4.56, 0, 8.86, 2.11);
  return { "quarters-locker": left, "quarters-locker-2": right, "quarters-dresser": drawers };
}

function privateCabin(m: Model) {
  const objects: Prop[] = [
    { id: "quarters-bed", name: "Berth", description: "The quilt follows the contours of a mountain range. A few ridges have flattened where you usually sleep.",
      x: -3.55, y: 0.49, z: 0.71, width: 2.53, height: 0.98, depth: 3.22 },
    { id: "quarters-pillows", name: "Pillows", description: "Two pale pillows prop up a striped cushion. The piping along one edge has been stitched back by hand.",
      x: -3.55, y: 1.139, z: -0.364, width: 2.11, height: 0.42, depth: 0.96 },
    { id: "quarters-print", name: "Sunset print", description: "A low sun lays a gold path across the water. The postcard on your desk shows this same stretch of coast after dark.",
      x: -3.944, y: 2.36, z: -1.21, width: 1.778, height: 1.245, depth: 0.078 },
    { id: "quarters-stand", name: "Nightstand", description: "The drawer pulls sit flush with the front. A tiny catch holds each drawer shut when the ship changes course.",
      ...nightstand, y: 0.387, height: 0.773 },
    { id: "quarters-lamp", action: "lights", name: "Bedside lamp", description: "This ring and the one above the reading chair share a dimmer. A warm setting keeps the light off the viewport.",
      x: nightstand.x, y: 1.198, z: nightstand.z, width: 0.553, height: 0.851, depth: 0.41 },
    { id: "quarters-shoes", name: "Deck shoes", description: "One shoe landed a little farther from the bed. Pale streaks on the soles show where you scuffed a threshold.",
      x: -2.05, y: 0.065, z: 1.11, width: 0.42, height: 0.13, depth: 0.48, angle: -0.39 },
    { id: "quarters-window", name: "Viewport", description: "The thick rim cuts down reflections. You can follow the bright arc of the rings almost to the edge of the glass.",
      x: 0, y: 1.88, z: -1.31, width: 5.63, height: 2.92, depth: 0.116 },
    { id: "quarters-window-pot", name: "Window planter", description: "The strongest leaves point toward the viewport. The pot sits in a shallow socket in the deck.",
      x: 1.98, y: 0.58, z: -0.645, width: 0.777, height: 1.16, depth: 0.777 },
    { id: "quarters-shelves", action: "records", name: "Personal records", description: "A row of slim volumes for each survey. The index on the shelf brings up your reports, notes and saved measurements.",
      x: 5.015, y: 1.43, z: 4.15, width: 3.492, height: 2.86, depth: 0.53, angle: -turn },
    { id: "quarters-caelus", name: "Enamel model of Caelus", description: "The silversmith fitted a single tilted disc around the globe. Up close, fine grooves divide the rings.",
      x: 4.866, y: 1.484, z: 4.15, width: 0.637, height: 0.446, depth: 0.637, action: "records" },
    { id: "quarters-locker", name: "Left wardrobe", storage: true, description: "A sliding panel covers spare uniforms and a shelf of folded shirts.",
      x: -4.76, y: 1.446, z: 8.486, width: 1.05, height: 2.892, depth: 1.732 },
    { id: "quarters-locker-2", name: "Right wardrobe", storage: true, description: "A faint draft carries the smell of clean laundry through the vents.",
      x: -4.76, y: 1.446, z: 6.754, width: 1.05, height: 2.892, depth: 1.732 },
    { id: "quarters-dresser", name: "Dresser", storage: true, description: "The top drawers are shallow enough for gloves and folded scarves. The bottom pair take a whole set of duty clothes.",
      x: -4.91, y: 0.553, z: 3.95, width: 0.788, height: 1.106, depth: 2.845 },
    { id: "quarters-chart", name: "Star chart", description: "Two hemispheres of a familiar night sky. Gold dots mark the stars bright enough to steer by from the ground.",
      x: -5.336, y: 2.24, z: 3.95, width: 0.094, height: 1.481, depth: 2.519 },
    { id: "quarters-volumes", name: "Survey volumes", description: "Four heavy bindings, each a different color. Paper tabs stick out between the plates.",
      x: -4.878, y: 1.25, z: 3.138, width: 0.489, height: 0.286, depth: 0.41 },
    { id: "quarters-atlas", item: "book", name: "Field atlas", description: "A slim field edition of the survey atlas. The pages fall open at the rings of Caelus.",
      x: -4.789, y: 1.126, z: 3.935, width: 0.21, height: 0.04, depth: 0.28, angle: turn - 0.16 },
    succulent("dresser", -4.84, 1.106, 4.95),
    { id: "quarters-armchair", name: "Reading chair", description: "The seat has a deep hollow and a soft cushion. The lamp sits just behind your right shoulder.",
      x: 3.05, y: 0.726, z: 7.33, width: 1.65, height: 1.452, depth: 1.57, angle: -2.43, seat: Math.PI - 2.43 },
    { id: "quarters-reading-light", name: "Reading lamp", action: "lights", description: "The diffuser spreads a soft circle of light across the chair. Its color follows the bedside lamp.",
      x: 4.324, y: 0.98, z: 6.773, width: 0.54, height: 1.96, depth: 0.52 },
    { id: "quarters-corner-pot", name: "Corner planter", description: "The nursery’s oldest succulent in a deck-mounted pot. Its leaves curl outward in a broad spiral.",
      x: 4.56, y: 0.95, z: 8.86, width: 1.177, height: 1.9, depth: 1.177 },
  ];
  shell(m);
  bed(m);
  desk(m, objects);
  library(m, objects);
  const storage = aft(m);
  print(m, m.root, -3.944, 2.36, -1.21, 1.57);
  plant(m, m.root, 1.98, 0, -0.645, 1.29);
  const bedside = ringLight(m, nightstand.x, nightstand.z, 0.773, 0.572);
  const reading = ringLight(m, 4.324, 6.773, 0, 1.68);
  const downlights = [-1.93, 1.93].map(x => {
    const lamp = new T.PointLight(light, 8, 6.5);
    lamp.position.set(x, 3.241, 3.02);
    m.root.add(lamp);
    return lamp;
  });
  return {
    objects, storage,
    spots: [
      { id: "lights", x: nightstand.x, y: 1.68, z: nightstand.z },
      { id: "messages", x: 3.31, y: 1.82, z: 0.04 },
      { id: "records", x: 4.57, y: 1.72, z: 4.15 },
    ] satisfies RoomPlan["spots"],
    solids: [
      { x: -3.55, z: 0.71, width: 2.53, depth: 3.22 },
      nightstand,
      { x: 3.4, z: 0.15, width: 2.69, depth: 1.07, angle: -0.22 },
      { x: 3.04, z: 1.34, width: 0.81, depth: 0.854, angle: -0.51 },
      { x: 1.98, z: -0.645, width: 0.43, depth: 0.43 },
      { x: 4.98, z: 4.15, width: 0.776, depth: 3.492 },
      { x: -4.76, z: 7.62, width: 1.05, depth: 3.58 },
      // Keep room for the top drawers to slide out.
      { x: -4.709, z: 3.95, width: 1.19, depth: 2.845 },
      { x: 3.05, z: 7.33, width: 1.65, depth: 1.57, angle: -2.43 },
      { x: 4.324, z: 6.773, width: 0.48, depth: 0.48 },
      { x: 4.56, z: 8.86, width: 0.7, depth: 0.7 },
    ],
    setLight(warm: boolean) {
      bedside(warm);
      reading(warm);
      for (const lamp of downlights) lamp.intensity = warm ? 0.74 : 8;
    },
  };
}

export function quarters(m: Model): RoomPlan {
  // Keep the furniture, props and hit boxes in the same cabin-local frame.
  const model = new Model();
  const cabin = privateCabin(model);
  const room = model.bake();
  room.position.z = cabinDoorZ - 10;
  m.root.add(room);
  const shift = <T extends { z: number }>(p: T) => ({ ...p, z: p.z + room.position.z });
  const objects = cabin.objects.map(shift);
  const hall = hallway(m, objects);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const storage = Object.entries(cabin.storage).map(([id, move]) => ({ id, move, open: false, fraction: 0 }));
  return {
    objects,
    spots: cabin.spots.map(shift),
    solids: cabin.solids.map(shift),
    setLight: cabin.setLight,
    residence: {
      get open() { return hall.open; },
      step(p, dt, imani) {
        let moving = hall.step(p, dt, imani);
        for (const part of storage) {
          if (part.fraction === Number(part.open)) continue;
          const delta = reduced.matches ? 1 : dt / 0.38;
          const f = T.MathUtils.clamp(part.fraction + (part.open ? delta : -delta), 0, 1);
          part.fraction = f;
          part.move(f * f * (3 - 2 * f));
          moving = true;
        }
        return moving;
      },
      setStorage(id, open) {
        const part = storage.find(s => s.id === id);
        if (part) part.open = open;
      },
    },
  };
}
