import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { createPlanets } from "./planets";
export { worlds } from "./planets";

function stars() {
  const canvas = document.querySelector<HTMLCanvasElement>("#stars")!;
  const ctx = canvas.getContext("2d")!;
  const w = (canvas.width = innerWidth * 1.5);
  const h = (canvas.height = innerHeight * 1.5);
  const glow = ctx.createRadialGradient(
    w * 0.48,
    h * 0.4,
    0,
    w * 0.48,
    h * 0.4,
    w * 0.65,
  );
  glow.addColorStop(0, "#123144");
  glow.addColorStop(0.55, "#091524");
  glow.addColorStop(1, "#02050d");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < (w * h) / 850; i++) {
    const x = Math.random() * w,
      y = Math.random() * h;
    const size = 0.35 + Math.random() ** 6 * 1.45;
    ctx.globalAlpha = 0.15 + Math.random() * 0.8;
    ctx.fillStyle = i % 4 ? "#dcefff" : "#9ad6ff";
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
    if (size > 1.77) {
      ctx.fillRect(x - 5, y - 0.4, 10, 0.8);
      ctx.fillRect(x - 0.4, y - 5, 0.8, 10);
    }
  }
}

export function createScene(
  canvas: HTMLCanvasElement,
  context: WebGL2RenderingContext,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: true,
  });
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  camera.position.z = 8;
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minZoom = 0.55;
  controls.maxZoom = 3;
  controls.rotateSpeed = 0.55;
  let dirty = true;
  function invalidate() {
    dirty = true;
  }
  controls.addEventListener("change", invalidate);
  const planets = createPlanets(invalidate);
  const { system, globe, moon, sun } = planets;
  scene.add(system);
  const light = new T.DirectionalLight(0xfff5e7, 3);
  light.position.copy(sun);
  scene.add(moon, light, new T.AmbientLight(0x839cc7, 0.14));
  function resize() {
    invalidate();
    stars();
    const w = innerWidth,
      h = innerHeight;
    const compact = w / h < 1;
    const radius = Math.min(h * 0.332, w * (compact ? 0.246 : 0.193));
    const dx = compact ? 0 : 0.062 * w;
    const dy = compact ? -0.095 * h : -0.024 * h;
    camera.left = (-w / 2 - dx) / radius;
    camera.right = (w / 2 - dx) / radius;
    camera.top = (h / 2 + dy) / radius;
    camera.bottom = (-h / 2 + dy) / radius;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
    renderer.setSize(w, h, false);
  }
  resize();
  window.addEventListener("resize", resize);
  let previous = 0;
  let spinning = true;
  renderer.setAnimationLoop((time) => {
    if (spinning) globe.rotation.y += Math.min(time - previous, 100) * 0.000055;
    previous = time;
    controls.update();
    if (!dirty && !spinning) return;
    dirty = false;
    renderer.render(scene, camera);
  });
  return {
    select(index: number) {
      planets.select(index);
      controls.reset();
    },
    spin(on: boolean) {
      spinning = on;
    },
    zoom(amount: number) {
      invalidate();
      camera.zoom = T.MathUtils.clamp(
        camera.zoom * amount,
        controls.minZoom,
        controls.maxZoom,
      );
      camera.updateProjectionMatrix();
    },
    reset() {
      controls.reset();
    },
    orbit(horizontal: number, vertical: number) {
      controls.rotateLeft(horizontal);
      controls.rotateUp(vertical);
    },
  };
}
