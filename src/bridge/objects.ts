import * as T from "three";
import { inCabin, walkArea } from "./locations";
import { distanceTo, findDrop, placed, saveInventory, useItem, withinReach, type Action, type Inventory, type ObjectInfo } from "./inventory";
import { portable } from "./portable";
import type { buildRoom } from "./deck";
import type { Prop } from "./room";

export type Kit = { carried: ObjectInfo[]; nearby: ObjectInfo[] };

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
  camera: T.PerspectiveCamera, dispose: (o: T.Object3D) => void) {
  const group = new T.Group();
  room.deck.add(group);
  let objects: ObjectInfo[];
  let seated: { origin: T.Vector3; seat: Prop; yaw: number } | undefined;

  function rebuild() {
    dispose(group);
    group.clear();
    objects = placed(inventory, room.id, room.plan.objects ?? []);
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
  rebuild();

  function nearby() {
    const p = camera.position;
    return objects.filter(o => withinReach(p, o) && o.id !== seated?.seat.id)
      .sort((a, b) => distanceTo(p, a) - distanceTo(p, b));
  }

  function stand() {
    if (!seated) return;
    camera.position.copy(seated.origin);
    camera.rotation.set(-0.05, seated.yaw, 0);
    seated = undefined;
  }

  return {
    get seated() { return !!seated; },
    stand,
    kit(): Kit {
      const carried = Object.values(inventory).filter(o => o.room === "carried").map(o => o.prop);
      // A reservoir can be read from both sides, but list it only once.
      const unique = new Map(nearby().map(o => [o.id, o]));
      return { carried, nearby: [...unique.values()] };
    },
    pick(ray: T.Ray) {
      return nearby().map(prop => ({ prop, distance: hit(ray, prop) }))
        .filter(o => o.distance !== undefined)
        .sort((a, b) => a.distance! - b.distance!)[0]?.prop;
    },
    act(id: string, action: Action): string | undefined {
      const carried = inventory[id]?.room === "carried";
      const o = carried ? inventory[id].prop : nearby().find(p => p.id === id);
      if (!o) return "Move closer to the object.";
      if (action === "sit" && o.seat !== undefined) {
        if (seated) return "Stand up before changing seats.";
        seated = { seat: o, origin: camera.position.clone(), yaw: camera.rotation.y };
        camera.position.set(o.x, 1.17, o.z);
        camera.rotation.set(o.id === "captain-chair" || o.id === "quarters-chair" ? 0.08 : -0.13, o.seat, 0);
        return;
      }
      if (!o.item) return;
      let message: string | undefined;
      if (action === "drop" && carried) {
        if (seated || inCabin(camera.position)) return "Stand on the deck outside the lift to drop an item.";
        const spot = findDrop(room.id, camera.position, camera.rotation.y, o,
          [...room.collision.solids, ...objects.filter(p => p.item)]);
        if (!spot) return "There isn’t enough clear floor space here. Try a more open spot.";
        inventory[o.id] = { prop: spot, room: room.id };
        camera.rotation.set(-Math.atan2(1.65 - spot.y, Math.hypot(spot.x - camera.position.x, spot.z - camera.position.z)),
          Math.atan2(camera.position.x - spot.x, camera.position.z - spot.z), 0);
      } else if (action === "take" && !carried) {
        inventory[o.id] = { prop: o, room: "carried" };
      } else if (action === "use") message = useItem(inventory, o, room.id);
      saveInventory(inventory);
      rebuild();
      return message;
    },
  };
}
