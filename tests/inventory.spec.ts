import { test, expect } from "@playwright/test";
import { findDrop, placed, reach, useItem, withinReach, type Inventory, type ObjectInfo } from "../src/bridge/inventory";
import { lift, office } from "../src/bridge/locations";

const tree: ObjectInfo = {
  id: "orange-tree", name: "Orange tree", item: "tree", description: "A dwarf citrus tree.",
  x: 0, z: 0, y: 1.3, width: 1.6, height: 2.6, depth: 0.8,
};

test("reach follows rotated surfaces and stops at walls and lift doors", () => {
  const planter = { ...tree, angle: Math.PI / 2 };
  expect(withinReach({ x: 0, z: reach + 0.7 }, planter)).toBe(true);
  expect(withinReach({ x: reach + 0.7, z: 0 }, planter)).toBe(false);
  expect(withinReach({ x: office.x - 0.6, z: 0 }, { ...tree, x: office.x + 0.6 })).toBe(false);
  expect(withinReach({ x: 0, z: lift.z + 0.5 }, { ...tree, z: lift.z - 1 })).toBe(false);
});

test("large drops leave the center aisle clear and cannot pass through the lift or furniture", () => {
  const p = { x: 0, z: 4 };
  const spot = findDrop("lounge", p, 0, tree, []);
  expect(spot).toBeDefined();
  expect(Math.abs(spot!.x)).toBeGreaterThan(tree.width / 2 + 0.5);
  expect(findDrop("lounge", { ...p, z: lift.z + 1 }, 0, tree, [])).toBeUndefined();
  expect(findDrop("lounge", p, 0, tree, [{ ...p, width: 8, depth: 8 }])).toBeUndefined();
});

test("a carried tree and its harvested fruit keep separate identities across decks", () => {
  const items: Inventory = { [tree.id]: { room: "carried", prop: tree } };
  useItem(items, tree, "bridge");
  const fruit = items["orange-tree-fruit"];
  expect(fruit.room).toBe("carried");
  useItem(items, fruit.prop, "bridge");
  const harvested = items[tree.id].prop;
  items[tree.id].room = "quarters";
  useItem(items, harvested, "quarters");
  expect(items[fruit.prop.id].room).toBe("consumed");
  expect(placed(items, "lounge", [tree])).toEqual([]);
  expect(placed(items, "quarters", [])).toEqual([harvested]);
  expect(harvested.used).toBe(true);
  expect(tree.used).toBeUndefined();
});
