import { advance, type Input } from "./physics";
import { saveFlight } from "./storage";
import type { Flight } from "./model";

export type NavView = "chart" | "helm";

// DOM controls and the keyboard share these bindings. Latch quick taps
// between frames and discard outstanding thrust on focus changes.
export const controls = [
  ["KeyA", "A", "Left"], ["KeyW", "W", "Ahead"], ["KeyD", "D", "Right"],
  ["KeyQ", "Q", "Down"], ["KeyS", "S", "Astern"], ["KeyE", "E", "Up"],
  ["ArrowLeft", "←", "Yaw left"], ["ArrowUp", "↑", "Pitch up"], ["ArrowRight", "→", "Yaw right"],
  ["KeyZ", "Z", "Roll left"], ["ArrowDown", "↓", "Pitch down"], ["KeyX", "X", "Roll right"],
] as const;

export class Pilot {
  view: NavView | null = null;
  held = new Set<string>();
  private taps = new Set<string>();
  private last = 0;
  private saved = 0;

  constructor(public flight: Flight) {}

  press(code: string) {
    this.held.add(code);
    this.taps.add(code);
  }

  release(code: string) {
    this.held.delete(code);
  }

  clear() {
    this.held.clear();
    this.taps.clear();
    this.last = 0;
    saveFlight(this.flight);
  }

  private input(): Input {
    const key = (code: string) => Number(this.held.has(code) || this.taps.has(code));
    return {
      right: key("KeyD") - key("KeyA"), forward: key("KeyW") - key("KeyS"), up: key("KeyE") - key("KeyQ"),
      pitch: key("ArrowUp") - key("ArrowDown"), yaw: key("ArrowLeft") - key("ArrowRight"),
      roll: key("KeyZ") - key("KeyX"), boost: !!(key("ShiftLeft") || key("ShiftRight")),
    };
  }

  tick(time: number) {
    const dt = this.last ? (time - this.last) / 1000 : 1 / 60;
    this.last = time;
    const before = this.flight.mode;
    const input = this.view === "helm" ? this.input() : undefined;
    advance(this.flight, dt, input);
    this.taps.clear();
    if (before !== this.flight.mode || (time - this.saved > 1000 && this.moving)) {
      saveFlight(this.flight);
      this.saved = time;
    }
  }

  get coasting() {
    const { right, up, forward } = this.input();
    return this.flight.mode === "manual" && this.flight.velocity.lengthSq() > 0 && !right && !up && !forward;
  }

  get moving() {
    return ["jump", "approach", "manual", "orbit"].includes(this.flight.mode);
  }
}
