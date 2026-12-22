import { walkingGait } from "./gait";
import { inCabin, lift } from "./locations";
import { angleDelta, walkingPath } from "./path";
import type { Room } from "./room";

// Only destinations have dwell times. Guide points on the way to them
// shape the route without interrupting the walk or restarting a stride.
interface Stop {
  x: number;
  z: number;
  arrive: number;
  leave: number;
  look?: number;
  rideTo?: Room;
}

export const imaniPeriod = 64000;
const phase = (ms: number) => ((ms % imaniPeriod) + imaniPeriod) % imaniPeriod;
const opening = 790;
const car = { x: 0.63, z: lift.z + 1.5 };
const outbound: Stop = { ...car, arrive: 9800, leave: 13000, rideTo: "lounge" };
const windowSeat: Stop = { x: 1.52, z: -1.97, arrive: 23500, leave: 26700, look: Math.PI - 0.28 };
const table: Stop = { x: -1.14, z: -0.6, arrive: 30600, leave: 32900, look: -Math.PI / 2 };
const inbound: Stop = { ...car, arrive: 43200, leave: 46400, rideTo: "quarters" };
const desk: Stop = { x: 5.95, z: 3.42, arrive: 57200, leave: 58900, look: Math.PI };
const berth: Stop = { x: 5.95, z: 4.94, arrive: 60600, leave: 62600, look: 0 };

function leg(room: Room, from: Stop, to: Stop, via: [number, number][] = []) {
  const path = walkingPath([from, ...via.map(([x, z]) => ({ x, z })), to]);
  const start = from.leave > to.arrive ? from.leave - imaniPeriod : from.leave;
  return { room, from, to, start, path };
}

const hall: [number, number][] = [[2.55, 4.2], [1.38, 4.46], [0.72, 5.42], [0.56, 7.7], [0.63, 9.95]];
const route = [
  leg("quarters", berth, outbound, [[4.78, 4.2], ...hall]),
  leg("lounge", outbound, windowSeat, [[0.63, 9.9], [0.52, 6.7], [0.54, 3.8], [0.65, 0.38], [1.18, -0.95]]),
  leg("lounge", windowSeat, table, [[0.83, -0.72], [0.18, -0.32]]),
  leg("lounge", table, inbound, [[-0.14, 0.16], [0.48, 1.08], [0.54, 4], [0.72, 7.7], [0.63, 10]]),
  leg("quarters", inbound, desk, [...hall.slice().reverse(), [4.75, 4.15]]),
  leg("quarters", desk, berth),
];

// Use the same curves for drop clearance as for the moving character.
export function blocksCrewRoute(deck: Room, x: number, z: number, radius: number) {
  return route.some(({ room, path }) => room === deck &&
    path.samples.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < (radius + 0.31) ** 2));
}

function turn(from: number, to: number, fraction: number) {
  const t = Math.max(0, Math.min(1, fraction));
  return from + angleDelta(from, to) * t * t * (3 - 2 * t);
}

// Sample absolute visual time. The first walk crosses the loop boundary
// partway through the cabin, so neither switching decks nor looping resets it.
export function sampleImani(timeMs: number) {
  const time = phase(timeMs);
  const t = time >= berth.leave ? time - imaniPeriod : time;
  const i = route.findIndex(({ to }) => t < to.leave);
  const { room, from, to, path, start } = route[i];
  const walking = t < to.arrive;
  let { x, z } = to;
  let yaw = path.endYaw, pace = 0;
  if (walking) {
    const dt = t - start, span = to.arrive - start;
    const ramp = Math.min(530, span / 4);
    const edge = Math.min(dt, span - dt);
    const along = edge < ramp ? edge * edge / (2 * ramp) : edge - ramp / 2;
    const travel = span - ramp;
    const progress = dt < span / 2 ? along / travel : 1 - along / travel;
    const step = path.sample(progress);
    pace = Math.min(1, edge / ramp) * Math.min(1, step.speed / (travel * 0.0013));
    ({ x, z, yaw } = step);
  } else {
    const outgoing = route[(i + 1) % route.length].path.startYaw;
    const dwell = to.leave - to.arrive;
    const dt = t - to.arrive;
    if (to.look === undefined) yaw = turn(yaw, outgoing, dt / (dwell - opening));
    else if (dt < dwell * 0.34) yaw = turn(yaw, to.look, dt / Math.min(620, dwell * 0.34));
    else yaw = turn(to.look, outgoing, 1 - (dwell - dt) / Math.min(1450, dwell * 0.66));
  }
  const traveling = !!to.rideTo && t >= to.arrive + 320 && t < to.leave - opening;
  const openLift = z > lift.z - 1.96 && !traveling;
  const aboard = inCabin({ x, z });
  const ride = to.rideTo ? to : aboard && from.rideTo ? from : undefined;
  const deck = to.rideTo && t >= (to.arrive + to.leave) / 2 ? to.rideTo : room;
  return { room: deck, time, x, z, yaw, walking, pace, inCabin: aboard, openLift, ride };
}

// An integer number of strides keeps the feet in phase at the loop seam.
export const imaniGait = walkingGait(sampleImani, imaniPeriod / 65);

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
  let ridingTogetherSince: number | undefined;
  return {
    get destination(): Room {
      if (car?.stop.rideTo) return car.stop.rideTo;
      return pose.time >= table.leave && pose.time < berth.leave ? "quarters" : "lounge";
    },
    // Holding the door alone never takes the player to another deck.
    // Give a newly boarded player time to make their own selection.
    requestedDeck(aboard: boolean) {
      if (!aboard || !car || car.destination || car.stop.rideTo === pose.room || !pose.inCabin) {
        ridingTogetherSince = undefined;
        return;
      }
      ridingTogetherSince ??= last;
      if (last - Math.max(car.centeredAt, ridingTogetherSince) >= 1700) return car.stop.rideTo;
    },
    ride(destination: Room) {
      ridingTogetherSince = undefined;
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
