import { angleDelta } from "./path";

type Pose = { time: number; x: number; z: number; yaw: number; pace: number };

// A routine supplies its own clock and samples before and after the current
// pose. Each leg completes a stance and a swing in one cycle (milliseconds).
export function walkingGait(sample: (time: number) => Pose, cycle: number) {
  function footprint(time: number, side: number) {
    const { x, z, yaw } = sample(time);
    return { x: x + side * 0.079 * Math.cos(yaw), z: z - side * 0.079 * Math.sin(yaw), yaw };
  }

  // The stance foot is anchored in deck coordinates, even through a turn.
  // Transfer weight for a short double-support interval before rolling off
  // the toe. Stationary turns get short steps from the changing foot angles.
  function footfall(time: number, side: number) {
    const stride = time / cycle + (side < 0 ? 0.5 : 0);
    const phase = stride - Math.floor(stride);
    const contact = time - phase * cycle;
    const a = footprint(contact, side), b = footprint(contact + cycle, side);
    const turn = angleDelta(a.yaw, b.yaw);
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    const effort = Math.min(1, length / 1.28 + Math.abs(turn) * 0.43);
    const swing = Math.max(0, Math.min(1, (phase - 0.262) / 0.479));
    const t = swing * swing * (3 - 2 * swing);
    const arc = Math.sin(swing * Math.PI) ** 2 * effort;
    const yaw = a.yaw + turn * t;
    const out = side * (0.032 + 0.07 * Math.abs(turn)) * arc;
    const pulse = (center: number, width: number) =>
      Math.cos(Math.min(1, Math.abs(phase - center) / width) * Math.PI / 2) ** 2;
    const pitch = (0.57 * pulse(0.357, 0.214) - 0.266 * pulse(0.685, 0.171)) * effort;
    // Rotate about the sole contact point rather than through the floor.
    const pivot = pitch > 0 ? 0.177 : -0.068;
    const roll = pivot * (1 - Math.cos(pitch)) + 0.086 * Math.sin(pitch);
    return {
      x: a.x + (b.x - a.x) * t + out * Math.cos(yaw) + roll * Math.sin(yaw),
      z: a.z + (b.z - a.z) * t - out * Math.sin(yaw) + roll * Math.cos(yaw),
      y: 0.086 * Math.cos(pitch) + pivot * Math.sin(pitch) + 0.054 * arc,
      pitch, yaw: yaw + side * 0.067,
    };
  }

  function bodyMotion(pose: Pose) {
    const phase = pose.time / cycle * Math.PI * 2;
    const lead = angleDelta(pose.yaw, sample(pose.time + 310).yaw);
    const turn = Math.max(-1, Math.min(1, lead / 0.62));
    const weight = Math.max(pose.pace, Math.abs(turn) * 0.54);
    return {
      sway: Math.cos(phase) * weight,
      swing: -Math.sin(phase - 0.16) * weight,
      height: 0.926 - (0.027 - 0.022 * Math.cos(2 * phase)) * weight,
      turn,
    };
  }
  return { footfall, bodyMotion };
}
