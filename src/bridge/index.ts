import * as T from "three";
import { buildDeck } from "./deck";
import { desk, type Readouts } from "./instruments";
import { createOrbit } from "./orbit";

export type Station = keyof ReturnType<typeof buildDeck>["stations"];
export type Marker = { id: Station; x: number; y: number; near: boolean };

const clamp = T.MathUtils.clamp;
const motionKeys = new Set(["KeyW", "KeyS", "KeyA", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);

// Resolve the player's footprint against the two rotated work surfaces in
// desk-local space. A small fixed maximum step prevents tunneling on slow frames.
function walk(position: T.Vector3, dx: number, dz: number) {
  position.x = clamp(position.x + dx, -4.32, 4.32);
  position.z = clamp(position.z + dz, -3.32, 4.75);
  for (const s of [-1, 1]) {
    const cos = Math.cos(desk.angle), sin = -s * Math.sin(desk.angle);
    const x = position.x - s * desk.x, z = position.z - desk.z;
    const u = cos * x - sin * z, v = sin * x + cos * z;
    const du = desk.width / 2 + 0.21 - Math.abs(u);
    const dv = desk.depth / 2 + 0.21 - Math.abs(v);
    if (du <= 0 || dv <= 0) continue;
    const pushU = du < dv ? Math.sign(u) * du : 0;
    const pushV = du >= dv ? Math.sign(v) * dv : 0;
    position.x += cos * pushU + sin * pushV;
    position.z += cos * pushV - sin * pushU;
  }
}

export function createBridge(canvas: HTMLCanvasElement, onFrame: (markers: Marker[]) => void) {
  const context = canvas.getContext("webgl2", { antialias: true });
  if (!context) return null;
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true });
  const camera = new T.PerspectiveCamera(59, 1, 0.025, 1000);
  camera.rotation.order = "YXZ";
  const scene = new T.Scene();
  const { deck, stations, update } = buildDeck();
  const orbit = createOrbit(requestFrame);
  const sun = new T.DirectionalLight(0xc6e6ff, 1.97);
  sun.position.set(-0.72, 0.65, 0.26);
  scene.add(orbit.sky, deck, sun, new T.HemisphereLight(0xb5d4ff, 0x646578, 0.85));
  for (const s of [-1, 1]) {
    const light = new T.PointLight(0xffc48a, 5, 6);
    light.position.set(s * 2.6, 2.9, 0);
    scene.add(light);
  }
  const aftLight = new T.PointLight(0xffdbb1, 7, 6);
  aftLight.position.set(0, 2.93, 3.88);
  scene.add(aftLight);

  const anchors = (Object.keys(stations) as Station[]).map((id) => ({
    id, position: stations[id].getWorldPosition(new T.Vector3()),
  }));
  function markers(): Marker[] {
    const output: Marker[] = [];
    const distance = ({ position }: typeof anchors[number]) => position.distanceTo(camera.position);
    for (const anchor of [...anchors].sort((a, b) => distance(a) - distance(b))) {
      const { id, position } = anchor;
      if ((id === "science" || id === "engineering") && camera.position.z < position.z) continue;
      const p = position.clone().project(camera);
      if (Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) > 1) continue;
      output.push({
        id, x: (p.x + 1) * canvas.clientWidth / 2, y: (1 - p.y) * canvas.clientHeight / 2,
        near: distance(anchor) < 2.8,
      });
    }
    return output;
  }

  const held = new Set<string>();
  // Retain taps that begin and end between two animation frames.
  const taps = new Set<string>();
  const down = (code: string) => Number(held.has(code) || taps.has(code));
  const axis = (a: string, b: string) => down(a) - down(b);
  const input = new T.Vector2();
  let drag: { id: number; x: number; y: number } | undefined;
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
    const dt = previous ? Math.min(0.055, (time - previous) / 1000) : 1 / 60;
    if (held.size || taps.size || input.lengthSq()) {
      look(axis("ArrowRight", "ArrowLeft") * dt * 1.7, axis("ArrowDown", "ArrowUp") * dt * 1.3);
      const motion = new T.Vector2(axis("KeyD", "KeyA"), axis("KeyW", "KeyS")).add(input);
      motion.clampLength(0, 1).multiplyScalar(dt * 2.42);
      const sin = Math.sin(camera.rotation.y), cos = Math.cos(camera.rotation.y);
      walk(camera.position, cos * motion.x - sin * motion.y, -sin * motion.x - cos * motion.y);
      taps.clear();
    }
    previous = held.size || input.lengthSq() ? time : 0;
    if (previous) requestFrame();
    orbit.sky.position.copy(camera.position);
    renderer.render(scene, camera);
    onFrame(markers());
  }

  function stop() {
    held.clear();
    taps.clear();
    input.set(0, 0);
    drag = undefined;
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
    camera.fov = clamp(59 + 50 * (1.35 - camera.aspect), 59, 74);
    camera.updateProjectionMatrix();
    if (atSpawn) spawn();
    requestFrame();
  }
  function spawn() {
    const narrow = camera.aspect < 1;
    camera.position.set(narrow ? -1.14 : 0, 1.65, 1.63);
    camera.rotation.set(-0.055, narrow ? -0.046 : 0, 0);
    atSpawn = true;
  }
  function reset() {
    stop();
    spawn();
    requestFrame();
  }

  const events = new AbortController();
  const options = { signal: events.signal };
  window.addEventListener("keydown", (e) => {
    if (!active || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || !motionKeys.has(e.code)) return;
    if (e.target instanceof HTMLElement && e.target.closest("input,textarea,select,[contenteditable]")) return;
    e.preventDefault();
    held.add(e.code);
    taps.add(e.code);
    requestFrame();
  }, options);
  window.addEventListener("keyup", (e) => held.delete(e.code), options);
  window.addEventListener("blur", stop, options);
  document.addEventListener("visibilitychange", () => document.hidden ? stop() : requestFrame(), options);
  canvas.addEventListener("pointerdown", (e) => {
    if (!active || drag || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  }, options);
  canvas.addEventListener("pointermove", (e) => {
    if (drag?.id !== e.pointerId) return;
    const sensitivity = 2.5 / Math.max(470, canvas.clientHeight);
    look((e.clientX - drag.x) * sensitivity, (e.clientY - drag.y) * sensitivity);
    drag.x = e.clientX;
    drag.y = e.clientY;
    requestFrame();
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
    move(x: number, forward: number) {
      if (!active) return;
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
