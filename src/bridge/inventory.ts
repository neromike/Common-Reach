import { blocksCrewRoute } from "./routine";
import { cabinDoorZ, canPlaceResidential } from "./residential";
import { bridgeStart, inCabin, inOffice, lift, office, podium, type Solid } from "./locations";
import { rooms, roomList, mealNames, type Meal, type ItemKind, type Prop, type Room } from "./room";

const storage = "meridian.inventory";
type Point = { x: number; z: number };
export type ObjectInfo = Prop & { used?: boolean };
type Entry = { prop: ObjectInfo; room: Room | "carried" | "consumed" | "stored" | "replicator"; container?: string; slot?: number };
export type Inventory = Record<string, Entry>;
export type Action = "take" | "place" | "drop" | "use" | "sit";
export const reach = 2.3;
export const useLabels: Record<ItemKind, string> = {
  tree: "Pick an orange", mug: "Drink tea", plant: "Water", orange: "Eat orange",
  book: "Read", tool: "Scan surroundings",
  toast: "Eat toast", fruit: "Eat fruit", tea: "Drink tea",
};

// Only items whose state has changed need a save entry. Unvisited rooms
// never need to be built to populate the inventory.
export function decodeInventory(raw: string): Inventory {
  const items: Inventory = {};
  try {
    const parsed = JSON.parse(raw);
    const legacy = parsed.version === undefined;
    const entries = legacy ? parsed : parsed.items;
    for (const entry of Object.values(entries) as Entry[]) {
      if (!entry) continue;
      const { room, prop, container } = entry;
      if (room === "replicator" ? !Object.hasOwn(mealNames, prop?.item ?? "") || !!outputDish(items) :
        room === "stored" ? typeof container !== "string" :
        room !== "carried" && room !== "consumed" && !roomList.includes(room)) continue;
      if (!prop?.item || !Object.hasOwn(useLabels, prop.item) || typeof prop.id !== "string" ||
        !/^[a-z0-9-]+$/i.test(prop.id) || typeof prop.name !== "string" || typeof prop.description !== "string" ||
        ![prop.x, prop.y, prop.z, prop.angle ?? 0].every(Number.isFinite) ||
        ![prop.width, prop.height, prop.depth].every(v => Number.isFinite(v) && v > 0 && v < 4)) continue;
      if (legacy) {
        // Older saves embedded the original placement in some descriptions.
        if (prop.item === "tree") prop.description = "A dwarf orange tree. Its fibrous roots draw water from a reservoir beneath the soil.";
        if (prop.id === "lounge-bar-mug" && !prop.used) prop.description = "A heavy glazed mug with a fine ceramic lip.";
        if (room === "quarters") prop.z -= 12;
        // The old café extends beyond the new hull. Recover loose items
        // rather than stranding a player's belongings inside a new wall.
        if (room === "lounge") entry.room = "carried";
      }
      items[prop.id] = entry;
    }
  } catch { /* Storage may be unavailable. Keep the session playable. */ }
  assignSlots(items);
  return items;
}

export function loadInventory(): Inventory {
  try { return decodeInventory(localStorage.getItem(storage) ?? "{}"); }
  catch { return {}; }
}

export function saveInventory(items: Inventory) {
  assignSlots(items);
  try { localStorage.setItem(storage, JSON.stringify({ version: 2, items })); }
  catch { /* Inventory remains in memory. */ }
}

// Preserve slot numbers as other items are used or put away. Older saves
// can have more than eight items. Their extras remain accessible via Nearby.
export const slotCount = 8;
export function hotbar(items: Inventory) {
  const slots = Array<ObjectInfo | undefined>(slotCount).fill(undefined);
  const pending: Entry[] = [];
  for (const entry of Object.values(items)) {
    if (entry.room !== "carried") continue;
    const n = entry.slot;
    if (n !== undefined && Number.isInteger(n) && n >= 0 && n < slotCount && !slots[n]) slots[n] = entry.prop;
    else pending.push(entry);
  }
  for (const entry of pending) {
    const n = slots.indexOf(undefined);
    if (n < 0) break;
    slots[n] = entry.prop;
  }
  return slots;
}

function assignSlots(items: Inventory) {
  hotbar(items).forEach((prop, i) => { if (prop) items[prop.id].slot = i; });
}

export const fullMessage = "All eight slots are full. Drop or store something first.";
export function carry(items: Inventory, prop: ObjectInfo) {
  const slot = hotbar(items).indexOf(undefined);
  if (slot < 0) return false;
  items[prop.id] = { prop, room: "carried", slot };
  return true;
}

export const outputDish = (items: Inventory) => Object.values(items).find(o => o.room === "replicator")?.prop;

export const recipes: Record<Meal, { description: string; height: number }> = {
  toast: { description: "Warm sourdough with orange marmalade and a little sea salt.", height: 0.132 },
  fruit: { description: "A chilled bowl of pear slices, green grapes and strawberries.", height: 0.218 },
  tea: { description: "A pot of black tea steeped with orange peel.", height: 0.278 },
};

export function replicate(items: Inventory, meal: Meal) {
  if (outputDish(items)) return false;
  let index = 1;
  while (items["serving-" + index]) index++;
  const id = "serving-" + index;
  const { height, description } = recipes[meal];
  const prop: ObjectInfo = {
    id, item: meal, name: mealNames[meal], description, width: 0.44, height, depth: 0.44,
    x: 4.025, y: 1.157 + height / 2, z: 5.86, angle: -Math.PI / 2,
  };
  items[id] = { prop, room: "replicator" };
  return true;
}

// Only items already carried or inside this exact container can move.
export function transferItem(items: Inventory, id: string, container: string) {
  const entry = items[id];
  if (entry?.room === "carried") {
    items[id] = { prop: entry.prop, room: "stored", container };
    return true;
  }
  if (entry?.room === "stored" && entry.container === container) {
    return carry(items, entry.prop);
  }
  return false;
}

export function placed(items: Inventory, deck: Room, defaults: Prop[]): ObjectInfo[] {
  return [...defaults.filter(p => !Object.hasOwn(items, p.id)),
    ...Object.values(items).filter(entry => entry.room === deck || (deck === "lounge" && entry.room === "replicator")).map(entry => entry.prop)];
}

// Only seats with a table in front of them offer a place setting. The
// tabletop's local frame also works in rooms rotated relative to the ship.
export function placeSetting(seat: Prop, objects: ObjectInfo[]) {
  if (seat.seat === undefined) return;
  const yaw = seat.seat;
  return objects.flatMap(table => (table.settings ?? []).map(offset => {
    const c = Math.cos(table.angle ?? 0), s = Math.sin(table.angle ?? 0);
    return { x: table.x + offset.x * c + offset.z * s, y: table.y + table.height / 2,
      z: table.z + offset.z * c - offset.x * s };
  })).filter(p => {
    const dx = p.x - seat.x, dz = p.z - seat.z;
    const forward = -dx * Math.sin(yaw) - dz * Math.cos(yaw);
    return forward > 0 && forward < 1.45 && Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) < 0.68 &&
      !objects.some(o => o.item && Math.abs(o.y - o.height / 2 - p.y) < 0.05 && distanceTo(p, o) < 0.23);
  }).sort((a, b) => Math.hypot(a.x - seat.x, a.z - seat.z) - Math.hypot(b.x - seat.x, b.z - seat.z))[0];
}

export function distanceTo(p: Point, o: Solid) {
  const c = Math.cos(o.angle ?? 0), s = Math.sin(o.angle ?? 0);
  const dx = p.x - o.x, dz = p.z - o.z;
  return Math.hypot(Math.max(0, Math.abs(c * dx - s * dz) - o.width / 2),
    Math.max(0, Math.abs(s * dx + c * dz) - o.depth / 2));
}

export function sameArea(deck: Room, p: Point, o: Point) {
  if (deck === "quarters") return (p.z < cabinDoorZ) === (o.z < cabinDoorZ);
  return deck !== "bridge" || inOffice(p) === inOffice(o);
}

export function withinReach(p: Point, o: Prop, deck: Room = "bridge") {
  return !inCabin(p) && sameArea(deck, p, o) && distanceTo(p, o) <= reach;
}

// Try the floor in front of the player first. Keep every doorway, seat,
// spawn point and the central approach to the lift clear of obstructions.
export function findDrop(deck: Room, p: Point, yaw: number, item: Prop, occupied: Solid[]) {
  if (inCabin(p) || p.z > lift.z - 1.2) return;
  const bounds = rooms[deck];
  const radius = Math.hypot(item.width, item.depth) / 2 + 0.04;
  const big = item.height > 0.4;
  for (const d of big ? [1.72, 1.45, 2.11] : [1.42, 1.08, 0.76]) {
    for (const offset of [0, -0.4, 0.4, -0.86, 0.86, -1.32, 1.32, -1.9, 1.9, Math.PI]) {
      const x = p.x - Math.sin(yaw + offset) * d;
      const z = p.z - Math.cos(yaw + offset) * d;
      if (!sameArea(deck, p, { x, z })) continue;
      if (deck === "quarters" && !canPlaceResidential(x, z, radius)) continue;
      if (inOffice(p)) {
        if (x < office.x + radius + 0.52 || x > office.x + office.length - radius - 0.46 ||
          Math.abs(z - office.z) > office.halfWidth - radius - 0.46) continue;
      } else {
        if (Math.abs(x) > bounds.halfWidth - radius - 0.55 || z < bounds.front + radius + 0.53 ||
          z > lift.z - 1.75 - radius) continue;
        if (deck === "bridge" && (Math.hypot(x - podium.x, z - podium.z) < radius + podium.radius ||
          (x > office.x - radius - 1.25 && Math.abs(z - office.z) < office.halfDoor + radius))) continue;
        if (big && (Math.abs(x) < radius + 0.52 ||
          deck === "bridge" && Math.hypot(x - bridgeStart.x, z - bridgeStart.z) < radius + 0.4)) continue;
      }
      if (big && blocksCrewRoute(deck, x, z, radius)) continue;
      if (occupied.some(o => distanceTo({ x, z }, o) < radius)) continue;
      return { ...item, x, y: item.height / 2, z, angle: yaw + offset };
    }
  }
}

export function useItem(items: Inventory, prop: ObjectInfo, deck: Room) {
  const name = rooms[deck].name;
  const room = items[prop.id]?.room ?? deck;
  switch (prop.item) {
    case "tree": {
      if (prop.used) return "The remaining oranges need more time to ripen.";
      const fruit = { id: prop.id + "-fruit", name: "Fresh orange", item: "orange" as const,
        description: "A sweet, thin-skinned orange grown aboard Meridian. The stem still smells of blossom.",
        width: 0.14, height: 0.14, depth: 0.14, x: 0, y: 0, z: 0 };
      if (!carry(items, fruit)) return fullMessage;
      items[prop.id] = { ...items[prop.id], room, prop: { ...prop, used: true } };
      return "You twist the ripe orange off its stem and put it in your inventory.";
    }
    case "toast":
    case "tea":
    case "fruit":
      delete items[prop.id];
      return { toast: "You finish the toast. The marmalade has a bitter edge.",
        fruit: "You finish the bowl of chilled fruit.", tea: "You drink the tea. A hint of orange lingers." }[prop.item];
    case "orange":
      items[prop.id] = { room: "consumed", prop };
      return "The orange is sharp and sweet. A trace of citrus oil lingers on your hands.";
    case "mug":
      if (prop.used) return "The mug is empty.";
      items[prop.id] = { ...items[prop.id], room, prop: { ...prop, used: true, description: "An empty ceramic mug. It still smells faintly of tea." } };
      return "You finish the warm tea.";
    case "plant":
      items[prop.id] = { ...items[prop.id], room, prop: { ...prop, used: true, description: "Drops of water cling to the succulent’s waxy leaves. The soil is damp." } };
      return prop.used ? "The soil is still damp." : "You press the watering bulb until the roots darken.";
    case "tool":
      items[prop.id] = { ...items[prop.id], room, prop: { ...prop, used: true } };
      return name + " · " + ({
        bridge: "Glass vibration matches the steady hum of the attitude thrusters.",
        workroom: "The strongest field is at the shielded receiver coils.",
        quarters: "A faint trickle of heat comes from the bedside lamp.",
        lounge: "The air sampler picks up citrus oils and toasted grain near the replicator.",
      })[deck];
    case "book":
      return "Field Atlas  /  Caelus. The rings are countless separate pieces of ice. From the inner moons they look like a bright road that never gets closer.";
  }
}
