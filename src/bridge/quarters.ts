import * as T from "three";
import { cream, floorMap, light, linen, oak, walnut } from "./interior";
import { decal, group, Model, texture } from "./model";
import type { RoomPlan } from "./room";

const pine = 0x215753, jade = 0x418b7e, rose = 0xbd5841, honey = 0xeea047;
const leather = 0x8d462c, ink = 0x35272a, brass = 0xefbd70;
const covers = [rose, 0x355461, jade, honey, 0x805169, cream, 0x6a9aaa];
const turn = Math.PI / 2;

function shadow(m: Model, parent: T.Group, x: number, z: number, w: number, d: number, opacity = 0.95) {
  m.pool(parent, 0, opacity, x, 0.013, z, w * 2, d * 2).rotation.x = -turn;
}

// A common star motif in two palettes, stitched in long rows for the rug
// and pieced into individual padded squares on the quilt.
function weave(quilt: boolean) {
  return texture(768, 1024, c => {
    const colors = quilt ? ["#27686a", "#367976", "#41887d", "#305966"] :
      ["#a54136", "#af493c", "#a94437", "#96392e"];
    c.fillStyle = colors[0];
    c.fillRect(0, 0, 768, 1024);
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 8; j++) {
        c.save();
        c.translate(64 + i * 128, 64 + j * 128);
        c.fillStyle = colors[(i * 3 + j * 5) % 4];
        c.fillRect(-64, -64, 128, 128);
        c.rotate(Math.PI / 4);
        c.strokeStyle = "#ffe2a43a";
        c.lineWidth = 2;
        c.strokeRect(-44, -44, 88, 88);
        c.fillStyle = (i + j) % 2 ? "#ffe4ac" : quilt ? "#82b5ac" : "#eeae65";
        const size = quilt ? 17 : 42;
        for (let k = 0; k < 4; k++) {
          c.beginPath(); c.moveTo(0, size); c.lineTo(-size / 4, 0); c.lineTo(size / 4, 0); c.fill();
          c.rotate(turn);
        }
        c.restore();
      }
    }
    if (!quilt) {
      for (const [inset, width, col] of [[28, 56, "#293f48"], [3, 5, "#e5b271"],
        [48, 5, "#efd49c"], [66, 13, "#e3985d"], [78, 5, "#f6cd87"]] as const) {
        c.strokeStyle = col; c.lineWidth = width;
        c.strokeRect(inset, inset, 768 - inset * 2, 1024 - inset * 2);
      }
      c.setLineDash([7, 13]); c.lineWidth = 15;
      c.strokeRect(25, 25, 718, 974);
    }
    c.fillStyle = "#1c0f1d17";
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
  m.part(wall, pine, 0, 0, 0, new T.ExtrudeGeometry(frame, { depth: 0.18, bevelEnabled: false }));
  for (const [pad, color] of [[0.15, walnut], [0.1, oak], [0.05, brass], [0, ink]]) {
    const rim = outline(2.84 + pad, 1.52 + pad, 0.79 + pad);
    rim.holes.push(outline(2.77 + pad, 1.45 + pad, 0.72 + pad));
    m.part(wall, color, 0, 0, -0.05, new T.ExtrudeGeometry(rim, {
      depth: 0.28 - pad * 0.28, bevelSize: 0.009, bevelThickness: 0.01, bevelSegments: 2,
    }), color === brass);
  }
  m.box(wall, oak, 0, -1.51, 0.23, 4.75, 0.1, 0.42, 0.045);
  m.strip(wall, light, 0, -1.58, 0.34, 4.53, 0.024, 0.021);
  for (const s of [-1, 1]) {
    // Gathered, pleated linen curtains.
    const fabric = new T.PlaneGeometry(1, 1, 48, 24);
    const positions = fabric.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const u = positions.getX(i), v = positions.getY(i) + 0.5;
      const spread = Math.min(1, Math.abs(v - 0.33) * 2.1);
      positions.setXYZ(i, s * (2.77 - 0.18 * spread) + u * (0.32 + 0.57 * spread), v * 3.38 - 1.74,
        0.46 + (0.064 + 0.046 * spread) * Math.sin(u * Math.PI * 12));
    }
    fabric.computeVertexNormals();
    m.part(wall, 0xd28058, 0, 0, 0, fabric);
    m.box(wall, brass, s * 2.77, -0.625, 0.45, 0.37, 0.115, 0.21, 0.05);
  }
}

function shell(m: Model) {
  const root = m.root;
  const floor = new T.Mesh(new T.PlaneGeometry(10.92, 11.5), new T.MeshLambertMaterial({ map: floorMap() }));
  floor.rotation.x = -turn;
  floor.position.z = 4.4;
  root.add(floor);
  const rug = new T.Mesh(new T.PlaneGeometry(3.54, 6.3), new T.MeshLambertMaterial({ map: weave(false) }));
  rug.rotation.x = -turn;
  rug.position.set(0, 0.007, 4.33);
  root.add(rug);
  for (const s of [-1, 1]) {
    for (let i = -34; i <= 34; i++) {
      m.box(root, linen, 0.05 * i, 0.005, 4.33 + s * 3.19, 0.025, 0.008, 0.105);
    }
    const side = group(root, s * 5.4, 0, 4.38);
    side.rotation.y = -s * turn;
    m.box(side, 0xffe1bd, 0, 1.8, -0.1, 11.55, 3.75, 0.2);
    m.box(side, walnut, 0, 0.54, 0.023, 11.32, 1.08, 0.046);
    for (let i = -20; i <= 20; i++) m.box(side, oak, i * 0.273, 0.57, 0.045, 0.258, 0.98, 0.03);
    m.box(side, walnut, 0, 1.08, 0.06, 11.32, 0.09, 0.16, 0.032);
    m.box(side, walnut, 0, 3.54, 0.13, 11.32, 0.29, 0.31, 0.08);
    m.strip(side, light, 0, 3.383, 0.21, 11.25, 0.027, 0.081);
    m.pool(side, 0xffaf4a, 0.41, 0, 3.29, 0.08, 18, 1.8);
  }
  m.box(root, cream, 0, 3.75, 4.38, 11.2, 0.2, 11.5);
  for (const z of [-0.88, 2.5, 5.9, 9.35]) {
    m.box(root, oak, 0, 3.55, z, 10.5, 0.19, 0.29, 0.065);
    for (const s of [-1, 1]) {
      m.box(root, oak, s * 4.93, 3.24, z, 0.145, 0.95, 0.22, 0.058).rotation.z = s * 0.96;
    }
  }
  viewport(m);
}

function plant(m: Model, parent: T.Group, x: number, y: number, z: number, size: number) {
  const pot = group(parent, x, y, z);
  pot.scale.setScalar(size);
  m.part(pot, rose, 0, 0.125, 0, new T.CylinderGeometry(0.16, 0.115, 0.25, 18));
  m.part(pot, linen, 0, 0.225, 0, new T.CylinderGeometry(0.165, 0.161, 0.041, 18));
  m.part(pot, ink, 0, 0.25, 0, new T.CylinderGeometry(0.148, 0.148, 0.015, 18));
  const greens = [0x799438, 0x357047, 0xa7bb54, 0x58994f, 0x418552];
  for (let i = 0; i < 19; i++) {
    const leaf = group(pot, 0, 0.246, 0);
    leaf.rotation.set(i / 13, 2.4 * i, 0, "YXZ");
    const r = 0.31 - 0.006 * i + Math.sin(i * 7) * 0.04;
    m.part(leaf, greens[i % greens.length], 0, r, 0, new T.SphereGeometry(1, 6, 5)).scale.set(0.071, r, 0.029);
  }
}

function lantern(m: Model, x: number, z: number, base: number, height: number) {
  const lamp = group(m.root, x, base, z);
  m.part(lamp, walnut, 0, 0.04, 0, new T.CylinderGeometry(0.16, 0.19, 0.08, 24));
  m.part(lamp, brass, 0, height / 2, 0, new T.CylinderGeometry(0.02, 0.036, height, 12));
  const shade = new T.Mesh(new T.SphereGeometry(0.24, 28, 14), new T.MeshBasicMaterial());
  shade.scale.y = 1.17;
  shade.position.y = height;
  lamp.add(shade);
  for (let j = -4; j <= 4; j++) {
    const r = Math.sqrt(0.24 ** 2 - (j * 0.053) ** 2);
    m.part(lamp, brass, 0, height + 0.062 * j, 0, new T.TorusGeometry(r, 0.004, 5, 32)).rotation.x = turn;
  }
  const halo = group(lamp, 0, height, 0);
  halo.rotation.y = Math.atan2(-x, 4 - z);
  const glow = m.pool(halo, 0xffbc51, 0.4, 0, 0, 0.26, 1.65, 1.65);
  const bulb = new T.PointLight(0xffac53, 1.5, 3.6);
  bulb.position.y = height;
  lamp.add(bulb);
  return (warm: boolean) => {
    bulb.intensity = warm ? 3.9 : 1.5;
    shade.material.color.setHex(warm ? 0xffc46b : 0xffefbc);
    glow.material.opacity = warm ? 0.62 : 0.33;
  };
}

function bed(m: Model) {
  const b = group(m.root, -3.55, 0, -0.61);
  shadow(m, b, 0, 1.38, 2.9, 3.7);
  m.box(b, walnut, 0, 0.21, 1.37, 2.17, 0.42, 2.66, 0.084);
  m.box(b, oak, 0, 0.455, 1.37, 2.47, 0.19, 2.98, 0.082);
  m.strip(b, light, 0, 0.348, 2.718, 2.04, 0.017, 0.026);
  m.pool(b, 0xff9347, 0.34, 0, 0.015, 2.955, 3.4, 1.31).rotation.x = -turn;
  m.box(b, cream, 0, 0.664, 1.37, 2.25, 0.26, 2.81, 0.125);
  m.box(b, walnut, 0, 0.96, -0.21, 2.61, 1.43, 0.23, 0.114);
  for (let i = -3; i <= 3; i++) m.box(b, leather, 0.344 * i, 1.14, -0.085, 0.34, 0.92, 0.2, 0.1);
  for (const s of [-1, 1]) {
    const pillow = group(b, s * 0.532, 1.009, 0.26);
    pillow.rotation.set(-0.56, -0.1 * s, 0.069 * s);
    m.box(pillow, cream, 0, 0, 0, 1.06, 0.64, 0.305, 0.151);
    m.box(pillow, linen, 0, 0, 0, 1.071, 0.653, 0.03, 0.014);
  }
  const cushion = group(b, 0.085, 1.026, 0.586);
  cushion.rotation.x = -0.33;
  m.box(cushion, honey, 0, 0, 0, 0.86, 0.43, 0.29, 0.14);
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
  b.add(new T.Mesh(cloth, new T.MeshLambertMaterial({ map: weave(true), side: T.DoubleSide })));
  m.box(b, jade, 0, 0.88, 0.774, 2.35, 0.22, 0.29, 0.107);
  m.box(b, cream, 0, 0.978, 0.78, 2.17, 0.031, 0.18, 0.015);
  const stand = group(m.root, -1.76, 0, -0.2);
  shadow(m, stand, 0, 0, 0.92, 0.88);
  m.box(stand, walnut, 0, 0.34, 0, 0.735, 0.68, 0.64, 0.05);
  m.box(stand, oak, 0, 0.72, 0, 0.8, 0.105, 0.725, 0.05);
  for (const y of [0.23, 0.51]) {
    m.box(stand, oak, 0, y, 0.33, 0.687, 0.26, 0.038, 0.016);
    m.box(stand, brass, 0, y, 0.375, 0.16, 0.035, 0.05, 0.016);
  }
  // Someone kicked these off in a hurry.
  for (const s of [-1, 1]) {
    const shoe = group(b, 1.5 + s * 0.107, 0.032, 1.72 + s * 0.064);
    shoe.rotation.y = -0.39 + s * 0.22;
    m.pool(shoe, 0, 0.7, 0, -0.02, 0, 0.43, 0.74).rotation.x = -turn;
    m.box(shoe, leather, 0, 0, 0, 0.144, 0.064, 0.36, 0.032);
    m.box(shoe, honey, 0, 0.039, -0.083, 0.15, 0.102, 0.21, 0.05);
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
  m.box(parent, walnut, x, y, z, width * 1.13, width * 0.793, 0.063, 0.025);
  m.box(parent, cream, x, y, z + 0.028, width * 1.08, width * 0.743, 0.016);
  decal(parent, canvas, x, y, z + 0.038, width, width * 2 / 3);
}

function desk(m: Model) {
  const d = group(m.root, 3.4, 0, 0.15);
  d.rotation.y = -0.22;
  shadow(m, d, 0, 0, 2.9, 1.6, 0.61);
  const ledge = group(m.root, 4.038, 2.52, -1.035);
  m.box(ledge, oak, 0, 0, 0, 1.797, 0.091, 0.448, 0.038);
  m.strip(ledge, light, 0, -0.052, 0.098, 1.636, 0.02, 0.042);
  m.pool(ledge, 0xffa850, 0.46, 0, -0.096, -0.21, 2.88, 1.36);
  plant(m, ledge, 0.53, 0.045, 0.042, 0.798);
  for (let i = 0; i < 8; i++) {
    const h = 0.367 + Math.cos(i * 34) * 0.05;
    m.box(ledge, covers[i % covers.length], i * 0.078 - 0.701, h / 2 + 0.046, 0, 0.075, h, 0.262);
  }
  m.box(d, walnut, 0, 0.757, 0, 2.67, 0.115, 1.05, 0.057);
  m.box(d, oak, 0, 0.832, 0, 2.69, 0.06, 1.063, 0.029);
  for (const s of [-1, 1]) {
    m.box(d, walnut, s * 1.062, 0.373, 0, 0.433, 0.74, 0.84, 0.055);
    for (let i = 0; i < 3; i++) {
      m.box(d, oak, s * 1.062, 0.195 + i * 0.2, 0.425, 0.42, 0.19, 0.051, 0.024);
      m.box(d, brass, s * 1.062, 0.225 + i * 0.2, 0.462, 0.14, 0.024, 0.028);
    }
  }
  const screen = group(d, -0.126, 1.39, -0.171);
  screen.rotation.x = -0.14;
  m.box(screen, ink, 0, 0, 0, 1.084, 0.73, 0.089, 0.044);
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
  m.box(d, ink, -0.126, 1.02, -0.27, 0.128, 0.305, 0.09);
  m.box(d, ink, -0.126, 0.88, -0.24, 0.484, 0.036, 0.26, 0.018);
  m.box(d, pine, -0.066, 0.871, 0.236, 1.26, 0.016, 0.473);
  m.box(d, ink, -0.126, 0.902, 0.216, 0.689, 0.041, 0.268, 0.019);
  for (let i = 0; i < 12; i++) {
    for (let j = 0; j < 4; j++) m.box(d, linen, -0.413 + i * 0.052, 0.926, 0.132 + j * 0.052, 0.048, 0.01, 0.046);
  }
  // A small, slightly tilted brass model of an inhabited world.
  const model = group(d, -0.957, 1.178, -0.125);
  m.part(model, walnut, 0, -0.285, 0, new T.CylinderGeometry(0.122, 0.161, 0.062, 20));
  m.part(model, brass, 0, -0.214, 0, new T.CylinderGeometry(0.018, 0.027, 0.1, 12));
  m.part(model, 0x4495b8, 0, 0, 0, new T.SphereGeometry(0.166, 24, 16));
  m.part(model, brass, 0, 0, 0, new T.TorusGeometry(0.216, 0.013, 6, 36)).rotation.y = 0.55;
  m.part(model, cream, 0, 0, 0, new T.TorusGeometry(0.168, 0.009, 6, 32)).rotation.set(1.52, 0.37, 0);
  const mug = group(d, 0.757, 0.862, 0.275);
  m.part(mug, honey, 0, 0.087, 0, new T.CylinderGeometry(0.079, 0.068, 0.174, 18));
  m.part(mug, ink, 0, 0.174, 0, new T.CylinderGeometry(0.069, 0.069, 0.004, 18));
  m.part(mug, honey, 0.086, 0.093, 0, new T.TorusGeometry(0.043, 0.011, 6, 16));
  const photo = group(d, 0.858, 1.018, -0.178);
  photo.rotation.set(-0.22, -0.48, 0);
  print(m, photo, 0, 0, 0, 0.4, true);
  const chair = group(m.root, 3.04, 0, 1.34);
  chair.rotation.y = -0.51;
  shadow(m, chair, 0, 0, 1.32, 1.25, 0.43);
  for (const x of [-0.298, 0.298]) {
    for (const z of [-0.27, 0.27]) {
      shadow(m, chair, x, z, 0.301, 0.301, 0.68);
      m.box(chair, walnut, x, 0.23, z, 0.069, 0.46, 0.069);
    }
    m.box(chair, walnut, x, 0.732, 0.288, 0.061, 0.69, 0.069).rotation.x = 0.13;
  }
  m.box(chair, honey, 0, 0.462, 0, 0.81, 0.178, 0.733, 0.085);
  m.box(chair, leather, 0, 0.966, 0.34, 0.799, 0.445, 0.165, 0.08).rotation.x = 0.13;
}

function library(m: Model) {
  const shelf = group(m.root, 4.98, 0, 4.15);
  shelf.rotation.y = -turn;
  shadow(m, shelf, 0, 0, 3.5, 1.19);
  m.box(shelf, walnut, 0, 1.43, -0.183, 3.47, 2.86, 0.147, 0.065);
  for (const i of [-1, 0, 1]) {
    const x = 1.1 * i;
    m.box(shelf, walnut, x, 0.33, 0, 1.13, 0.66, 0.56);
    m.box(shelf, oak, x, 0.34, 0.294, 1.083, 0.55, 0.05, 0.022);
    m.box(shelf, brass, x, 0.485, 0.34, 0.24, 0.028, 0.047);
    for (let row = 0; row < 4; row++) {
      const y = 0.725 + row * 0.528;
      if (row === 1 && i === 0) {
        // A small brass and enamel model of the world outside the window.
        const globe = group(shelf, 0, y + 0.255, 0.114);
        m.part(globe, jade, 0, 0, 0, new T.SphereGeometry(0.163, 24, 16));
        m.part(globe, brass, 0, 0, 0, new T.CylinderGeometry(0.32, 0.32, 0.014, 42)).rotation.z = 0.39;
        m.part(globe, walnut, 0, -0.213, 0, new T.CylinderGeometry(0.05, 0.112, 0.091, 16));
      } else if ((i + row) % 4 === 2) {
        plant(m, shelf, x, y, 0.139, 0.52);
      } else {
        for (let j = 0; j < 12; j++) {
          const n = j * 3 + row * 2 + i + 1;
          const h = 0.278 + 0.034 * (n % 5) + Math.sin(j * 17) * 0.027;
          const u = x - 0.427 + j * 0.077;
          m.box(shelf, covers[n % covers.length], u, y + h / 2, 0.076, 0.074, h, 0.325);
          m.box(shelf, brass, u, y + h - 0.083, 0.239, 0.05, 0.014, 0.005);
        }
      }
    }
  }
  for (let j = 0; j < 5; j++) {
    m.box(shelf, oak, 0, 0.687 + j * 0.528, 0.096, 3.492, 0.077, 0.583, 0.033);
    m.strip(shelf, light, 0, 0.645 + j * 0.528, 0.303, 3.35, 0.014, 0.027);
  }
  for (const i of [-1.5, -0.5, 0.5, 1.5]) m.box(shelf, walnut, i * 1.1, 1.417, 0.028, 0.094, 2.82, 0.55, 0.044);
}

function aft(m: Model) {
  const closet = group(m.root, -4.76, 0, 7.62);
  closet.rotation.y = turn;
  shadow(m, closet, 0, 0, 3.8, 1.72);
  m.box(closet, walnut, 0, 1.446, -0.038, 3.58, 2.892, 0.87, 0.081);
  for (let j = 0; j < 4; j++) {
    const x = (j - 1.5) * 0.86;
    m.box(closet, oak, x, 1.489, 0.404, 0.844, 2.677, 0.102, 0.047);
    m.box(closet, linen, x, 1.672, 0.456, 0.696, 2.153, 0.031);
    for (let i = -6; i <= 6; i++) m.box(closet, oak, x + i * 0.052, 1.672, 0.475, 0.027, 2.153, 0.02);
    m.box(closet, leather, x + (j % 2 ? -0.289 : 0.289), 1.305, 0.51, 0.047, 0.43, 0.081, 0.023);
  }
  const dresser = group(m.root, -4.91, 0, 3.95);
  dresser.rotation.y = turn;
  shadow(m, dresser, 0, 0, 2.8, 1.25);
  m.box(dresser, walnut, 0, 0.51, 0, 2.71, 1.02, 0.69, 0.065);
  m.box(dresser, oak, 0, 1.053, 0, 2.845, 0.106, 0.788, 0.05);
  for (const x of [-0.658, 0.658]) {
    for (const y of [0.236, 0.52, 0.804]) {
      m.box(dresser, oak, x, y, 0.345, 1.294, 0.265, 0.064, 0.031);
      m.box(dresser, brass, x, y, 0.406, 0.31, 0.036, 0.044);
    }
  }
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
  m.box(dresser, walnut, 0, 2.24, -0.426, 2.519, 1.481, 0.085, 0.038);
  decal(dresser, chart, 0, 2.24, -0.382, 2.374, 1.357);
  plant(m, dresser, -1, 1.107, 0, 1.08);
  for (let i = 0; i < 4; i++) {
    const book = group(dresser, 0.812, 1.143 + i * 0.071, 0.032);
    book.rotation.y = Math.sin(i * 7.1) * 0.43;
    m.box(book, covers[i], 0, 0, 0, 0.32, 0.071, 0.44);
    m.box(book, cream, 0.01, 0, 0, 0.307, 0.051, 0.443);
  }
  const chair = group(m.root, 3.05, 0, 7.33);
  chair.rotation.y = -2.43;
  shadow(m, chair, 0, 0, 1.92, 1.58);
  m.box(chair, walnut, 0, 0.212, 0, 1.41, 0.417, 1.165, 0.107);
  m.box(chair, jade, 0, 0.475, 0.076, 1.334, 0.279, 1.121, 0.135);
  m.box(chair, pine, 0, 0.851, -0.511, 1.598, 1.2, 0.345, 0.17).rotation.x = -0.239;
  for (const s of [-1, 1]) m.box(chair, pine, s * 0.702, 0.605, 0, 0.238, 0.648, 1.291, 0.106);
  m.box(chair, honey, 0.227, 0.894, -0.14, 0.676, 0.648, 0.28, 0.136).rotation.set(-0.3, -0.18, 0.34);
  plant(m, m.root, 4.56, 0, 8.86, 2.11);
}

export function quarters(m: Model): RoomPlan {
  shell(m);
  bed(m);
  desk(m);
  library(m);
  aft(m);
  print(m, m.root, -3.944, 2.36, -1.21, 1.57);
  plant(m, m.root, 1.98, 0, -0.645, 1.29);
  const bedside = lantern(m, -1.76, -0.2, 0.773, 0.572);
  const reading = lantern(m, 4.324, 6.773, 0, 1.68);
  return {
    spots: [
      { id: "lights", x: -1.76, y: 1.68, z: -0.2 },
      { id: "messages", x: 3.31, y: 1.82, z: 0.04 },
      { id: "records", x: 4.57, y: 1.72, z: 4.15 },
    ],
    solids: [
      { x: -3.55, z: 0.71, width: 2.53, depth: 3.22 },
      { x: -1.76, z: -0.2, width: 0.8, depth: 0.725 },
      { x: 3.4, z: 0.15, width: 2.69, depth: 1.07, angle: -0.22 },
      { x: 3.04, z: 1.34, width: 0.81, depth: 0.854, angle: -0.51 },
      { x: 1.98, z: -0.645, width: 0.43, depth: 0.43 },
      { x: 4.98, z: 4.15, width: 0.776, depth: 3.492 },
      { x: -4.76, z: 7.62, width: 1.05, depth: 3.58 },
      { x: -4.91, z: 3.95, width: 0.788, depth: 2.845 },
      { x: 3.05, z: 7.33, width: 1.65, depth: 1.57, angle: -2.43 },
      { x: 4.324, z: 6.773, width: 0.48, depth: 0.48 },
      { x: 4.56, z: 8.86, width: 0.7, depth: 0.7 },
    ],
    setLight(warm) { bedside(warm); reading(warm); },
  };
}
