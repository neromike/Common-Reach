import { expect, test } from "@playwright/test";
import { inCabin, lift, walk, walkArea } from "../src/bridge/locations";
import { cabinDoorZ, hallHalfWidth, imaniDoorZ } from "../src/bridge/residential";
import { blocksCrewRoute, imaniPeriod, imaniRoutine, sampleImani } from "../src/bridge/routine";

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
