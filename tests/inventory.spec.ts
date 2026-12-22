import { test, expect } from "@playwright/test";
import { carry, fullMessage, hotbar, outputDish, replicate, slotCount, decodeInventory, transferItem, findDrop, placed, reach, useItem, withinReach, type Inventory, type ObjectInfo } from "../src/bridge/inventory";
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


test("storage cannot duplicate an item, expose it on the floor or retrieve it from another cabinet", () => {
  const items: Inventory = { [tree.id]: { room: "carried", prop: tree } };
  expect(transferItem(items, tree.id, "quarters-locker")).toBe(true);
  expect(placed(items, "quarters", [tree])).toEqual([]);
  const restored = decodeInventory(JSON.stringify({ version: 2, items }));
  expect(transferItem(restored, tree.id, "quarters-dresser")).toBe(false);
  expect(transferItem(restored, tree.id, "quarters-locker")).toBe(true);
  expect(restored[tree.id].room).toBe("carried");
  expect(transferItem(restored, "unknown", "quarters-locker")).toBe(false);
});

test("previously moved trees keep their state and lose obsolete placement details", () => {
  const original = { ...tree, used: true, description: "A tree beside the desk." };
  const loaded = decodeInventory(JSON.stringify({ [tree.id]: { prop: original, room: "quarters" } }));
  expect(loaded[tree.id].prop.description).not.toContain("desk");
  expect(loaded[tree.id].prop.used).toBe(true);
  expect(loaded[tree.id].prop.z).toBe(tree.z - 12);
  const saved = decodeInventory(JSON.stringify({ version: 2, items: loaded }));
  expect(saved).toEqual(loaded);
});


test("the replicator holds one persistent serving and collecting clears the chamber", () => {
  const items: Inventory = {};
  expect(outputDish(items)).toBeUndefined();
  expect(replicate(items, "tea")).toBe(true);
  expect(replicate(items, "fruit")).toBe(false);
  const restored = decodeInventory(JSON.stringify({ version: 2, items }));
  const dish = outputDish(restored)!;
  expect(dish.item).toBe("tea");
  expect(placed(restored, "lounge", [])).toEqual([dish]);
  expect(placed(restored, "bridge", [])).toEqual([]);
  expect(carry(restored, dish)).toBe(true);
  expect(outputDish(restored)).toBeUndefined();
  expect(placed(restored, "lounge", [])).toEqual([]);
  expect(replicate(restored, "tea")).toBe(true);
  const next = outputDish(restored)!;
  expect(next.id).not.toBe(dish.id);
  expect(transferItem(restored, dish.id, "quarters-dresser")).toBe(true);
  expect(transferItem(restored, dish.id, "quarters-dresser")).toBe(true);
  useItem(restored, dish, "quarters");
  expect(hotbar(restored).every(o => !o)).toBe(true);
  expect(outputDish(restored)).toBe(next);
});

test("slots stay put and a full bar leaves fruit, dishes and stored items available", () => {
  const items: Inventory = {};
  for (let i = 0; i < slotCount; i++) {
    expect(carry(items, { ...tree, id: "tree-" + i })).toBe(true);
  }
  expect(useItem(items, items["tree-0"].prop, "bridge")).toBe(fullMessage);
  expect(items["tree-0"].prop.used).toBeUndefined();
  replicate(items, "toast");
  expect(carry(items, outputDish(items)!)).toBe(false);
  expect(outputDish(items)?.item).toBe("toast");
  transferItem(items, "tree-2", "quarters-locker");
  const restored = decodeInventory(JSON.stringify({ version: 2, items }));
  expect(hotbar(restored)[2]).toBeUndefined();
  expect(hotbar(restored)[3]?.id).toBe("tree-3");
  expect(carry(restored, outputDish(restored)!)).toBe(true);
  expect(hotbar(restored)[2]?.item).toBe("toast");
  expect(transferItem(restored, "tree-2", "quarters-locker")).toBe(false);
  expect(restored["tree-2"].room).toBe("stored");
});
