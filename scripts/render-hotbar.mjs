// Rebuild the transparent inventory strip from the same 3D items as the bridge.
// Run node scripts/render-hotbar.mjs after changing a portable model.
import { writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import { build } from "vite";

const entry = "hotbar-renderer";
const bundle = await build({
  configFile: false, logLevel: "silent",
  plugins: [{
    name: entry,
    resolveId: id => id === entry ? entry : null,
    load: id => id === entry ? `
      import * as T from "three";
      import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
      import { portable } from "./src/bridge/portable";
      import { itemViews } from "./src/ui/itemViews";
      Object.assign(window, { T, RoomEnvironment, portable, itemViews });
    ` : null,
  }],
  build: { write: false, minify: false, rollupOptions: { input: entry } },
});
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
try {
  const page = await browser.newPage();
  page.on("pageerror", console.error);
  await page.addScriptTag({ content: bundle.output[0].code });
  const url = await page.evaluate(renderItems);
  await writeFile("src/ui/hotbar.webp", Buffer.from(url.split(",")[1], "base64"));
} finally { await browser.close(); }

function renderItems() {
  const { T, RoomEnvironment, portable, itemViews } = window;
  const size = 112;
  const strip = document.createElement("canvas");
  strip.width = size * itemViews.length;
  strip.height = size;
  const ctx = strip.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setSize(size * 4, size * 4);
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = T.NeutralToneMapping;
  const scene = new T.Scene();
  scene.environment = new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.01).texture;
  scene.environmentIntensity = 0.21;
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 10);
  camera.position.z = 4;
  const main = new T.DirectionalLight(0xfff0d8, 3.1);
  main.position.set(-3, 4, 3);
  main.castShadow = true;
  main.shadow.mapSize.set(1024, 1024);
  Object.assign(main.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5, far: 10 });
  main.shadow.normalBias = 0.003;
  main.shadow.radius = 4;
  const rim = new T.DirectionalLight(0xcceeff, 4.5);
  rim.position.set(3, 1, -3);
  scene.add(main, rim, new T.HemisphereLight(0xd9f7ff, 0xffcba2, 0.25));

  // A repeatable fine grain picks up highlights on the fruit and toast.
  let seed = 85076;
  const pores = new Uint8Array(128 * 128);
  for (let i = 0; i < pores.length; i++) pores[i] = (seed = seed * 16807 % 2147483647) & 255;
  const peel = new T.DataTexture(pores, 128, 128, T.RedFormat);
  peel.magFilter = peel.minFilter = T.LinearFilter;
  peel.needsUpdate = true;
  itemViews.forEach(({ item: name, yaw, pitch, used }, i) => {
    const item = portable(name, used);
    item.traverse(mesh => {
      if (!mesh.isMesh) return;
      if (mesh.material.transparent) mesh.visible = false;
      if (!mesh.material.isMeshLambertMaterial) return;
      mesh.castShadow = mesh.receiveShadow = true;
      const food = ["orange", "fruit", "toast"].includes(name);
      mesh.material = new T.MeshStandardMaterial({
        vertexColors: true, roughness: food ? 0.49 : 0.35, metalness: name === "tool" ? 0.5 : 0.07,
        bumpMap: food ? peel : null, bumpScale: name === "orange" ? 1.1 : 0.45,
      });
    });
    item.rotation.set(T.MathUtils.degToRad(pitch), -T.MathUtils.degToRad(yaw), 0);
    const bounds = new T.Box3();
    item.updateMatrixWorld();
    item.traverseVisible(mesh => { if (mesh.isMesh) bounds.expandByObject(mesh, true); });
    const { x, y } = bounds.getSize(new T.Vector3());
    item.scale.setScalar(1.89 / Math.max(x, y));
    bounds.getCenter(item.position).multiplyScalar(-item.scale.x);
    scene.add(item);
    renderer.render(scene, camera);
    ctx.drawImage(renderer.domElement, size * i, 0, size, size);
    scene.remove(item);
  });
  return strip.toDataURL("image/webp", 0.975);
}
