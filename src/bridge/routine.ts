import { inCabin, lift } from "./locations";
import type { Room } from "./room";

// Times in milliseconds within a repeating off-watch routine. A stop can
// include a look direction or a lift ride. Angles use the model's +Z front.
interface Stop {
  x: number;
  z: number;
  arrive: number;
  leave: number;
  look?: number;
  rideTo?: Room;
}

const cabin = { x: 0.63, z: lift.z + 1.5 };
const route: Stop[] = [
  { x: 4.9, z: 4.2, arrive: 0, leave: 0 },
  { x: 0.63, z: 4.2, arrive: 3400, leave: 4070 },
  { ...cabin, arrive: 9800, leave: 13000, rideTo: "lounge" },
  { x: 0.63, z: 0, arrive: 21600, leave: 21800 },
  { x: 1.52, z: -1.97, arrive: 23500, leave: 26700, look: Math.PI - 0.28 },
  { x: 0.63, z: 0, arrive: 28400, leave: 29000 },
  { x: -1.14, z: -0.6, arrive: 30600, leave: 32900, look: -Math.PI / 2 },
  { x: 0.63, z: 0, arrive: 34500, leave: 35000 },
  { ...cabin, arrive: 43200, leave: 46400, rideTo: "quarters" },
  { x: 0.63, z: 4.2, arrive: 52000, leave: 52600 },
  { x: 4.9, z: 4.2, arrive: 55800, leave: 56100 },
  { x: 5.95, z: 3.42, arrive: 57200, leave: 59200, look: Math.PI },
  { x: 5.95, z: 4.94, arrive: 60600, leave: 62600, look: 0 },
  { x: 4.9, z: 4.2, arrive: 63700, leave: 64000 },
];
export const imaniPeriod = route[route.length - 1].leave;
const phase = (ms: number) => ((ms % imaniPeriod) + imaniPeriod) % imaniPeriod;
const opening = 790;

// Keep newly dropped planters clear of the actual walking segments.
export function blocksCrewRoute(deck: Room, x: number, z: number, radius: number) {
  let room: Room = "quarters";
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1], b = route[i];
    room = a.rideTo ?? room;
    if (room !== deck) continue;
    const dx = b.x - a.x, dz = b.z - a.z;
    const fraction = ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1);
    const t = Math.max(0, Math.min(1, fraction));
    if (Math.hypot(x - a.x - dx * t, z - a.z - dz * t) < radius + 0.3) return true;
  }
  return false;
}

const heading = (a: Stop, b: Stop) => Math.atan2(b.x - a.x, b.z - a.z);
function turn(from: number, to: number, fraction: number) {
  const t = Math.max(0, Math.min(1, fraction));
  const delta = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + delta * t * t * (3 - 2 * t);
}

// Sample absolute time so switching decks, skipping frames or pausing the
// renderer never starts a second copy of the crew member. This is visual time
// only and deliberately independent of the campaign's watch clock.
function sample(stops: Stop[], initial: Room, t: number) {
  let room = initial;
  let i = 1;
  for (; i < stops.length; i++) {
    const stop = stops[i];
    if (stop.rideTo && t >= (stop.arrive + stop.leave) / 2) room = stop.rideTo;
    if (t < stop.leave) break;
  }
  const from = stops[i - 1], to = stops[i];
  let { x, z } = to;
  let yaw = heading(from, to), distance = 0, pace = 0;
  const walking = t < to.arrive;
  if (walking) {
    // Integrate a short acceleration and braking ramp around a constant
    // walking speed. Stride phase is a function of metres covered.
    const dt = t - from.leave, span = to.arrive - from.leave;
    const ramp = Math.min(180, span / 2);
    const edge = Math.min(dt, span - dt);
    pace = Math.min(1, edge / ramp);
    const along = edge < ramp ? edge * edge / (2 * ramp) : edge - ramp / 2;
    const f = dt < span / 2 ? along / (span - ramp) : 1 - along / (span - ramp);
    x = from.x + (to.x - from.x) * f;
    z = from.z + (to.z - from.z) * f;
    distance = Math.hypot(x - from.x, z - from.z);
  } else {
    const next = stops[i + 1] ?? stops[1];
    const outgoing = heading(to, next);
    const dwell = to.leave - to.arrive;
    const dt = t - to.arrive;
    if (to.look === undefined) yaw = turn(yaw, outgoing, dt / dwell);
    else if (dt < dwell / 2) yaw = turn(yaw, to.look, dt / 550);
    else yaw = turn(to.look, outgoing, 1 - (dwell - dt) / 800);
  }
  // Allow the doors to close, transfer decks with both doors shut, then
  // allow a full opening before stepping out of the same side of the car.
  const traveling = !!to.rideTo && t >= to.arrive + 320 && t < to.leave - opening;
  const openLift = z > lift.z - 1.96 && !traveling;
  const aboard = inCabin({ x, z });
  const ride = to.rideTo ? to : aboard && from.rideTo ? from : undefined;
  return { room, x, z, yaw, walking, distance, pace, inCabin: aboard, openLift, ride };
}

export function sampleImani(timeMs: number) {
  return sample(route, "quarters", phase(timeMs));
}

interface SharedRide {
  stop: Stop;
  centeredAt: number;
  backingUp?: boolean;
  destination?: Room;
  closing?: number;
}

// A player holding the door can share a ride. Keep the passenger in the
// physical car through intermediate stops, then rejoin the timed route.
export function imaniRoutine() {
  let offset = 0, last = 0, waitUntil = 0;
  let pose = sampleImani(0);
  let car: SharedRide | undefined;
  return {
    ride(destination: Room) {
      if (car) car.destination = destination;
      else if (pose.ride) {
        const stop = pose.ride;
        if (pose.z < lift.z - 0.1) {
          // A passenger still in the corridor waits for the next car.
          if (pose.openLift) waitUntil = last + 1750;
          return;
        }
        // Finish the boarding steps without snapping to the middle of
        // the car. If interrupted on the way out, take those steps back.
        const t = phase(last + offset);
        const backingUp = pose.room === stop.rideTo;
        const remaining = backingUp ? t - stop.leave : stop.arrive - t;
        car = { stop, centeredAt: last + remaining, backingUp, destination };
      }
    },
    update(room: Room, time: number, atLift: boolean) {
      if (waitUntil > last) offset -= Math.min(time, waitUntil) - last;
      last = time;
      const plan = sampleImani(time + offset);
      // An occupied car on the arrival deck cannot acquire a passenger
      // while its doors are open. Let them shut before changing decks.
      if (!car && atLift && pose.room !== room && plan.inCabin && plan.ride?.rideTo === room &&
        (plan.room === room || !plan.walking)) {
        if (plan.room === room) offset = (plan.ride.arrive + plan.ride.leave) / 2 - 1 - time;
        waitUntil = time + 700;
        return pose = sampleImani(time + offset);
      }
      if (time < waitUntil) {
        plan.pace = 0;
        plan.walking = false;
        plan.openLift = false;
      }
      if (!car && atLift && room === plan.room && plan.ride && plan.ride.rideTo !== room &&
        plan.inCabin && !plan.walking) {
        car = { stop: plan.ride, centeredAt: time + plan.ride.arrive - phase(time + offset) };
      }
      if (!car) return pose = plan;
      const { stop, destination } = car;
      if (destination === room) car.destination = undefined;
      if (atLift || car.destination) car.closing = undefined;
      else car.closing ??= time;
      const doorShut = car.closing !== undefined && time - car.closing >= 1000;
      const elapsed = time - car.centeredAt;
      const exit = car.backingUp ? stop.leave : stop.leave - opening;
      const t = car.backingUp ? stop.leave - Math.min(0, elapsed) : Math.min(exit, stop.arrive + elapsed);
      const arrived = room === stop.rideTo && !car.destination && t === exit;
      if (arrived || doorShut) {
        offset = (arrived ? exit : (stop.arrive + stop.leave) / 2) - time;
        car = undefined;
        return pose = sampleImani(time + offset);
      }
      pose = sampleImani(t);
      pose.room = room;
      pose.openLift = atLift && !car.destination;
      return pose;
    },
  };
}
