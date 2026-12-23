import { expect, test } from "@playwright/test";
import { Line3, Vector3 } from "three";
import { bodies, newFlight, systems, systemOf, type Flight } from "../src/flight/model";
import { advance, align, capture, clearance, distance, engage, plot, stopFlight, waypoint, withinRange } from "../src/flight/physics";
import { decodeFlight, encodeFlight } from "../src/flight/storage";

const idle = { forward: 0, right: 0, up: 0, pitch: 0, yaw: 0, roll: 0, boost: false };
const ahead = { ...idle, forward: 1, boost: true };
function arrive(flight: Flight) {
  for (let frame = 0; frame < 100 && flight.course; frame++) advance(flight, 0.25);
  expect(flight.course).toBeUndefined();
  expect(flight.anchor).toBe(flight.target);
  expect(flight.mode).toBe(flight.target.kind === "station" ? "docked" : "orbit");
}

test("local courses and drive arrivals clear every body and reach orbit or dock", () => {
  const ship = newFlight();
  // Force a direct line through the star before touring the catalogue.
  const [star, first] = ship.system.bodies;
  ship.position.copy(star.position).multiplyScalar(2).sub(first.position);
  for (const [index, target] of [first, ...bodies].entries()) {
    const origin = ship.position.clone();
    const jump = target.system !== ship.system.id;
    plot(ship, target);
    advance(ship, 0.5);
    expect(ship.position).toEqual(origin);
    const { path } = ship.course!;
    if (!index) expect(path.length).toBeGreaterThan(2);
    if (!jump) expect(path[0]).toEqual(origin);
    for (let i = 1; i < path.length; i++) {
      const leg = new Line3(path[i - 1], path[i]);
      for (const body of systemOf(target).bodies) {
        const closest = leg.closestPointToPoint(body.position, true, new Vector3());
        expect(closest.distanceTo(body.position), target.name).toBeGreaterThanOrEqual(clearance(body) - 1e-5);
      }
    }
    engage(ship);
    expect(ship.mode).toBe(jump ? "jump" : "approach");
    if (jump) {
      advance(ship, 0.5, ahead);
      expect(ship.position).toEqual(origin);
      expect(ship.mode).toBe("jump");
    }
    arrive(ship);
    expect(ship.system).toBe(systemOf(target));
    const radius = distance(ship, target), at = ship.position.clone();
    expect(withinRange(ship, target)).toBe(true);
    advance(ship, 0.5);
    expect(distance(ship, target)).toBeCloseTo(radius, 6);
    expect(ship.position.equals(at)).toBe(target.kind === "station");
  }
});

test("manual thrust takes over a local approach in both directions of every axis", () => {
  for (const [control, axis, rotation] of [
    ["right", "x", false], ["up", "y", false], ["forward", "z", false],
    ["pitch", "x", true], ["yaw", "y", true], ["roll", "z", true],
  ] as const) {
    for (const sign of [-1, 1]) {
      const ship = newFlight();
      capture(ship, ship.target);
      advance(ship, 0.1, { ...idle, [control]: sign });
      expect(ship.mode).toBe("manual");
      expect(ship.course).toBeUndefined();
      const value = rotation ? ship.attitude[axis] : ship.position[axis];
      expect(Math.sign(value), control).toBe(control === "forward" ? -sign : sign);
      expect(decodeFlight(encodeFlight(ship)).mode).toBe("hold");
    }
  }
});

test("releasing boost, turning and leaving the helm preserve momentum until braking", () => {
  const ship = newFlight();
  advance(ship, 0.5, { ...idle, right: 1, boost: true });
  const v = ship.velocity.clone(), at = ship.position.clone();
  expect(v.length()).toBeGreaterThan(112);
  advance(ship, 0.25, idle);
  advance(ship, 0.25, { ...idle, yaw: 1 });
  advance(ship, 0.5);
  expect(ship.velocity).toEqual(v);
  expect(ship.position.distanceTo(at.add(v))).toBeLessThan(1e-8);
  advance(ship, 0.1, { ...idle, right: -1 });
  expect(ship.velocity.length()).toBeLessThan(v.length());
  stopFlight(ship);
  expect(ship.velocity.length()).toBe(0);
});

test("boosted flight follows the bow and stops outside every protected radius", () => {
  for (const body of bodies) {
    const ship = newFlight();
    ship.system = systemOf(body);
    ship.target = body;
    ship.position.copy(body.position).add(new Vector3(1, 2, 3).setLength(clearance(body) + 240));
    align(ship);
    for (let frame = 0; frame < 20; frame++) {
      advance(ship, 0.5, ahead);
      expect(distance(ship, body)).toBeGreaterThanOrEqual(clearance(body) - 1e-6);
    }
    expect(distance(ship, body), body.name).toBeCloseTo(clearance(body), 5);
  }
});

test("a fast coast hits the near side of a station without reversing through its centre", () => {
  const ship = newFlight();
  const station = ship.system.bodies.find(body => body.kind === "station")!;
  ship.mode = "manual";
  ship.position.copy(station.position).add(new Vector3(0, 0, clearance(station) + 0.01));
  ship.velocity.set(0, 0, -620);
  advance(ship, 0.1);
  expect(ship.position.z - station.position.z).toBeCloseTo(clearance(station), 6);
  expect(ship.velocity.length()).toBe(0);
});

test("capture requires local proximity and cancelling an approach holds position", () => {
  const ship = newFlight();
  capture(ship, systems[1].bodies[0]); // Same coordinates, different system.
  capture(ship, ship.system.bodies.find(b => b.kind === "station")!);
  expect(ship.mode).toBe("hold");
  capture(ship, ship.target);
  expect(ship.mode).toBe("approach");
  advance(ship, 0.5);
  const at = ship.position.clone();
  stopFlight(ship);
  advance(ship, 0.5);
  expect(ship.position).toEqual(at);
  expect(ship.course).toBeUndefined();
});

test("reload parks an active course, preserves orbital motion and rejects unsafe coordinates", () => {
  const ship = newFlight();
  plot(ship, systems[1].bodies[1]);
  engage(ship);
  advance(ship, 0.5);
  const resumed = decodeFlight(encodeFlight(ship));
  expect(resumed.mode).toBe("plotted");
  expect(resumed.target).toBe(ship.target);
  engage(resumed);
  arrive(resumed);
  advance(resumed, 0.25);
  const orbit = decodeFlight(encodeFlight(resumed));
  advance(orbit, 0.5);
  advance(resumed, 0.5);
  expect(orbit.position.distanceTo(resumed.position)).toBeLessThan(1e-6);
  expect(orbit.attitude.angleTo(resumed.attitude)).toBeLessThan(1e-6);
  orbit.position.copy(orbit.target.position);
  expect(decodeFlight(encodeFlight(orbit))).toEqual(newFlight());
});


test("chart pins stop in open space and protected points select a safe approach", () => {
  const f = newFlight();
  const sun = f.system.bodies[0];
  expect(waypoint(f.system, sun.position)).toBe(sun);
  capture(f, f.target);
  arrive(f);
  const point = new Vector3(-3320, 0, 1730);
  plot(f, waypoint(f.system, point));
  expect(f.course?.departure).toBe("Caelus");
  const resumed = decodeFlight(encodeFlight(f));
  engage(resumed);
  for (let i = 0; i < 80; i++) advance(resumed, 0.25);
  expect(resumed.mode).toBe("hold");
  expect(resumed.position.distanceTo(point)).toBeLessThan(1e-6);
  expect(resumed.velocity.length()).toBe(0);
});
