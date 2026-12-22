import * as T from "three";
import { cocoa, cream, light, oak, walnut } from "./interior";
import { podium } from "./locations";
import { group, Model, texture } from "./model";

// Meridian's voice has a location. A physical orrery surrounds a suspended
// luminous core. Its rings turn and light responds while the ship answers.
export function astrolabe(m: Model) {
  const base = group(m.root, podium.x, 0, podium.z);
  const drum = (y: number, top: number, bottom: number, h: number, color: number, lit = false) =>
    m.part(base, color, 0, y, 0, new T.CylinderGeometry(top, bottom, h, 64), lit);
  m.pool(base, 0, 0.93, 0, 0.017, 0, 2.21, 2.21).rotation.x = -Math.PI / 2;
  drum(0.07, 0.46, 0.54, 0.12, walnut);
  drum(0.14, 0.39, 0.45, 0.035, light, true);
  drum(0.45, 0.25, 0.39, 0.6, walnut);
  for (let i = 0; i < 40; i++) {
    const slat = group(base, 0, 0, 0);
    slat.rotation.y = Math.PI * i / 20;
    m.box(slat, oak, 0, 0.45, 0.32, 0.033, 0.62, 0.04).rotation.x = -0.225;
  }
  drum(0.78, 0.495, 0.26, 0.12, cream);
  drum(0.85, 0.51, 0.495, 0.048, cocoa);
  drum(0.884, 0.504, 0.51, 0.021, 0x90ffef, true);
  drum(0.91, 0.483, 0.508, 0.04, cream);
  drum(0.941, 0.4, 0.415, 0.026, walnut);
  drum(0.96, 0.245, 0.31, 0.027, 0x7febe4, true);
  m.pool(base, 0x76ffec, 0.29, 0, 0.977, 0, 1.57, 1.57).rotation.x = -Math.PI / 2;

  const center = group(base, 0, podium.center, 0);
  const rings = [0.45, 0.37, 0.29].map((radius, i) => {
    const ring = new Model();
    ring.part(ring.root, i === 1 ? 0x67ede8 : 0xffd07d, 0, 0, 0, new T.TorusGeometry(radius, 0.009, 8, 96), true);
    if (i === 0) {
      ring.part(ring.root, 0xb67438, 0, 0, 0, new T.TorusGeometry(radius - 0.018, 0.011, 8, 96));
      for (let j = 0; j < 60; j++) {
        const axis = group(ring.root, 0, 0, 0);
        axis.rotation.z = Math.PI * j / 30;
        ring.strip(axis, light, 0, radius - 0.033, 0, 0.005, j % 5 ? 0.012 : 0.044, 0.006);
      }
    }
    ring.part(ring.root, 0xfff4c2, radius, 0, 0, new T.SphereGeometry(0.031, 16, 12), true);
    center.add(ring.bake());
    return ring.root;
  });
  const core = new T.Mesh(new T.IcosahedronGeometry(0.14, 1),
    new T.MeshBasicMaterial({ color: 0xb9fff6 }));
  const shell = new T.Mesh(new T.IcosahedronGeometry(0.195, 1),
    new T.MeshBasicMaterial({ color: 0x60e4df, wireframe: true }));
  const aura = new T.Sprite(new T.SpriteMaterial({
    depthWrite: false, transparent: true, blending: T.AdditiveBlending,
    map: texture(128, 128, c => {
      const glow = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      glow.addColorStop(0, "#acfdef");
      glow.addColorStop(0.4, "#22deff96");
      glow.addColorStop(1, "#19e8ef00");
      c.fillStyle = glow;
      c.fillRect(0, 0, 128, 128);
    }),
  }));
  const lamp = new T.PointLight(0x61fbee, 0.45, 1.75);
  center.add(core, shell, aura, lamp);
  function animate(time: number, speaking: boolean) {
    const t = time / 1000;
    const pulse = speaking ? 0.8 + 0.18 * Math.sin(t * 15) : 0.09 * Math.sin(t * 2);
    rings[0].rotation.set(0.15, 0.22 * Math.sin(t * 0.62), t * 0.22);
    rings[1].rotation.set(0.84, 0.9 + Math.sin(t) * 0.39, -t * 0.52);
    rings[2].rotation.set(-0.49, -1.07, t * 0.64);
    shell.rotation.set(t * 0.36, -t * 0.4, 0);
    shell.scale.setScalar(1 + pulse * 0.36);
    core.scale.setScalar(1 + pulse * 0.43);
    aura.scale.setScalar(1.21 + pulse * 0.5);
    lamp.intensity = 0.49 + pulse * 1.4;
    core.material.color.setHex(speaking ? 0xffdc90 : 0xb9fff6);
  }
  animate(0, false);
  return { center, animate };
}
