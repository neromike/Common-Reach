import * as T from "three";
import { createPlanets } from "../planets";
import { group, Model, texture } from "./model";

// Paint distant dust and stars once. The field stays fixed when the player walks.
function starfield() {
  let seed = 836;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const sky = texture(2048, 1024, (c) => {
    const { width, height } = c.canvas;
    const noise = Float32Array.from({ length: 256 * 256 }, rand);
    const sample = (x: number, y: number) => noise[(x & 255) + ((y & 255) << 8)];
    const layer = (x: number, y: number) => {
      const i = Math.floor(x), j = Math.floor(y);
      const u = x - i, v = y - j;
      return (sample(i, j) * (1 - u) + sample(i + 1, j) * u) * (1 - v)
        + (sample(i, j + 1) * (1 - u) + sample(i + 1, j + 1) * u) * v;
    };
    const dust = c.createImageData(width / 4, height / 4);
    for (let y = 0; y < dust.height; y++) {
      for (let x = 0; x < dust.width; x++) {
        const i = (x + y * dust.width) * 4;
        const cloud = layer(x / 62, y / 62) * 0.52 + layer(x / 21, y / 21) * 0.25
          + layer(x / 8, y / 8) * 0.13 + layer(x / 3, y / 3) * 0.07 + 0.03 * rand();
        const band = Math.sin(Math.PI * x / 256) * 51 + 92;
        const edge = Math.min(x, dust.width - x - 1, y, dust.height - y - 1);
        const v = Math.exp(-(((y - band) / 54) ** 2)) * cloud ** 2 * T.MathUtils.smoothstep(edge, 0, 54);
        dust.data[i] = 3 + 39 * v;
        dust.data[i + 1] = 8 + 91 * v;
        dust.data[i + 2] = 21 + 116 * v;
        dust.data[i + 3] = 255;
      }
    }
    c.putImageData(dust, 0, 0);
    c.drawImage(c.canvas, 0, 0, dust.width, dust.height, 0, 0, width, height);
    for (let i = 0; i < 7500; i++) {
      const x = rand() * width, y = rand() * height;
      const r = 0.34 + rand() ** 8 * 1.14;
      c.fillStyle = i % 5 ? "#b8e6ff" : "#ffe2bd";
      c.globalAlpha = 0.2 + rand() * 0.8;
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
      if (r > 1.43) {
        c.globalAlpha = 0.35;
        c.fillRect(x - 4, y - 0.35, 8, 0.7);
        c.fillRect(x - 0.35, y - 4, 0.7, 8);
      }
    }
  });
  sky.wrapS = sky.wrapT = T.RepeatWrapping;
  sky.repeat.set(2, 2);
  sky.offset.set(0, 0.5);
  return new T.Mesh(new T.SphereGeometry(920, 64, 32),
    new T.MeshBasicMaterial({ map: sky, side: T.BackSide, depthWrite: false }));
}

function installation() {
  const model = new Model();
  const body = group(model.root, 0, 0, 0);
  const shell = 0xd5d0bd, frame = 0x293344;
  const drum = (y: number, radius: number, length: number, color: number) =>
    model.part(body, color, 0, y, 0, new T.CylinderGeometry(radius, radius, length, 32));
  drum(0, 0.26, 4.6, frame);
  drum(0.26, 0.42, 1.45, shell);
  drum(0.33, 0.55, 0.65, frame);
  drum(0.26, 1.45, 0.24, shell);
  drum(0.26, 1.47, 0.09, frame);
  drum(-1.32, 0.35, 0.6, shell);
  drum(1.53, 0.32, 0.74, shell);
  drum(2.56, 0.04, 1.42, shell);
  model.strip(body, 0xff9058, 0, 3.26, 0, 0.08, 0.11, 0.08);
  for (let i = 0; i < 24; i++) {
    const section = group(body, 0, 0, 0);
    section.rotation.y = i * Math.PI / 12;
    model.strip(section, 0xffeebe, 0, 0.26, 1.47, 0.17, 0.055, 0.04);
    if (i % 4 === 0) model.box(section, frame, 0, 0.43, 0.97, 0.14, 0.15, 1);
  }
  model.box(body, shell, 0, -0.56, 0, 6.6, 0.09, 0.09);
  for (const s of [-1, 1]) {
    model.box(body, frame, s * 2.43, -0.56, 0, 1.6, 2.35, 0.055);
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 6; j++) {
        model.box(body, 0x466599, s * (1.93 + i * 0.5), 0.43 - j * 0.395, 0.03, 0.46, 0.34, 0.024);
      }
    }
    model.strip(body, 0x93eeff, s * 3.24, -0.56, 0, 0.055, 0.12, 0.08);
    model.box(body, shell, s * 0.42, -0.88, 0, 0.32, 0.55, 0.4);
  }
  body.rotation.set(0.22, 0.52, -0.21);
  return model.bake();
}

export function createOrbit(invalidate: () => void) {
  const sky = new T.Group();
  const planets = createPlanets(invalidate);
  const { system, moon } = planets;
  system.scale.setScalar(55);
  system.position.set(66, 35, -336);
  system.rotation.set(0.295, 0, -0.32, "ZXY");
  moon.scale.setScalar(10);
  moon.position.set(-194, 2, -420);
  const station = installation();
  station.position.set(-23, 7, -86);
  station.scale.setScalar(1.5);
  const halo = new T.Sprite(new T.SpriteMaterial({
    transparent: true, blending: T.AdditiveBlending, depthWrite: false,
    map: texture(256, 256, (c) => {
      const glow = c.createRadialGradient(128, 128, 0, 128, 128, 128);
      glow.addColorStop(0.53, "#6ae1ff55");
      glow.addColorStop(0.58, "#4ecbff24");
      glow.addColorStop(1, "#358bff00");
      c.fillStyle = glow;
      c.fillRect(0, 0, 256, 256);
    }),
  }));
  halo.position.copy(system.position);
  halo.scale.set(224, 224, 1);
  sky.add(starfield(), system, moon, station, halo);
  return {
    sky,
    dispose() {
      sky.remove(system, moon);
      planets.dispose();
    },
  };
}
