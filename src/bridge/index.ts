import * as T from "three";
import { buildRoom } from "./deck";
import { astrolabe } from "./astrolabe";
import { Model } from "./model";
import { activities, rooms, type Room, type Preferences, type Activity } from "./room";
import type { Readouts } from "./instruments";
import { fieldOfView, walk, walkSpeed, lift, podium, office, inOffice, inCabin, atDoor } from "./locations";
import type { Place } from "./consoles";
import { createCrew } from "./crew";
import { cabinDoorZ } from "./residential";
import { invite } from "./conversation";
import { reach, type Inventory, sameArea, type Action, type ObjectInfo } from "./inventory";
import { objectsOnDeck } from "./objects";
import { Pilot, type NavView } from "../flight/pilot";
import type { Flight } from "../flight/model";
import { createOrbit } from "./orbit";

export type Station = Place | "navigation" | Activity | "computer" | "lift" | "select" | "exit" | "directory";
export type Landmark = Station | "chair" | "cabin" | "wardrobe" | "dresser";
export type Marker = { id: Station; x: number; y: number; near: boolean; distance: number };

const clamp = T.MathUtils.clamp;
const motionKeys = new Set(["KeyW", "KeyS", "KeyA", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);

function disposeMeshes(parent: T.Object3D) {
  parent.traverse(obj => {
    if (!(obj instanceof T.Mesh || obj instanceof T.Sprite)) return;
    obj.geometry.dispose();
    obj.material.map?.dispose();
    obj.material.dispose();
  });
}

export function createBridge(canvas: HTMLCanvasElement, onFrame: (markers: Marker[], captain: boolean, seated: boolean, aimed?: ObjectInfo, inCabinRoom?: boolean) => void,
  onUse: (id: Station | ObjectInfo) => void, initial: Room, inventory: Inventory, onRide: (room: Room, passenger: string) => void, flight: Flight) {
  const context = canvas.getContext("webgl2", { antialias: true });
  if (!context) return null;
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true });
  const camera = new T.PerspectiveCamera(48, 1, 0.025, 1000);
  camera.rotation.order = "YXZ";
  // A separate lens for conversations preserves the player's exact pose.
  const portrait = camera.clone();
  const bow = new T.PerspectiveCamera(64, 1, 0.025, 1000);
  bow.position.set(0, 1.65, 0);
  const pilot = new Pilot(flight);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let focused = false, speaking = false;
  const scene = new T.Scene();
  let room = buildRoom(initial);
  let conversationView: T.Euler | undefined;
  const crew = createCrew();
  const boardedAt = performance.now();
  scene.add(crew.root);
  let objects = objectsOnDeck(room, inventory, camera, crew, disposeMeshes);
  let onKitFrame: (() => void) | undefined;
  let destination: Room | null = null;
  let readouts: Readouts;
  let preferences: Preferences;
  // Meridian's projection and the outside view are shared by all decks.
  const base = new Model();
  const computer = astrolabe(base);
  const projection = base.bake();
  projection.visible = initial === "bridge";
  const orbit = createOrbit(requestFrame);
  const sun = new T.DirectionalLight(0xfff9ef, 1.3);
  sun.position.set(-0.62, 1, -0.48);
  const ambient = new T.HemisphereLight(0xfffbf6, 0xc6d0dc, 1.65);
  scene.add(orbit.sky, projection, room.deck, sun, ambient);
  const lamps: T.PointLight[] = [];
  for (const [x, y, z] of [[12, 3.5, office.z], [-2.65, 3.49, 0], [2.65, 3.49, 0], [0, 3.8, lift.z - 2], [0, 2.8, lift.z + 1.45]]) {
    const light = new T.PointLight(0xecf6ff, 8, 6.5);
    light.position.set(x, y, z);
    lamps.push(light);
    scene.add(light);
  }

  function destinations() {
    const targets: { id: Station; position: T.Vector3 }[] = [
      { id: "lift", position: new T.Vector3(0, 2.22, lift.z - 0.4) },
    ];
    for (const { id, point } of room.anchors) {
      targets.push({ id, position: point.getWorldPosition(new T.Vector3()) });
    }
    for (const { id, x, y, z } of room.plan.spots) targets.push({ id, position: new T.Vector3(x, y, z) });
    if (room.elevator.board) targets.push({ id: "directory", position: new T.Vector3(-2.87, 2.29, lift.z - 0.28) });
    if (room.id === "bridge") targets.push({ id: "computer", position: new T.Vector3(0, 0.8, podium.z) });
    return targets;
  }
  let targets = destinations();

  function applySettings() {
    const evening = room.id === "quarters" && preferences.evening;
    const dining = room.id === "lounge";
    sun.intensity = evening ? 0.2 : dining ? 0.56 : 1.3;
    ambient.intensity = evening ? 0.68 : dining ? 1.22 : 1.65;
    ambient.color.setHex(evening ? 0xffae87 : dining ? 0xffd3a0 : 0xfffbf6);
    for (const light of lamps) {
      light.color.setHex(dining ? 0xffad62 : 0xecf6ff);
      light.intensity = dining ? 4 : evening ? 2 : 8;
    }
    room.plan.setLight?.(evening);
  }

  // Swap the room behind closed doors. Only one deck owns GPU resources.
  function enter(id: Room) {
    destination = null;
    scene.remove(room.deck);
    disposeMeshes(room.deck);
    room = buildRoom(id);
    objects = objectsOnDeck(room, inventory, camera, crew, disposeMeshes);
    scene.add(room.deck);
    projection.visible = id === "bridge";
    targets = destinations();
    room.plan.update?.(readouts);
    applySettings();
    onFrame([], false, false);
    requestFrame();
  }

  function canUse(id: Station) {
    if (room.elevator.traveling) return false;
    const p = camera.position;
    if (id === "select" || id === "exit") return inCabin(p);
    if (inCabin(p)) return false;
    const target = targets.find(t => t.id === id)?.position;
    return !!target && sameArea(room.id, p, target) && Math.hypot(target.x - p.x, target.z - p.z) <= reach;
  }

  function markers(): Marker[] {
    const { elevator } = room;
    if (elevator.traveling) return [];
    const output: Marker[] = [];
    const eye = camera.position;
    // The whole cabin is the trigger. Keep the destination accessible even
    // when the rear panel is outside the field of view.
    if (inCabin(eye)) {
      if (Math.cos(camera.rotation.y) <= 0.45 || elevator.open < 0.9) return [];
      return [{ id: "exit", x: canvas.clientWidth / 2, y: canvas.clientHeight * 0.7, near: true, distance: 0 }];
    }
    const captionY = (id: Station, y: number) => id === "computer" ? y + 42 : y - 42;
    const distance = ({ position }: typeof targets[number]) => Math.hypot(position.x - eye.x, position.z - eye.z);
    for (const target of [...targets].sort((a, b) => distance(a) - distance(b))) {
      const { id, position } = target;
      if (!sameArea(room.id, eye, position)) continue;
      // Leave the two watch boards readable from the bridge entrance.
      if ((id === "plot" || id === "systems") && (distance(target) > 6.5 || eye.z < position.z)) continue;
      if ((id === "port" || id === "starboard") && eye.z < position.z) continue;
      if ((id === "aftLeft" || id === "aftRight") && eye.z > position.z) continue;
      if (id === "lift" && (atDoor(eye) || elevator.open > 0)) continue;
      if (id === "directory" && eye.z > position.z) continue;
      const p = position.clone();
      if (id === "computer") p.y = T.MathUtils.lerp(podium.center, 0.8, T.MathUtils.smoothstep(distance(target), 1.5, 3));
      if (id === "aftLeft" || id === "aftRight") {
        // Keep the controls within reach when standing directly at a screen.
        p.y = T.MathUtils.lerp(1.82, p.y, T.MathUtils.smoothstep(distance(target), 1.6, 3));
      }
      if ((id in activities || id === "port" || id === "starboard") && distance(target) < 3.2) {
        p.y = T.MathUtils.lerp(eye.y, p.y, T.MathUtils.smoothstep(distance(target), 0.8, 3.2));
      }
      p.project(camera);
      if (Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) > 1) continue;
      const x = (p.x + 1) * canvas.clientWidth / 2, y = (1 - p.y) * canvas.clientHeight / 2;
      // Drop the more distant caption where two desks line up in perspective.
      if (output.some(m => Math.abs(m.x - x) < 191 && Math.abs(captionY(m.id, m.y) - captionY(id, y)) < 52)) continue;
      output.push({ id, x, y, near: canUse(id), distance: distance(target) });
    }
    return output;
  }

  // Pick just the independent screen surfaces and the volume occupied by the
  // orrery. This keeps pointer motion independent of the size of the scenery.
  const ray = new T.Raycaster();
  const orb = new T.Sphere(computer.center.getWorldPosition(new T.Vector3()), 0.46);
  const doors = new T.Box3(new T.Vector3(-lift.halfDoor, 0, lift.z - 0.08),
    new T.Vector3(lift.halfDoor, 2.94, lift.z + 0.08));
  function pick(e: PointerEvent): Station | ObjectInfo | undefined {
    ray.setFromCamera(new T.Vector2(2 * e.offsetX / canvas.clientWidth - 1, 1 - 2 * e.offsetY / canvas.clientHeight), camera);
    const { elevator, anchors } = room;
    const prop = objects.pick(ray.ray);
    if (prop || inCabin(camera.position)) return prop;
    const captain = inOffice(camera.position);
    if (!captain) {
      if (elevator.board && canUse("directory") && ray.intersectObject(elevator.board).length) return "directory";
      for (const { id, display } of anchors) {
        if (canUse(id) && ray.intersectObject(display).length) return id;
      }
      if (canUse("computer") && ray.ray.intersectsSphere(orb)) return "computer";
      if (elevator.open === 0 && canUse("lift") && ray.ray.intersectsBox(doors)) return "lift";
    }
    for (const spot of room.plan.spots) {
      if (!canUse(spot.id)) continue;
      if (spot.surface) {
        if (ray.intersectObject(spot.surface).length) return spot.id;
      } else if (ray.ray.intersectsSphere(new T.Sphere(new T.Vector3(spot.x, spot.y - 0.25, spot.z), 0.5))) {
        return spot.id;
      }
    }
  }

  const reticle = new T.Ray();
  function aimedAt() {
    if (room.elevator.traveling || conversationView) return;
    reticle.origin.copy(camera.position);
    camera.getWorldDirection(reticle.direction);
    return objects.pick(reticle);
  }

  function liftKeys() {
    if (!inCabin(camera.position) || room.elevator.traveling || conversationView) return [];
    const width = canvas.clientWidth / 2, height = canvas.clientHeight / 2;
    return room.elevator.buttons.flatMap(({ deck, surface }) => {
      const center = surface.getWorldPosition(new T.Vector3()).project(camera);
      if (Math.max(Math.abs(center.x), Math.abs(center.y), Math.abs(center.z)) > 1) return [];
      const { width: w, height: h } = surface.geometry.parameters;
      const left = surface.localToWorld(new T.Vector3(-w / 2, 0, 0)).project(camera);
      const right = surface.localToWorld(new T.Vector3(w / 2, 0, 0)).project(camera);
      const top = surface.localToWorld(new T.Vector3(0, h / 2, 0)).project(camera);
      return [{ deck, x: (1 + center.x) * width, y: (1 - center.y) * height,
        width: Math.abs(right.x - left.x) * width, height: 2 * Math.abs(top.y - center.y) * height }];
    });
  }

  const held = new Set<string>();
  // Retain taps that begin and end between two animation frames.
  const taps = new Set<string>();
  const down = (code: string) => Number(held.has(code) || taps.has(code));
  const axis = (a: string, b: string) => down(a) - down(b);
  const input = new T.Vector2();
  let drag: { id: number; x: number; y: number; moved: boolean } | undefined;
  let active = true, atSpawn = true, pending = 0, previous = 0;
  let idle = 0;
  const crewScreen = new T.Vector3();
  function requestFrame() {
    if (active && !pending && !document.hidden) pending = requestAnimationFrame(render);
  }
  function look(x: number, y: number) {
    atSpawn = false;
    camera.rotation.y -= x;
    camera.rotation.x = clamp(camera.rotation.x - y, -1.27, 1.23);
  }
  function render(time: number) {
    pending = 0;
    clearTimeout(idle);
    if (!active) return;
    pilot.tick(time);
    if (pilot.view) {
      if (pilot.view === "helm") {
        orbit.update("bridge", bow.position, reduced.matches ? 0 : time, flight);
        renderer.render(scene, bow);
        requestFrame();
      } else idle = window.setTimeout(requestFrame, 66);
      return;
    }
    room.updateHelm?.(flight);
    if (focused) {
      computer.animate(reduced.matches ? 0 : time, speaking);
      orbit.update("bridge", portrait.position, reduced.matches ? 0 : time, flight);
      renderer.render(scene, portrait);
      if (!reduced.matches || pilot.moving) requestFrame();
      return;
    }
    const { elevator } = room;
    // Limit travel per frame so a stutter cannot throw the player past a
    // control. Doors and the lift still run on elapsed time at low frame rates.
    const elapsed = previous ? (time - previous) / 1000 : 1 / 60;
    if (!elevator.traveling && (held.size || taps.size || input.lengthSq())) {
      const dt = Math.min(0.15, elapsed);
      look(axis("ArrowRight", "ArrowLeft") * dt * 1.7, axis("ArrowDown", "ArrowUp") * dt * 1.3);
      const motion = new T.Vector2(axis("KeyD", "KeyA"), axis("KeyW", "KeyS")).add(input);
      motion.clampLength(0, 1).multiplyScalar(dt * walkSpeed);
      if (motion.lengthSq()) objects.stand();
      const sin = Math.sin(camera.rotation.y), cos = Math.cos(camera.rotation.y);
      if (!objects.seated) walk(camera.position, cos * motion.x - sin * motion.y, -sin * motion.x - cos * motion.y,
        elevator.open, room.collision, room.passage?.open ?? room.plan.residence?.open);
      taps.clear();
    }
    const imani = crew.update(room.id, Math.max(0, time - boardedAt), reduced.matches, atDoor(camera.position));
    const local = imani.room === room.id ? imani : undefined;
    const request = crew.requestedDeck(inCabin(camera.position) && !elevator.traveling && !conversationView);
    if (request && request !== room.id && !destination) onRide(request, crew.root.name);
    const slidingCabin = room.plan.residence?.step(camera.position, elapsed, local);
    const liftState = elevator.step(camera.position, elapsed, local?.openLift);
    canvas.classList.toggle("riding", elevator.traveling);
    const sliding = room.passage?.step(camera.position, elapsed);
    previous = held.size || input.lengthSq() || sliding || slidingCabin || liftState === "moving" ? time : 0;
    if (previous) requestFrame();
    // Leave the upper part of the screen clear at reading distance.
    canvas.classList.toggle("close-up", atDoor(camera.position) ||
      targets.some(t => t.position.distanceTo(camera.position) < 2.7 &&
        (t.id !== "navigation" || Math.sin(camera.rotation.y) > 0.7)));
    room.plan.animate?.(reduced.matches ? 0 : time);
    orbit.update(room.id, camera.position, reduced.matches ? 0 : time, flight);
    renderer.render(scene, camera);
    if (liftState === "arrived" && destination) enter(destination);
    else {
      onFrame(markers(), inOffice(camera.position), objects.seated, aimedAt(),
        room.id === "quarters" && camera.position.z < cabinDoorZ);
      onKitFrame?.();
    }
    // Animate the view at a lower idle rate. Input still requests an immediate frame.
    const crewDeck = room.id === "quarters" || room.id === "lounge";
    if (flight.mode === "approach") requestFrame();
    if (!pending && (pilot.moving || crewDeck || (!reduced.matches && !inCabin(camera.position)))) {
      // Do not throttle a walk or pivot just because the player is still.
      const visible = local && sameArea(room.id, camera.position, local) &&
        crewScreen.set(local.x, 0.94, local.z).project(camera).z < 1 &&
        Math.abs(crewScreen.x) < 1.42 && Math.abs(crewScreen.y) < 2;
      if (visible && !reduced.matches) requestFrame();
      else idle = window.setTimeout(requestFrame, visible ? 32 : 72);
    }
  }

  function stop() {
    pilot.clear();
    held.clear();
    taps.clear();
    input.set(0, 0);
    drag = undefined;
    canvas.style.cursor = "";
    previous = 0;
    clearTimeout(idle);
    cancelAnimationFrame(pending);
    pending = 0;
  }
  function resize() {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5, Math.sqrt(2700000 / (width * height))));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    bow.aspect = camera.aspect;
    bow.updateProjectionMatrix();
    camera.fov = fieldOfView(camera.aspect);
    const compact = width <= height || width < 680;
    portrait.fov = compact ? 58 : 44;
    portrait.position.set(compact ? 1.09 : 0.78, 1.63, podium.z + (compact ? 2.49 : 2.07));
    portrait.lookAt(0, podium.center, podium.z);
    portrait.setViewOffset(width, height, compact ? 0 : width * 0.21, compact ? height * 0.28 : 0, width, height);
    camera.updateProjectionMatrix();
    if (atSpawn) spawn();
    requestFrame();
  }
  function spawn() {
    const narrow = room.id === "bridge" && camera.aspect < 1;
    camera.position.set(narrow ? -1.62 : 0, 1.65, rooms[room.id].start);
    // On a portrait screen frame the forward desk instead of the empty aisle.
    const upright = room.id === "bridge" || room.id === "workroom";
    camera.rotation.set(narrow ? -0.04 : upright ? 0.012 : -0.066, narrow ? -0.091 : 0, 0);
    atSpawn = true;
  }
  function reset() {
    if (room.elevator.traveling) return;
    stop();
    atSpawn = false;
    camera.rotation.set(0, inOffice(camera.position) ? -Math.PI / 2 : 0, 0);
    requestFrame();
  }

  function faceOffice() {
    if (!room.passage || room.elevator.traveling || inCabin(camera.position)) return;
    stop();
    objects.stand();
    atSpawn = false;
    const p = camera.position;
    camera.rotation.set(0, Math.atan2(p.x - office.x, p.z - office.z), 0);
    requestFrame();
  }

  const events = new AbortController();
  const options = { signal: events.signal };
  window.addEventListener("keydown", (e) => {
    if (!active || focused || pilot.view || conversationView || room.elevator.traveling || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || !motionKeys.has(e.code)) return;
    if (e.target instanceof HTMLElement && e.target.closest("input,textarea,select,[contenteditable]")) return;
    e.preventDefault();
    held.add(e.code);
    taps.add(e.code);
    requestFrame();
  }, options);
  window.addEventListener("keyup", (e) => held.delete(e.code), options);
  window.addEventListener("blur", () => { stop(); requestFrame(); }, options);
  document.addEventListener("visibilitychange", () => document.hidden ? stop() : requestFrame(), options);
  canvas.addEventListener("pointerdown", (e) => {
    if (!active || focused || pilot.view || conversationView || room.elevator.traveling || drag || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
    canvas.style.cursor = "";
  }, options);
  canvas.addEventListener("pointermove", (e) => {
    if (!drag) {
      canvas.style.cursor = !room.elevator.traveling && pick(e) ? "pointer" : "";
      return;
    }
    if (drag.id !== e.pointerId) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return;
    drag.moved = true;
    const sensitivity = 2.5 / Math.max(470, canvas.clientHeight);
    look((e.clientX - drag.x) * sensitivity, (e.clientY - drag.y) * sensitivity);
    drag.x = e.clientX;
    drag.y = e.clientY;
    requestFrame();
  }, options);
  canvas.addEventListener("pointerup", e => {
    if (drag?.id !== e.pointerId || drag.moved) return;
    const id = pick(e);
    if (id) onUse(id);
  }, options);
  canvas.addEventListener("lostpointercapture", (e) => {
    if (drag?.id === e.pointerId) drag = undefined;
  }, options);
  canvas.addEventListener("webglcontextrestored", requestFrame, options);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  return {
    pilot,
    get atHelm() { return objects.atHelm; },
    setNavigation(view: NavView | null) {
      stop();
      pilot.view = view;
      projection.visible = room.id === "bridge" && !view;
      room.deck.visible = !view;
      requestFrame();
    },
    updateReadouts(data: Readouts) {
      readouts = data;
      room.plan.update?.(data);
      requestFrame();
    },
    setPreferences(next: Preferences) {
      preferences = next;
      applySettings();
      requestFrame();
    },
    setActive(value: boolean) {
      active = value;
      if (active) resize();
      else stop();
    },
    setComputer(value: boolean, talking: boolean) {
      if (value !== focused) stop();
      focused = value;
      projection.visible = focused || room.id === "bridge";
      room.deck.visible = !focused || room.id === "bridge";
      speaking = talking;
      if (!focused) computer.animate(0, false);
      requestFrame();
    },
    canUse,
    aimedAt,
    liftKeys,
    get aboard() { return inCabin(camera.position); },
    refreshInventory() { objects.rebuild(); requestFrame(); },
    talk(id: string) {
      const member = objects.kit().nearby.find(o => o.crew && o.id === id);
      if (!member || room.elevator.traveling) return;
      const response = invite(member.id, crew.destination, inCabin(camera.position));
      if (response.accepted) {
        stop();
        conversationView = camera.rotation.clone();
        atSpawn = false;
        crew.talkTo(camera.position);
        const distance = Math.hypot(camera.position.x - member.x, camera.position.z - member.z);
        camera.lookAt(member.x, 1.62 - distance * 0.145, member.z);
        requestFrame();
      }
      return response;
    },
    endConversation() {
      if (!conversationView) return;
      crew.talkTo();
      camera.rotation.copy(conversationView);
      conversationView = undefined;
      requestFrame();
    },
    observeKit(callback: () => void) {
      onKitFrame = callback;
      return () => { onKitFrame = undefined; };
    },
    setStorage(id: string, open: boolean) {
      objects.setStorage(id, open);
      requestFrame();
    },
    transfer(id: string, container: string) {
      const moved = !room.elevator.traveling && objects.transfer(id, container);
      if (moved) requestFrame();
      return moved;
    },
    kit(container?: string) {
      const kit = objects.kit(container);
      const stations = targets.filter(t => canUse(t.id) && !kit.nearby.some(o => o.action === t.id));
      return { ...kit, stations: stations.map(t => t.id) };
    },
    act(id: string, action: Action) {
      if (room.elevator.traveling) return;
      atSpawn = false;
      const result = objects.act(id, action);
      requestFrame();
      return result;
    },
    stand() { objects.stand(); requestFrame(); },
    faceOffice,
    face(target: Landmark) {
      if (target === "lift") return this.faceLift();
      if (room.elevator.traveling || inCabin(camera.position)) return;
      const furniture = target === "chair" ? "bridge-chair" : target === "wardrobe" ? "quarters-locker" :
        target === "dresser" ? "quarters-dresser" : undefined;
      let point = furniture ? room.plan.objects?.find(o => o.id === furniture) :
        target === "cabin" ? { x: 0, z: cabinDoorZ - 3 } : targets.find(t => t.id === target)?.position;
      if (!point) return;
      // Aim at the opening of the inner sliding door.
      if (target === "wardrobe") point = { x: point.x, z: point.z - 0.39 };
      if (inOffice(camera.position) !== inOffice(point)) return faceOffice();
      stop();
      objects.stand();
      atSpawn = false;
      const p = camera.position;
      const crossHall = !sameArea(room.id, p, point);
      if (crossHall) point = { x: 0, z: cabinDoorZ };
      const pitch = crossHall || !furniture ? -0.06 : target === "dresser" ? -0.39 : -0.24;
      camera.rotation.set(pitch, Math.atan2(p.x - point.x, p.z - point.z), 0);
      requestFrame();
    },
    faceLift() {
      if (inOffice(camera.position)) return faceOffice();
      if (room.elevator.traveling) return;
      stop();
      objects.stand();
      atSpawn = false;
      const p = camera.position;
      // Aim down the centre of the cabin from the aisle, even on phones
      // where the player starts off-axis. From the sides aim at the threshold.
      const atThreshold = atDoor(p) && Math.abs(p.x) < lift.halfDoor;
      const aligned = Math.abs(p.x) < (lift.z - p.z) * 0.28;
      const leavingCabin = room.id === "quarters" && p.z < cabinDoorZ && Math.abs(p.x) > 0.55;
      const z = leavingCabin ? cabinDoorZ : inCabin(p) || atThreshold || aligned ? lift.z + lift.depth - 0.3 : lift.z;
      camera.rotation.set(0, Math.atan2(p.x, p.z - z), 0);
      requestFrame();
    },
    callLift() {
      room.elevator.call();
      requestFrame();
    },
    travel(id: Room) {
      if (room.id === id || destination || !inCabin(camera.position)) return;
      stop();
      destination = id;
      crew.ride(id);
      room.elevator.ride(camera.position);
      camera.rotation.set(0, 0, 0);
      atSpawn = false;
      onFrame([], false, false);
      requestFrame();
    },
    stepOut() {
      if (!inCabin(camera.position) || destination) return;
      stop();
      // Clear the door sensor so another passenger can depart.
      camera.position.set(0, 1.65, lift.z - 2.75);
      camera.rotation.set(-0.06, 0, 0);
      requestFrame();
    },
    move(x: number, forward: number) {
      if (!active || focused || pilot.view || conversationView || room.elevator.traveling) return;
      input.set(x, forward);
      requestFrame();
    },
    reset,
    dispose() {
      pilot.clear();
      active = false;
      stop();
      observer.disconnect();
      events.abort();
      orbit.dispose();
      disposeMeshes(scene);
      renderer.dispose();
    },
  };
}
