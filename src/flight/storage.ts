import { Vector3 } from "three";
import { bodies, newFlight, systems, type Flight } from "./model";
import { clearance, distance, plot, waypoint, withinRange } from "./physics";

const key = "meridian.flight";

export function encodeFlight(flight: Flight) {
  return JSON.stringify({
    version: 1, system: flight.system.id, position: flight.position.toArray(),
    attitude: flight.attitude.toArray(), target: flight.target.id,
    pin: flight.target.kind === "waypoint" ? { system: flight.target.system, xyz: flight.target.position.toArray() } : undefined,
    anchor: flight.anchor?.id, course: !!flight.course,
    tangent: flight.mode === "orbit" ? flight.velocity.toArray() : undefined,
  });
}

export function saveFlight(flight: Flight) {
  try {
    localStorage.setItem(key, encodeFlight(flight));
  } catch { /* Continue flying in memory if storage is disabled. */ }
}

function vector(v: unknown, length: number) {
  return Array.isArray(v) && v.length === length && v.every(n => Number.isFinite(n) && Math.abs(n) < 1e10);
}

export function decodeFlight(raw: string) {
  try {
    const saved = JSON.parse(raw);
    const system = systems.find(s => s.id === saved.system);
    if (saved.version !== 1 || !system || !vector(saved.position, 3) || !vector(saved.attitude, 4)) return newFlight();
    const flight = newFlight();
    flight.system = system;
    flight.position.fromArray(saved.position);
    if (system.bodies.some(b => distance(flight, b) < clearance(b) - 1e-6)) return newFlight();
    flight.attitude.fromArray(saved.attitude).normalize();
    const remote = systems.find(s => s.id === saved.pin?.system);
    flight.target = remote && vector(saved.pin.xyz, 3) ? waypoint(remote, new Vector3().fromArray(saved.pin.xyz)) :
      bodies.find(b => b.id === saved.target) ?? system.bodies[0];
    const anchor = system.bodies.find(b => b.id === saved.anchor);
    // Never apply thrust on load. Preserve the destination and replot the
    // remaining leg so the captain can inspect it before resuming a transit.
    if (saved.course) plot(flight, flight.target);
    else if (anchor && withinRange(flight, anchor)) {
      flight.anchor = anchor;
      flight.mode = anchor.kind === "station" ? "docked" : "orbit";
      if (flight.mode === "orbit" && vector(saved.tangent, 3)) {
        flight.velocity.fromArray(saved.tangent);
      }
    }
    return flight;
  } catch { return newFlight(); }
}

export function loadFlight() {
  try { return decodeFlight(localStorage.getItem(key) ?? "null"); }
  catch { return newFlight(); }
}
