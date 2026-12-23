import { texture } from "./model";
import type { Flight } from "../flight/model";

export function helmDisplay() {
  const chart = texture(1024, 320, () => {});
  let last = "";
  function update(flight: Flight) {
    const coords = flight.position.toArray().map(v => v.toFixed(0));
    const key = [flight.system.id, flight.mode, flight.target.id, ...coords].join();
    if (key === last) return;
    last = key;
    const c = chart.image.getContext("2d")!;
    c.fillStyle = "#051423";
    c.fillRect(0, 0, 1024, 320);
    c.font = "bold 26px monospace";
    c.fillStyle = "#8ef7ef";
    c.fillText("NAVIGATION", 33, 39);
    c.fillText("MERIDIAN  /  01", 748, 39);
    c.fillRect(32, 55, 960, 2);
    const origin = flight.system.bodies[0].position;
    const delta = (p: typeof origin) => p.clone().sub(origin).multiplyScalar(0.067);
    for (const body of flight.system.bodies) {
      const p = delta(body.position);
      const radius = body.kind === "star" ? 22 : 6 + body.radius * 0.11;
      if (body.kind === "planet") {
        c.strokeStyle = "#30536a";
        c.lineWidth = 2;
        c.beginPath();
        c.ellipse(255, 185, Math.hypot(p.x, p.z), Math.hypot(p.x, p.z) * 0.58, 0, 0, 7);
        c.stroke();
      }
      c.shadowBlur = 14;
      c.shadowColor = c.fillStyle = body.color;
      c.beginPath();
      c.arc(255 + p.x, 185 + p.z * 0.58, radius, 0, 7);
      c.fill();
      c.shadowBlur = 0;
    }
    c.font = "bold 44px monospace";
    c.fillStyle = "#effbff";
    c.fillText(flight.system.name.toUpperCase(), 524, 120);
    c.font = "26px monospace";
    c.fillStyle = "#83f5ef";
    c.fillText("XYZ   /   Mm", 524, 162);
    c.fillText(coords.join("   "), 524, 199, 440);
    c.fillStyle = "#ffc58a";
    c.fillText(flight.mode.toUpperCase() + "  /  " + (flight.anchor ?? flight.target).name, 524, 270, 455);
    chart.needsUpdate = true;
  }
  return { map: chart, update };
}
