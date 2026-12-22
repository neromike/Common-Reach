import { amber, cream, cyan, graphite, light, slate } from "./finishes";
import { decal, group, Model, texture } from "./model";
import type { Readouts } from "./instruments";
import type { RoomPlan } from "./room";

// Dedicated watch displays stay visible when the four desks are reassigned.
function board(m: Model, plan: RoomPlan, side: number) {
  const plot = side < 0;
  const x = side * 4.49, z = -4.33, angle = -side * 0.54;
  const unit = group(m.root, x, 0, z);
  unit.rotation.y = angle;
  plan.solids.push({ x, z, width: 2.48, depth: 0.73, angle });
  m.pool(unit, 0, 0.99, 0, 0.01, 0, 4.35, 2.24).rotation.x = -Math.PI / 2;
  m.box(unit, graphite, 0, 0.077, 0, 2.15, 0.154, 0.73, 0.065);
  m.box(unit, cream, 0, 0.58, -0.02, 1.99, 0.89, 0.51, 0.104);
  m.box(unit, slate, 0, 0.67, 0.167, 1.69, 0.46, 0.18, 0.07);
  m.strip(unit, light, 0, 0.79, 0.257, 1.46, 0.023, 0.016);
  m.box(unit, graphite, 0, 1.013, 0, 2.48, 0.14, 0.72, 0.064);
  m.strip(unit, plot ? cyan : amber, 0, 1.024, 0.36, 2.28, 0.024, 0.015);
  m.box(unit, slate, 0, 1.684, -0.038, 2.45, 1.37, 0.23, 0.087);
  m.box(unit, graphite, 0, 1.68, 0.038, 2.39, 1.3, 0.115, 0.055);
  for (const s of [-1, 1]) {
    m.box(unit, cream, s * 1.199, 1.64, 0, 0.116, 1.33, 0.31, 0.048);
    m.strip(unit, light, s * 1.199, 1.61, 0.156, 0.022, 0.86, 0.014);
  }
  const screen = texture(1024, 512, () => {});
  const surface = decal(unit, screen, 0, 1.69, 0.097, 2.24, 1.12);
  plan.spots.push({ id: plot ? "plot" : "systems", x, y: 2.19, z, surface });
  return (data: Readouts) => {
    const c = screen.image.getContext("2d")!;
    const tint = plot ? "#70f6ff" : "#ffbc75";
    c.fillStyle = "#071927";
    c.fillRect(0, 0, 1024, 512);
    c.fillStyle = tint;
    c.font = "bold 32px monospace";
    c.fillText(plot ? "01   /   KEPLER APPROACH" : "02   /   RANGE SYSTEMS", 34, 53);
    c.fillText(data.time, 878, 53);
    c.fillRect(32, 77, 960, 2);
    c.fillStyle = "#0b2b43";
    c.fillRect(29, 102, 476, 377);
    c.strokeStyle = "#4b8397";
    c.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.arc(268, 290, 38 + i * 43, 0, 2 * Math.PI);
      c.stroke();
    }
    if (plot) {
      c.beginPath();
      c.moveTo(44, 290); c.lineTo(489, 290);
      c.moveTo(268, 111); c.lineTo(268, 469);
      c.stroke();
      c.save();
      c.translate(268, 290);
      if (data.offset) c.rotate(-Math.PI / 6);
      c.strokeStyle = c.fillStyle = tint;
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(0, 0); c.lineTo(155, 0); c.stroke();
      c.beginPath();
      c.moveTo(139, -17); c.lineTo(174, 0); c.lineTo(139, 17); c.fill();
      c.restore();
    } else {
      c.strokeStyle = tint;
      c.lineWidth = 27;
      c.beginPath();
      c.arc(268, 290, 142, -Math.PI / 2, (data.heat / 50 - 0.5) * Math.PI);
      c.stroke();
      c.font = "bold 69px monospace";
      c.textAlign = "center";
      c.fillText(data.heat + "%", 268, 312);
      c.textAlign = "left";
    }
    const rows = plot ? [["SABLE", data.slot], ["DEPARTURE", data.completed ? "FILED" : data.remaining + " MIN"],
      ["HELM", data.offset ? "30° OFFSET" : "ON AXIS"]] :
      [["ACTIVE LOAD", data.activePower + " kW"], ["REFERENCE", data.isolated ? "ISOLATED" : "SHARED"],
        ["SCOUT", data.scoutRecovered ? "CHARGING" : "DOCKED"]];
    rows.forEach(([label, value], i) => {
      c.fillStyle = tint;
      c.font = "27px monospace";
      c.fillText(label, 550, 147 + i * 126);
      c.fillStyle = "#ecf6ff";
      c.font = "bold 55px monospace";
      c.fillText(value, 550, 208 + i * 126);
    });
    screen.needsUpdate = true;
  };
}

export function statusBoards(m: Model): RoomPlan {
  const plan: RoomPlan = { solids: [], spots: [] };
  const updatePlot = board(m, plan, -1);
  const updateSystems = board(m, plan, 1);
  plan.update = data => { updatePlot(data); updateSystems(data); };
  return plan;
}
