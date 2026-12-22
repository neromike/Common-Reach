import { inCabin, inOffice, lift, office, podium, type Solid } from "./locations";
import { rooms, roomList, type ItemKind, type Prop, type Room } from "./room";

const storage = "meridian.inventory";
type Point = { x: number; z: number };
export type ObjectInfo = Prop & { used?: boolean };
type Entry = { prop: ObjectInfo; room: Room | "carried" | "consumed" };
export type Inventory = Record<string, Entry>;
export type Action = "take" | "drop" | "use" | "sit";
export const reach = 2.3;
export const useLabels: Record<ItemKind, string> = {
  tree: "Pick an orange", mug: "Drink tea", plant: "Water", orange: "Eat orange",
  book: "Read", tool: "Scan surroundings",
};

// Only items whose state has changed need a save entry. Unvisited rooms
// never need to be built to populate the inventory.
export function loadInventory(): Inventory {
  const items: Inventory = {};
  try {
    const parsed = JSON.parse(localStorage.getItem(storage) ?? "{}");
    for (const { room, prop } of Object.values(parsed) as Entry[]) {
      if (room !== "carried" && room !== "consumed" && !roomList.includes(room)) continue;
      if (!prop?.item || !Object.hasOwn(useLabels, prop.item) || typeof prop.id !== "string" ||
        !/^[a-z0-9-]+$/i.test(prop.id) || typeof prop.name !== "string" || typeof prop.description !== "string" ||
        ![prop.x, prop.y, prop.z, prop.angle ?? 0].every(Number.isFinite) ||
        ![prop.width, prop.height, prop.depth].every(v => Number.isFinite(v) && v > 0 && v < 4)) continue;
      items[prop.id] = { room, prop };
    }
  } catch { /* Storage may be unavailable. Keep the session playable. */ }
  return items;
}

export function saveInventory(items: Inventory) {
  try { localStorage.setItem(storage, JSON.stringify(items)); }
  catch { /* Inventory remains in memory. */ }
}

export function placed(items: Inventory, deck: Room, defaults: Prop[]): ObjectInfo[] {
  return [...defaults.filter(p => !Object.hasOwn(items, p.id)),
    ...Object.values(items).filter(entry => entry.room === deck).map(entry => entry.prop)];
}

export function distanceTo(p: Point, o: Solid) {
  const c = Math.cos(o.angle ?? 0), s = Math.sin(o.angle ?? 0);
  const dx = p.x - o.x, dz = p.z - o.z;
  return Math.hypot(Math.max(0, Math.abs(c * dx - s * dz) - o.width / 2),
    Math.max(0, Math.abs(s * dx + c * dz) - o.depth / 2));
}

export function withinReach(p: Point, o: Prop) {
  return !inCabin(p) && inOffice(p) === inOffice(o) && distanceTo(p, o) <= reach;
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
      if (inOffice(p)) {
        if (x < office.x + radius + 0.52 || x > office.x + office.length - radius - 0.46 ||
          Math.abs(z - office.z) > office.halfWidth - radius - 0.46) continue;
      } else {
        if (Math.abs(x) > bounds.halfWidth - radius - 0.55 || z < bounds.front + radius + 0.53 ||
          z > lift.z - 1.75 - radius) continue;
        if (deck === "bridge" && (Math.hypot(x, z - podium.z) < radius + podium.radius ||
          (x > office.x - radius - 1.25 && Math.abs(z - office.z) < office.halfDoor + radius))) continue;
        if (big && (Math.abs(x) < radius + 0.52 ||
          deck === "bridge" && Math.hypot(x + 1.62, z - bounds.start) < radius + 0.4)) continue;
      }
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
      items[fruit.id] = { room: "carried", prop: fruit };
      items[prop.id] = { room, prop: { ...prop, used: true } };
      return "You twist the ripe orange off its stem and put it in your inventory.";
    }
    case "orange":
      items[prop.id] = { room: "consumed", prop };
      return "The orange is sharp and sweet. A trace of citrus oil lingers on your hands.";
    case "mug":
      if (prop.used) return "The mug is empty.";
      items[prop.id] = { room, prop: { ...prop, used: true, description: "An empty ceramic mug. It still smells faintly of tea." } };
      return "You finish the warm tea.";
    case "plant":
      items[prop.id] = { room, prop: { ...prop, used: true, description: "Drops of water cling to the succulent’s waxy leaves. The soil is damp." } };
      return prop.used ? "The soil is still damp." : "You press the watering bulb until the roots darken.";
    case "tool":
      items[prop.id] = { room, prop: { ...prop, used: true } };
      return name + " · " + ({
        bridge: "Glass vibration matches the steady hum of the attitude thrusters.",
        workroom: "The strongest field is at the shielded receiver coils.",
        quarters: "A faint trickle of heat comes from the bedside lamp.",
        lounge: "The air sampler picks up citrus oils and toasted grain near the galley.",
      })[deck];
    case "book":
      return "Field Atlas  /  Caelus. The rings are countless separate pieces of ice. From the inner moons they look like a bright road that never gets closer.";
  }
}
