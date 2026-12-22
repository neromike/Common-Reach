import { Euler, Line3, Matrix4, Quaternion, Vector3 } from "three";
import { systemOf, type Flight, type Body, type System, type Course } from "./model";

const up = new Vector3(0, 1, 0);
export const clearance = (body: Body) => body.radius * (body.rings ? 2.2 : body.kind === "star" ? 1.8 :
  body.kind === "station" ? 2 : 1.3);
const approachRadius = (body: Body) => body.radius * (body.kind === "station" ? 2.8 : body.rings ? 4.3 : 3.6);
export const distance = (flight: Flight, body: Body) => flight.position.distanceTo(body.position);

export function withinRange(flight: Flight, body: Body) {
  return body.kind !== "waypoint" && flight.system.id === body.system && distance(flight, body) <= Math.max(body.radius * 9, 45);
}

export function nearest(flight: Flight) {
  return flight.system.bodies.reduce((a, b) =>
    distance(flight, a) - a.radius < distance(flight, b) - b.radius ? a : b);
}

// A chart pin holds the ship's current altitude in local space. A pin
// inside an exclusion zone selects the body for a safe approach instead.
export function waypoint(system: System, position: Vector3): Body {
  const blocked = system.bodies.find(b => position.distanceTo(b.position) <= clearance(b));
  return blocked ?? { id: "waypoint", name: "Waypoint", system: system.id, kind: "waypoint",
    surface: "pin", color: "#ffc179", radius: 0, position };
}

export function departureName(flight: Flight) {
  if (flight.anchor) return flight.anchor.name;
  const body = nearest(flight);
  return distance(flight, body) < Math.max(body.radius * 10, 160) ? "Near " + body.name : "Open space";
}

export function locationReport(flight: Flight) {
  const { mode, anchor, target } = flight;
  if (mode === "jump") return "We’re jumping from " + flight.system.name + " to " + systemOf(target).name + ".";
  const where = mode === "approach" ? "approaching " + target.name : mode === "orbit" ? "orbiting " + anchor?.name :
    mode === "docked" ? "docked at " + anchor?.name : "in the " + flight.system.name + " system";
  return "We’re " + where + ". Our " + flight.system.name + " coordinates in megametres are " +
    flight.position.toArray().map(n => n.toFixed(1)).join(", ") + ".";
}

function perpendicular(v: Vector3) {
  return new Vector3().crossVectors(v, Math.abs(v.y) < 0.95 ? up : new Vector3(1, 0, 0)).normalize();
}

// Split any chord crossing a protected sphere at a safe point on its
// perpendicular. Recheck both new legs, including their other obstacles.
function safePath(system: System, start: Vector3, end: Vector3) {
  const path = [start, end];
  for (let i = 1; i < path.length;) {
    const segment = new Line3(path[i - 1], path[i]);
    const offset = new Vector3();
    const obstacle = system.bodies.find(body => {
      segment.closestPointToPoint(body.position, true, offset).sub(body.position);
      return offset.length() < clearance(body) - 0.00001;
    });
    if (!obstacle) { i++; continue; }
    if (offset.lengthSq() < 0.0001) offset.copy(perpendicular(segment.delta(new Vector3()).normalize()));
    path.splice(i, 0, obstacle.position.clone().add(offset.setLength(clearance(obstacle) * 1.28)));
  }
  return path;
}

export function plan(flight: Flight, target: Body): Course {
  const from = flight.system;
  const origin = flight.position.clone();
  const system = systemOf(target);
  const lightYears = from.location.distanceTo(system.location);
  const jump = lightYears ? 2.8 + lightYears * 0.16 : 0;
  const start = jump ? system.bodies[0].position.clone()
    .add(from.location.clone().sub(system.location).setLength(3650)) : origin;
  const end = target.position.clone().add(start.clone().sub(target.position).setLength(approachRadius(target)));
  const path = safePath(system, start, end);
  const length = path.slice(1).reduce((d, p, i) => d + p.distanceTo(path[i]), 0);
  return { origin, from, departure: departureName(flight), target, path, length, jump, elapsed: 0,
    duration: jump + Math.min(14, 2 + Math.sqrt(length) * 0.128) };
}

export function stopFlight(flight: Flight) {
  flight.mode = "hold";
  flight.course = undefined;
  flight.anchor = undefined;
  flight.velocity.setScalar(0);
}

export function plot(flight: Flight, target: Body) {
  const course = plan(flight, target);
  stopFlight(flight);
  flight.target = target;
  flight.course = course;
  flight.mode = "plotted";
}

export function engage(flight: Flight) {
  if (flight.mode === "plotted" && flight.course) flight.mode = flight.course.jump ? "jump" : "approach";
}

export function capture(flight: Flight, target: Body) {
  if (!withinRange(flight, target) || flight.mode === "jump") return;
  plot(flight, target);
  engage(flight);
}

function attitudeFor(flight: Flight, body: Body) {
  return new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(flight.position, body.position, up));
}

export function align(flight: Flight) {
  if (flight.target.system !== flight.system.id || flight.mode === "jump") return;
  if (distance(flight, flight.target) > 1e-5) flight.attitude.copy(attitudeFor(flight, flight.target));
}

function along(course: Course, progress: number) {
  let remaining = course.length * progress;
  const { path } = course;
  for (let i = 1; i < path.length; i++) {
    const span = path[i].distanceTo(path[i - 1]);
    if (remaining < span) return path[i - 1].clone().lerp(path[i], remaining / span);
    remaining -= span;
  }
  return path[path.length - 1];
}

function follow(flight: Flight, dt: number) {
  const route = flight.course!;
  route.elapsed = Math.min(route.duration, route.elapsed + dt);
  if (route.elapsed < route.jump) return;
  if (flight.mode === "jump") {
    flight.system = systemOf(route.target);
    flight.position.copy(route.path[0]);
    flight.mode = "approach";
    align(flight);
  }
  const u = (route.elapsed - route.jump) / (route.duration - route.jump);
  // Cubic easing brakes at the actual orbit insertion point, even on
  // multi-leg routes. The plotted polyline is the trajectory we follow.
  const next = along(route, u * u * (3 - 2 * u));
  flight.velocity.subVectors(next, flight.position).divideScalar(dt);
  flight.position.copy(next);
  if (distance(flight, route.target) > 1e-5) flight.attitude.rotateTowards(attitudeFor(flight, route.target), 1.85 * dt);
  if (u >= 1) {
    if (route.target.kind === "waypoint") return stopFlight(flight);
    flight.mode = route.target.kind === "station" ? "docked" : "orbit";
    flight.anchor = route.target;
    flight.velocity.setScalar(0);
    flight.course = undefined;
    align(flight);
  }
}

function orbit(flight: Flight, dt: number) {
  const anchor = flight.anchor!;
  const offset = flight.position.clone().sub(anchor.position);
  // Preserve the inclined plane chosen at capture, including polar approaches.
  const axis = flight.velocity.lengthSq() ? offset.clone().cross(flight.velocity).normalize() :
    perpendicular(offset.clone().normalize()).cross(offset).normalize();
  offset.applyAxisAngle(axis, dt * 0.064);
  flight.velocity.crossVectors(axis, offset).multiplyScalar(0.064);
  flight.position.copy(anchor.position).add(offset);
  flight.attitude.premultiply(new Quaternion().setFromAxisAngle(axis, dt * 0.064));
}

export interface Input {
  right: number; up: number; forward: number;
  pitch: number; yaw: number; roll: number; boost: boolean;
}

function manual(flight: Flight, dt: number, input: Input) {
  if (input.pitch || input.yaw || input.roll || input.forward || input.right || input.up) {
    if (flight.mode !== "manual") stopFlight(flight);
    flight.mode = "manual";
  }
  if (flight.mode !== "manual") return;
  const { position, attitude, velocity } = flight;
  const turn = new Euler(input.pitch * dt, input.yaw * dt, input.roll * dt, "YXZ");
  attitude.multiply(new Quaternion().setFromEuler(turn)).normalize();
  const body = nearest(flight);
  const gap = distance(flight, body) - clearance(body);
  const speed = Math.min(input.boost ? 620 : 112, 4 + gap * 0.86);
  const thrust = new Vector3(input.right, input.up, -input.forward).clampLength(0, 1)
    .applyQuaternion(attitude).multiplyScalar(speed);
  velocity.lerp(thrust, 1 - Math.exp(-dt * 5.5)).clampLength(0, speed);
  if (velocity.lengthSq() < 0.0001) velocity.setScalar(0);
  position.addScaledVector(velocity, dt);
  const normal = position.clone().sub(body.position);
  if (normal.length() < clearance(body)) {
    position.copy(body.position).add(normal.setLength(clearance(body)));
    velocity.projectOnPlane(normal.normalize());
  }
}

export function advance(flight: Flight, elapsed: number, input?: Input) {
  // Small bounded substeps keep even boosted motion outside solid bodies.
  for (let time = Math.min(elapsed, 0.5); time > 1e-8;) {
    const dt = Math.min(time, 1 / 60);
    if (input && flight.mode !== "jump") manual(flight, dt, input);
    if (flight.mode === "jump" || flight.mode === "approach") follow(flight, dt);
    else if (flight.mode === "orbit") orbit(flight, dt);
    time -= dt;
  }
}
