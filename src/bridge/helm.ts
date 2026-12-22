import { amber, cream, cyan, graphite, ivory, slate, teal } from "./finishes";
import { decal, group, Model, texture } from "./model";
import { touchPanel } from "./instruments";
import type { Flight } from "../flight/model";

// A waist-high plotting table to port of the command seat.
export function helmConsole(m: Model) {
  const x = -2.28, z = 4.15, angle = Math.PI / 2;
  const stand = group(m.root, x, 0, z);
  stand.rotation.y = angle;
  m.pool(stand, 0, 0.93, 0, 0.012, 0, 3.22, 1.52).rotation.x = -Math.PI / 2;
  m.box(stand, graphite, 0, 0.058, 0, 1.69, 0.116, 0.61, 0.04);
  m.box(stand, cream, 0, 0.53, -0.07, 1.54, 0.88, 0.43, 0.112);
  m.box(stand, slate, 0, 0.63, 0.115, 1.3, 0.48, 0.12, 0.04);
  m.strip(stand, cyan, 0, 0.774, 0.18, 1.11, 0.014, 0.012);
  m.box(stand, graphite, 0, 0.967, 0, 1.96, 0.14, 0.666, 0.059);
  m.strip(stand, amber, 0, 0.962, 0.333, 1.49, 0.017, 0.007);
  touchPanel(m, stand, 1.042, 0.18, cyan);
  const display = group(stand, 0, 1.49, -0.145);
  display.rotation.x = -0.223;
  m.box(display, graphite, 0, 0, 0, 1.91, 1.015, 0.13, 0.061);
  for (const side of [-1, 1]) {
    m.box(display, ivory, side * 0.952, 0, 0, 0.081, 0.95, 0.128, 0.038);
    m.strip(display, teal, side * 0.95, 0.17, 0.066, 0.035, 0.51, 0.008);
    m.strip(display, cyan, side * 0.95, -0.269, 0.066, 0.035, 0.119, 0.008);
  }
  const chart = texture(1024, 512, () => {});
  const surface = decal(display, chart, 0, 0, 0.068, 1.798, 0.899);
  let last = "";
  function update(flight: Flight) {
    const coords = flight.position.toArray().map(v => v.toFixed(0));
    const key = [flight.system.id, flight.mode, flight.target.id, ...coords].join();
    if (key === last) return;
    last = key;
    const c = chart.image.getContext("2d")!;
    c.fillStyle = "#051423";
    c.fillRect(0, 0, 1024, 512);
    c.font = "bold 32px monospace";
    c.fillStyle = "#8ef7ef";
    c.fillText("NAVIGATION", 33, 51);
    c.fillText("MERIDIAN  /  01", 690, 51);
    c.fillRect(32, 77, 960, 2);
    const origin = flight.system.bodies[0].position;
    const delta = (p: typeof origin) => p.clone().sub(origin).multiplyScalar(0.074);
    for (const body of flight.system.bodies) {
      const p = delta(body.position);
      const radius = body.kind === "star" ? 22 : 6 + body.radius * 0.11;
      if (body.kind === "planet") {
        c.strokeStyle = "#30536a";
        c.lineWidth = 2;
        c.beginPath();
        c.ellipse(274, 293, Math.hypot(p.x, p.z), Math.hypot(p.x, p.z) * 0.74, 0, 0, 7);
        c.stroke();
      }
      c.shadowBlur = 14;
      c.shadowColor = c.fillStyle = body.color;
      c.beginPath();
      c.arc(274 + p.x, 293 + p.z * 0.74, radius, 0, 7);
      c.fill();
      c.shadowBlur = 0;
    }
    c.font = "bold 44px monospace";
    c.fillStyle = "#effbff";
    c.fillText(flight.system.name.toUpperCase(), 548, 161);
    c.font = "26px monospace";
    c.fillStyle = "#83f5ef";
    c.fillText("XYZ  /  Mm", 548, 221);
    c.fillText(coords.join("   "), 548, 264, 440);
    c.fillStyle = "#ffc58a";
    c.fillText(flight.mode.toUpperCase(), 548, 359);
    c.font = "bold 34px monospace";
    c.fillText((flight.anchor ?? flight.target).name, 548, 410);
    chart.needsUpdate = true;
  }
  return { update, solid: { x, z, angle, width: 1.98, depth: 0.67 },
    anchor: { id: "navigation" as const, display: surface, point: group(stand, 0, 1.85, 0) } };
}
