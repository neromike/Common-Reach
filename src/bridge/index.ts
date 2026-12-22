import * as T from "three";
import { buildDeck } from "./deck";
import type { Readouts } from "./instruments";
import { fieldOfView, walk, walkSpeed, lift, podium, inCabin, atDoor } from "./locations";
import type { Place } from "./consoles";
import { createOrbit } from "./orbit";

export type Station = Place | "computer" | "lift" | "lounge";
export type Marker = { id: Station; x: number; y: number; near: boolean };

const clamp = T.MathUtils.clamp;
const motionKeys = new Set(["KeyW", "KeyS", "KeyA", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);

export function createBridge(canvas: HTMLCanvasElement, onFrame: (markers: Marker[]) => void,
  onUse: (id: Station) => void, onArrive: () => void) {
  const context = canvas.getContext("webgl2", { antialias: true });
  if (!context) return null;
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true });
  const camera = new T.PerspectiveCamera(48, 1, 0.025, 1000);
  camera.rotation.order = "YXZ";
  // A separate lens for conversations preserves the player's exact pose.
  const portrait = camera.clone();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let focused = false, speaking = false;
  const scene = new T.Scene();
  const { deck, anchors, elevator, computer, update } = buildDeck();
  const orbit = createOrbit(requestFrame);
  const sun = new T.DirectionalLight(0xffedd6, 1.42);
  sun.position.set(-0.62, 1, -0.48);
  scene.add(orbit.sky, deck, sun, new T.HemisphereLight(0xfff5e9, 0xe6c4af, 1.55));
  for (const [x, y, z] of [[-3, 3.8, 0], [3, 3.8, 0], [0, 3.8, lift.z - 2], [0, 2.8, lift.z + 1.45]]) {
    const light = new T.PointLight(0xffe2b2, 9, 6.5);
    light.position.set(x, y, z);
    scene.add(light);
  }

  const targets: { id: Station; position: T.Vector3 }[] = [
    ...anchors.map(({ id, point }) => ({ id, position: point.getWorldPosition(new T.Vector3()) })),
    { id: "computer", position: new T.Vector3(0, 0.8, podium.z) },
    { id: "lift", position: new T.Vector3(0, 2.22, lift.z - 0.4) },
  ];
  function markers(): Marker[] {
    if (elevator.traveling) return [];
    const output: Marker[] = [];
    const eye = camera.position;
    // The whole cabin is the trigger. Keep the destination accessible even
    // when the rear panel is outside the field of view.
    if (inCabin(eye)) return [{ id: "lounge", x: canvas.clientWidth / 2, y: canvas.clientHeight * 0.7, near: true }];
    const captionY = (id: Station, y: number) => id === "computer" ? y + 42 : y - 42;
    const distance = ({ position }: typeof targets[number]) => position.distanceTo(eye);
    for (const target of [...targets].sort((a, b) => distance(a) - distance(b))) {
      const { id, position } = target;
      if ((id === "port" || id === "starboard") && eye.z < position.z) continue;
      if ((id === "aftLeft" || id === "aftRight") && eye.z > position.z) continue;
      if (id === "lift" && (atDoor(eye) || elevator.open > 0)) continue;
      const p = position.clone();
      if (id === "computer") p.y = T.MathUtils.lerp(podium.center, 0.8, T.MathUtils.smoothstep(distance(target), 1.5, 3));
      if (id === "aftLeft" || id === "aftRight") {
        // Keep the controls within reach when standing directly at a screen.
        p.y = T.MathUtils.lerp(1.82, p.y, T.MathUtils.smoothstep(distance(target), 1.6, 3));
      }
      p.project(camera);
      if (Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) > 1) continue;
      const x = (p.x + 1) * canvas.clientWidth / 2, y = (1 - p.y) * canvas.clientHeight / 2;
      // Drop the more distant caption where two desks line up in perspective.
      if (output.some(m => Math.abs(m.x - x) < 191 && Math.abs(captionY(m.id, m.y) - captionY(id, y)) < 52)) continue;
      output.push({ id, x, y, near: distance(target) < 4.95 });
    }
    return output;
  }

  // Pick just the independent screen surfaces and the volume occupied by the
  // orrery. This keeps pointer motion independent of the size of the scenery.
  const ray = new T.Raycaster();
  const orb = new T.Sphere(computer.center.getWorldPosition(new T.Vector3()), 0.46);
  const doors = new T.Box3(new T.Vector3(-lift.halfDoor, 0, lift.z - 0.08),
    new T.Vector3(lift.halfDoor, 2.94, lift.z + 0.08));
  function pick(e: PointerEvent): Station | undefined {
    ray.setFromCamera(new T.Vector2(2 * e.offsetX / canvas.clientWidth - 1, 1 - 2 * e.offsetY / canvas.clientHeight), camera);
    if (inCabin(camera.position)) return ray.intersectObject(elevator.panel).length ? "lounge" : undefined;
    for (const { id, display } of anchors) {
      if (ray.intersectObject(display).length) return id;
    }
    if (ray.ray.intersectsSphere(orb)) return "computer";
    if (elevator.open === 0 && ray.ray.intersectsBox(doors)) return "lift";
  }

  const held = new Set<string>();
  // Retain taps that begin and end between two animation frames.
  const taps = new Set<string>();
  const down = (code: string) => Number(held.has(code) || taps.has(code));
  const axis = (a: string, b: string) => down(a) - down(b);
  const input = new T.Vector2();
  let drag: { id: number; x: number; y: number; moved: boolean } | undefined;
  let active = true, atSpawn = true, pending = 0, previous = 0;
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
    if (!active) return;
    if (focused) {
      computer.animate(reduced.matches ? 0 : time, speaking);
      orbit.sky.position.copy(portrait.position);
      renderer.render(scene, portrait);
      if (!reduced.matches) requestFrame();
      return;
    }
    const dt = previous ? Math.min(0.15, (time - previous) / 1000) : 1 / 60;
    if (!elevator.traveling && (held.size || taps.size || input.lengthSq())) {
      look(axis("ArrowRight", "ArrowLeft") * dt * 1.7, axis("ArrowDown", "ArrowUp") * dt * 1.3);
      const motion = new T.Vector2(axis("KeyD", "KeyA"), axis("KeyW", "KeyS")).add(input);
      motion.clampLength(0, 1).multiplyScalar(dt * walkSpeed);
      const sin = Math.sin(camera.rotation.y), cos = Math.cos(camera.rotation.y);
      walk(camera.position, cos * motion.x - sin * motion.y, -sin * motion.x - cos * motion.y, elevator.open);
      taps.clear();
    }
    const liftState = elevator.step(camera.position, dt);
    previous = held.size || input.lengthSq() || liftState === "moving" ? time : 0;
    if (previous) requestFrame();
    // Leave the upper part of the screen clear at reading distance.
    canvas.classList.toggle("close-up", atDoor(camera.position) ||
      targets.some(t => t.position.distanceTo(camera.position) < 2.7));
    orbit.sky.position.copy(camera.position);
    renderer.render(scene, camera);
    if (liftState === "arrived") onArrive();
    else onFrame(markers());
  }

  function stop() {
    held.clear();
    taps.clear();
    input.set(0, 0);
    drag = undefined;
    canvas.style.cursor = "";
    previous = 0;
    cancelAnimationFrame(pending);
    pending = 0;
  }
  function resize() {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5, Math.sqrt(2700000 / (width * height))));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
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
    const narrow = camera.aspect < 1;
    camera.position.set(narrow ? -1.62 : 0, 1.65, 3.25);
    camera.rotation.set(narrow ? -0.04 : -0.066, narrow ? -0.091 : 0, 0);
    atSpawn = true;
  }
  function reset() {
    if (elevator.traveling) return;
    stop();
    spawn();
    requestFrame();
  }

  const events = new AbortController();
  const options = { signal: events.signal };
  window.addEventListener("keydown", (e) => {
    if (!active || focused || elevator.traveling || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || !motionKeys.has(e.code)) return;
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
    if (!active || focused || elevator.traveling || drag || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
    canvas.style.cursor = "";
  }, options);
  canvas.addEventListener("pointermove", (e) => {
    if (!drag) {
      canvas.style.cursor = !elevator.traveling && pick(e) ? "pointer" : "";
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
    updateReadouts(data: Readouts) {
      update(data);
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
      speaking = talking;
      if (!focused) computer.animate(0, false);
      requestFrame();
    },
    faceLift() {
      if (elevator.traveling) return;
      stop();
      atSpawn = false;
      const p = camera.position;
      // Aim down the centre of the cabin from the aisle, even on phones
      // where the player starts off-axis. From the sides aim at the threshold.
      const z = inCabin(p) || Math.abs(p.x) < (lift.z - p.z) * 0.28
        ? lift.z + lift.depth - 0.3 : lift.z;
      camera.rotation.set(0, Math.atan2(p.x, p.z - z), 0);
      requestFrame();
    },
    callLift() {
      elevator.call();
      requestFrame();
    },
    ride() {
      if (!inCabin(camera.position)) return;
      stop();
      elevator.ride(camera.position);
      camera.rotation.set(0, 0, 0);
      requestFrame();
    },
    move(x: number, forward: number) {
      if (!active || focused || elevator.traveling) return;
      input.set(x, forward);
      requestFrame();
    },
    reset,
    dispose() {
      active = false;
      stop();
      observer.disconnect();
      events.abort();
      orbit.dispose();
      scene.traverse((obj) => {
        if (!(obj instanceof T.Mesh || obj instanceof T.Sprite)) return;
        obj.geometry.dispose();
        obj.material.map?.dispose();
        obj.material.dispose();
      });
      renderer.dispose();
    },
  };
}
