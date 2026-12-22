import * as T from "three";
import { decal, group, Model, texture } from "./model";
import { lift, podium } from "./locations";

export const cream = 0xffedcf, oak = 0xc48958, walnut = 0x694132, cocoa = 0x3e302c;
export const ochre = 0xd09254, linen = 0xecd5ab, light = 0xffdfa2;

// A staggered oak floor with long, slightly wavy grain and a darker perimeter.
// Generate it once per room rather than adding thousands of plank meshes.
export function floorMap() {
  return texture(1536, 1536, c => {
    let seed = 709;
    const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    c.fillStyle = "#895633";
    c.fillRect(0, 0, 1536, 1536);
    for (let i = 0; i < 32; i++) {
      const x = i * 48;
      for (let y = -Math.floor(rand() * 412); y < 1536; y += 412) {
        const tone = rand() * 17;
        c.fillStyle = `rgb(${184 + tone} ${121 + tone} ${74 + tone})`;
        c.fillRect(x + 0.6, y + 0.6, 47, 411);
        for (let j = 0; j < 44; j++) {
          c.strokeStyle = j % 2 ? "#8b452517" : "#fff0b521";
          c.lineWidth = rand() * 1.5;
          const start = x + 4 + rand() * 40;
          c.beginPath();
          c.moveTo(start, y);
          c.bezierCurveTo(start - 5, y + 170, start + rand() * 7, y + 180, start, y + 412);
          c.stroke();
        }
      }
    }
    const shade = c.createRadialGradient(735, 600, 150, 745, 700, 915);
    shade.addColorStop(0, "#ffdc950a");
    shade.addColorStop(0.6, "#5c332427");
    shade.addColorStop(1, "#241218a0");
    c.fillStyle = shade;
    c.fillRect(0, 0, 1536, 1536);
  });
}

function rug(m: Model) {
  const weave = texture(768, 768, c => {
    c.translate(384, 384);
    c.fillStyle = "#356064";
    c.beginPath(); c.arc(0, 0, 382, 0, Math.PI * 2); c.fill();
    for (const [r, w, col] of [[366, 21, "#293f46"], [373, 2, "#f2a76d"], [347, 5, "#e3b57a"],
      [328, 1.4, "#d2c4a2"], [220, 1, "#80a7a5"], [172, 3, "#d2a571"]] as const) {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke();
    }
    for (let i = 0; i < 96; i++) {
      c.fillStyle = i % 4 ? "#5b7c77" : "#e4b878";
      c.fillRect(-1.2, 302, 2.4, i % 4 ? 8 : 19);
      c.rotate(Math.PI / 48);
    }
  });
  const carpet = decal(m.root, weave, 0, 0.008, podium.z, 3.95, 3.95);
  carpet.material.alphaTest = 0.5;
  carpet.rotation.x = -Math.PI / 2;
}

function arch(m: Model, sign: number, z: number) {
  const rib = group(m.root, sign * 5.34, 2.7, z);
  rib.rotation.z = -sign * 0.165;
  m.box(rib, walnut, 0, 0, 0, 0.31, 5.45, 0.43, 0.11);
  m.box(rib, oak, 0, 0, 0.16, 0.25, 5.4, 0.21, 0.085);
  m.strip(rib, light, -sign * 0.094, 0, 0.248, 0.022, 4.83, 0.025);
  m.box(rib, cream, 0, 2.22, 0.055, 0.38, 1, 0.51, 0.14);
}

export function interior(m: Model) {
  const length = lift.z + 6.6, center = (lift.z - 6.4) / 2;
  const floor = new T.Mesh(new T.PlaneGeometry(16.1, length),
    new T.MeshLambertMaterial({ map: floorMap() }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = center;
  m.root.add(floor);
  rug(m);
  m.box(m.root, cream, 0, 5.53, center, 16.5, 0.3, length + 0.4);
  // Skylight with concentric ribs and warm indirect lighting.
  const canopy = group(m.root, 0, 5.24, 0.64);
  for (const [r, y, color] of [[5.8, 0, oak], [5.55, -0.025, walnut], [5.37, -0.05, cream],
    [4.9, -0.075, linen], [4.67, -0.1, light]] as const) {
    m.part(canopy, color, 0, y, 0, new T.CylinderGeometry(r, r - 0.1, 0.18, 80), color === light);
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 8; j++) {
      m.box(m.root, oak, s * (6.1 + 0.24 * j), 5.23, center, 0.155, 0.32, length, 0.055);
    }
    const side = group(m.root, s * 8, 0, center);
    side.rotation.y = -s * Math.PI / 2;
    m.box(side, cream, 0, 0.41, 0, length + 0.1, 0.86, 0.28);
    m.box(side, oak, 0, 0.87, 0.09, length + 0.1, 0.13, 0.5, 0.055);
    m.box(side, linen, 0, 4.86, 0, length + 0.1, 1.14, 0.46, 0.13);
    m.strip(side, light, 0, 4.44, 0.22, length, 0.04, 0.045);
    for (const x of [-8.1, -4, 0, 4, 8.1]) {
      m.box(side, oak, x, 2.65, 0, 0.31, 3.76, 0.52, 0.13);
      m.box(side, cream, x, 2.7, 0.18, 0.19, 3.6, 0.25, 0.09);
      m.box(side, cream, x, 4.31, 0, 0.49, 0.56, 0.62, 0.2);
    }
    arch(m, s, -6.26);
    m.box(m.root, walnut, s * 7.89, 2.64, -6.28, 0.45, 5.4, 0.64, 0.15);
  }
  const front = group(m.root, 0, 0, -6.39);
  m.box(front, cream, 0, 0.26, 0, 16.3, 0.6, 0.5, 0.08);
  m.box(front, oak, 0, 0.6, 0.06, 16.3, 0.14, 0.61, 0.06);
  m.strip(front, light, 0, 0.488, 0.26, 16, 0.034, 0.025);
  m.pool(front, 0xffac56, 0.31, 0, 0.46, 0.3, 21, 0.68);
  m.box(front, cream, 0, 5.04, 0, 16.4, 0.79, 0.68, 0.18);
  m.box(front, oak, 0, 4.61, 0.04, 16.4, 0.15, 0.7, 0.069);
  m.strip(front, light, 0, 4.61, 0.39, 16, 0.03, 0.024);
  m.pool(front, 0, 0.58, 0, 0.012, 0.26, 26, 1.43).rotation.x = -Math.PI / 2;
}
