import { expect, test } from "@playwright/test";
import { invite } from "../src/bridge/conversation";
import { angleDelta } from "../src/bridge/path";
import { inCabin, lift, walk, walkArea } from "../src/bridge/locations";
import { cabinDoorZ, hallHalfWidth, imaniDoorZ } from "../src/bridge/residential";
import { blocksCrewRoute, imaniGait, imaniPeriod, imaniRoutine, sampleImani } from "../src/bridge/routine";

test("crew quarters have one accessible cabin even while Imani's door is open", () => {
  const area = walkArea("quarters", []);
  for (const [side, z] of [[1, imaniDoorZ], [-1, 0.126], [-1, 4.431]]) {
    const p = { x: 0, z };
    walk(p, side * 7, 0, 1, area, 1);
    expect(Math.abs(p.x)).toBeLessThan(hallHalfWidth);
  }
  const player = { x: 0, z: 7 };
  walk(player, 0, -14, 1, area, 0);
  expect(player.z).toBeGreaterThan(cabinDoorZ);
  walk(player, 0, -6, 1, area, 1);
  expect(player.z).toBeLessThan(cabinDoorZ);
  walk(player, 0, 20, 1, area, 1);
  expect(inCabin(player)).toBe(true);
});

test("Imani walks to both rooms and changes decks only in the closed turbolift", () => {
  expect(blocksCrewRoute("lounge", 0.63, 2, 0.55)).toBe(true);
  expect(blocksCrewRoute("bridge", 0.63, 2, 0.55)).toBe(false);
  const stops: string[] = [];
  let previous = sampleImani(0);
  let stride = 0;
  for (let time = 50; time <= imaniPeriod; time += 50) {
    const p = sampleImani(time);
    stride = Math.max(stride, Math.hypot(p.x - previous.x, p.z - previous.z));
    if (p.room !== previous.room) {
      expect(previous.inCabin && p.inCabin).toBe(true);
      expect(previous.openLift || p.openLift).toBe(false);
      stops.push(p.room);
    }
    if (Math.abs(p.z - lift.z) < 0.08) expect(p.openLift).toBe(true);
    previous = p;
  }
  expect(stride).toBeLessThan(0.12);
  expect(stops).toEqual(["lounge", "quarters"]);
  expect(sampleImani(24500).z).toBeLessThan(0);
  expect(sampleImani(59000).x).toBeGreaterThan(hallHalfWidth);
  expect(sampleImani(imaniPeriod)).toEqual(sampleImani(0));
});

test("Imani can hold a shared lift and exit on her selected deck", () => {
  const route = imaniRoutine();
  route.update("quarters", 10000, true);
  const held = route.update("quarters", 14000, true);
  expect(held.inCabin && held.openLift).toBe(true);
  expect(held.room).toBe("quarters");
  route.ride("lounge");
  expect(route.update("quarters", 14400, true).openLift).toBe(false);
  expect(route.update("lounge", 15800, true).inCabin).toBe(true);
  const away = route.update("lounge", 21000, false);
  expect(away.room).toBe("lounge");
  expect(away.inCabin).toBe(false);
  expect(away.walking).toBe(true);
});

test("Imani follows the bends at walking pace and keeps moving across the routine seam", () => {
  // Cabin door, window, table approach, return to the lift and back home.
  for (const [start, end] of [[-550, 5700], [20100, 22600], [27400, 29900], [33700, 35800], [50600, 55400]]) {
    let last = sampleImani(start);
    let slowest = Infinity, fastestTurn = 0, totalTurn = 0;
    for (let t = start + 50; t <= end; t += 50) {
      const p = sampleImani(t);
      const turn = Math.abs(angleDelta(last.yaw, p.yaw));
      totalTurn += turn;
      fastestTurn = Math.max(fastestTurn, turn);
      slowest = Math.min(slowest, Math.hypot(last.x - p.x, last.z - p.z) / 0.05);
      last = p;
    }
    expect(slowest).toBeGreaterThan(0.65);
    expect(fastestTurn).toBeLessThan(0.14);
    expect(totalTurn).toBeGreaterThan(0.21);
  }
});

test("footprints hold through turns, alternate support and match across the loop", () => {
  const feet = (t: number) => [-1, 1].map(side => imaniGait.footfall(sampleImani(t).time, side));
  const planted = [0, 0], lifted = [0, 0];
  let maxStep = 0, maxLift = 0;
  let last = feet(0);
  for (let time = 10; time <= imaniPeriod; time += 10) {
    const current = feet(time);
    maxLift = Math.max(maxLift, Math.min(...current.map(f => f.y)));
    for (const [i, f] of current.entries()) {
      const travel = Math.hypot(f.x - last[i].x, f.z - last[i].z);
      maxStep = Math.max(maxStep, travel);
      if (time >= 2600 && time <= 4400) {
        if (travel < 0.00001 && f.y < 0.087) planted[i]++;
        if (f.y > 0.13) lifted[i]++;
      }
    }
    last = current;
  }
  expect(Math.min(...planted)).toBeGreaterThan(30);
  expect(Math.min(...lifted)).toBeGreaterThan(15);
  expect(maxStep).toBeLessThan(0.065);
  expect(maxLift).toBeLessThan(0.119);
  expect(feet(imaniPeriod)).toEqual(feet(0));
  expect(imaniGait.bodyMotion(sampleImani(24500)).swing).toBeCloseTo(0);
});


test("an NPC can decline before movement is interrupted", () => {
  expect(invite("imani", "quarters", false).accepted).toBe(true);
  expect(invite("off-duty", "quarters", false).accepted).toBe(false);
});

test("Imani requests both directions only when a passenger is inside the same car", () => {
  for (const [time, from, to] of [[9800, "quarters", "lounge"], [43200, "lounge", "quarters"]] as const) {
    const routine = imaniRoutine();
    routine.update(from, time, true);
    expect(routine.requestedDeck(false)).toBeUndefined();
    routine.update(from, time + 2200, true);
    expect(routine.requestedDeck(false)).toBeUndefined();
    expect(routine.requestedDeck(true)).toBeUndefined();
    routine.update(from, time + 4000, true);
    expect(routine.requestedDeck(true)).toBe(to);
    routine.ride(to);
    expect(routine.requestedDeck(true)).toBeUndefined();
    routine.update(to, time + 5600, true);
    expect(routine.requestedDeck(true)).toBeUndefined();
    expect(routine.update(to, time + 8500, false).inCabin).toBe(false);
  }
});
