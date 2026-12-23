import * as T from "three";
import { inCabin, standFromSeat, walkArea } from "./locations";
import { carry, fullMessage, outputDish, distanceTo, findDrop, placeSetting, placed, saveInventory, transferItem, useItem, withinReach, type Action, type Inventory, type ObjectInfo } from "./inventory";
import { portable } from "./portable";
import type { buildRoom } from "./deck";
import { mealNames, type Meal, type Prop } from "./room";

export type Kit = { carried: ObjectInfo[]; nearby: ObjectInfo[]; canPlace: boolean; stored: ObjectInfo[] };

function waterGauge(tree: Prop, side: number): Prop {
  const angle = tree.angle ?? 0;
  const c = Math.cos(angle), s = Math.sin(angle);
  return {
    id: tree.id + "-gauge", name: "Water level meter",
    description: "Four of six bars are lit. The planter’s reservoir is two-thirds full. A wick feeds water to the roots between pump cycles.",
    x: tree.x + side * (c * 0.445 + s * 0.38), y: 0.282,
    z: tree.z + side * (c * 0.38 - s * 0.445),
    width: 0.32, height: 0.17, depth: 0.09, angle,
  };
}

// Intersect a proxy in its own frame so tiny objects on a larger table,
// and the gauge on either side of a planter, have distinct click targets.
function hit(ray: T.Ray, o: ObjectInfo) {
  const origin = new T.Vector3(o.x, o.y, o.z);
  const axis = new T.Vector3(0, 1, 0);
  const local = new T.Ray(ray.origin.clone().sub(origin).applyAxisAngle(axis, -(o.angle ?? 0)),
    ray.direction.clone().applyAxisAngle(axis, -(o.angle ?? 0)));
  const half = new T.Vector3(o.width, o.height, o.depth).multiplyScalar(0.5).addScalar(0.025);
  const box = new T.Box3(half.clone().negate(), half);
  return local.intersectBox(box, new T.Vector3())?.distanceTo(local.origin);
}

export function objectsOnDeck(room: ReturnType<typeof buildRoom>, inventory: Inventory,
  camera: T.PerspectiveCamera, crew: { readonly nearby: ObjectInfo[] }, dispose: (o: T.Object3D) => void) {
  const group = new T.Group();
  room.deck.add(group);
  let objects: ObjectInfo[];
  let seated: { origin: T.Vector3; seat: Prop; yaw: number } | undefined;

  function rebuild() {
    dispose(group);
    group.clear();
    objects = placed(inventory, room.id, room.plan.objects ?? []);
    room.plan.setMeal?.(outputDish(inventory)?.item as Meal | undefined);
    const solids = [...room.plan.solids];
    const meters: Prop[] = [];
    for (const o of objects) {
      if (!o.item) continue;
      const model = portable(o.item, o.used);
      model.position.set(o.x, o.y - o.height / 2, o.z);
      model.rotation.y = o.angle ?? 0;
      group.add(model);
      if (o.item === "tree" || (o.item === "plant" && o.y < 0.4)) solids.push(o);
      if (o.item === "tree") meters.push(waterGauge(o, 1), waterGauge(o, -1));
    }
    objects.push(...meters);
    room.collision = walkArea(room.id, solids);
  }

  function storedIn(id: string) {
    return Object.values(inventory).filter(o => o.room === "stored" && o.container === id).map(o => o.prop);
  }

  // Use the same models and used states as the world. Only shrink a model
  // when necessary to fit the shelf. The stored prop keeps its actual size.
  function fillStorage(id: string) {
    const shelves = room.plan.residence?.shelves[id];
    if (!shelves) return;
    const items = storedIn(id);
    // Spread out large planters before sharing their shelf with small items.
    items.sort((a, b) => b.height - a.height);
    const capacity = Math.max(3, Math.ceil(items.length / shelves.length));
    let start = 0;
    shelves.forEach(({ contents, width, height, depth }, row) => {
      dispose(contents);
      contents.clear();
      if (start >= items.length) return;
      const slots = items[start].width >= width ? 1 : capacity;
      const columns = Math.max(slots, items.length - start - (shelves.length - row - 1) * capacity);
      const batch = items.slice(start, start + columns);
      start += batch.length;
      const slot = width / batch.length;
      batch.forEach((prop, i) => {
        if (!prop.item) return;
        const model = portable(prop.item, prop.used);
        const bounds = new T.Box3().setFromObject(model, true);
        const size = bounds.getSize(new T.Vector3());
        const center = bounds.getCenter(new T.Vector3());
        const scale = Math.min(1, slot * 0.92 / size.x, height / size.y, depth / size.z);
        model.scale.setScalar(scale);
        model.position.set((i + 0.5) * slot - width / 2 - center.x * scale, -bounds.min.y * scale, -center.z * scale);
        contents.add(model);
      });
    });
  }
  rebuild();
  for (const id of Object.keys(room.plan.residence?.shelves ?? {})) fillStorage(id);

  function nearby() {
    const p = camera.position;
    const local = crew.nearby.filter(o => inCabin(o) === inCabin(p));
    return objects.concat(local).filter(o => o.id !== seated?.seat.id &&
      (o.crew && inCabin(p) ? distanceTo(p, o) <= 2.3 : withinReach(p, o, room.id)))
      .sort((a, b) => distanceTo(p, a) - distanceTo(p, b));
  }

  function stand() {
    if (!seated) return;
    const { x, z } = standFromSeat(seated.seat, seated.yaw, seated.origin, room.collision);
    camera.position.set(x, seated.origin.y, z);
    camera.rotation.set(-0.05, seated.yaw, 0);
    seated = undefined;
  }

  return {
    rebuild,
    get atHelm() { return seated?.seat.id === "bridge-chair"; },
    get seated() { return !!seated; },
    stand,
    kit(container?: string): Kit {
      const carried = Object.values(inventory).filter(o => o.room === "carried").map(o => o.prop);
      // A reservoir can be read from both sides, but list it only once.
      const unique = new Map(nearby().map(o => [o.id, o]));
      const stored = container ? storedIn(container) : [];
      return { carried, nearby: [...unique.values()], stored, canPlace: !!seated && !!placeSetting(seated.seat, objects) };
    },
    setStorage(id: string, open: boolean) {
      if (open && !nearby().some(p => p.id === id && p.storage)) return;
      room.plan.residence?.setStorage(id, open);
    },
    transfer(id: string, container: string) {
      if (!nearby().some(p => p.id === container && p.storage)) return false;
      if (!transferItem(inventory, id, container)) return false;
      saveInventory(inventory);
      fillStorage(container);
      return true;
    },
    inReach(id: string) {
      return objects.some(o => o.action === id && withinReach(camera.position, o, room.id));
    },
    pick(ray: T.Ray) {
      const hits = nearby().map(prop => ({ prop, distance: hit(ray, prop) }))
        .filter(o => o.distance !== undefined)
        .sort((a, b) => a.distance! - b.distance!);
      // The dish sits inside the machine’s larger interaction bounds.
      return hits.find(h => inventory[h.prop.id]?.room === "replicator") ?? hits[0];
    },
    act(id: string, action: Action): string | undefined {
      const carried = inventory[id]?.room === "carried";
      const o = carried ? inventory[id].prop : nearby().find(p => p.id === id);
      if (!o) return "Move closer to the object.";
      if (action === "sit" && o.seat !== undefined) {
        seated = { seat: o, origin: seated?.origin ?? camera.position.clone(), yaw: o.seat };
        camera.position.set(o.x, o.id === "bridge-chair" ? 1.32 : 1.17, o.z);
        camera.rotation.set(o.id === "bridge-chair" ? 0.083 : o.id === "captain-chair" || o.id === "quarters-chair" ? 0.08 : -0.13, o.seat, 0);
        return;
      }
      if (!o.item) return;
      let message: string | undefined;
      if (action === "place" && carried && o.item in mealNames) {
        const spot = seated && placeSetting(seated.seat, objects);
        if (!spot || !seated) return "Sit at a table with a free place.";
        const prop = { ...o, ...spot, y: spot.y + o.height / 2, angle: seated.yaw };
        inventory[id] = { prop, room: room.id };
        camera.lookAt(prop.x, prop.y, prop.z);
        message = o.name + " is on the table.";
      } else if (action === "drop" && carried) {
        if (seated || inCabin(camera.position)) return "Stand on the deck outside the lift to drop an item.";
        const spot = findDrop(room.id, camera.position, camera.rotation.y, o,
          [...room.collision.solids, ...objects.filter(p => p.item)]);
        if (!spot) return "There isn’t enough clear floor space here. Try a more open spot.";
        inventory[o.id] = { prop: spot, room: room.id };
        camera.rotation.set(-Math.atan2(1.65 - spot.y, Math.hypot(spot.x - camera.position.x, spot.z - camera.position.z)),
          Math.atan2(camera.position.x - spot.x, camera.position.z - spot.z), 0);
      } else if (action === "take" && !carried) {
        if (!carry(inventory, o)) return fullMessage;
      } else if (action === "use") {
        if (inventory[id]?.room === "replicator") return "Pick up the serving first.";
        message = useItem(inventory, o, room.id);
      }
      saveInventory(inventory);
      rebuild();
      return message;
    },
  };
}
