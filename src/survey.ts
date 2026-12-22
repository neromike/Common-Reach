import "./survey.css";
import { createScene, worlds } from "./scene";

const el = (selector: string) => document.querySelector<HTMLElement>(selector)!;
const canvas = document.querySelector<HTMLCanvasElement>("#space")!;
const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
const viewer = context ? createScene(canvas, context) : null;
if (!viewer) {
  el("p").hidden = false;
  el("#spin").hidden = true;
  el("footer").hidden = true;
}
let index = 0;
function select(step: number) {
  index = (index + step + worlds.length) % worlds.length;
  const world = worlds[index];
  el("h1").textContent = world.name;
  el("#index").textContent = `0${index + 1} / 0${worlds.length}`;
  el("#kind").textContent = world.kind;
  el("dl").innerHTML =
    `<dt>Radius</dt><dd>${world.radius}</dd><dt>Day length</dt><dd>${world.day}</dd><dt>Moons</dt><dd>${world.moons}</dd>`;
  viewer?.select(index);
}
select(0);
el("#previous").onclick = () => select(-1);
el("#next").onclick = () => select(1);
el("#minus").onclick = () => viewer?.zoom(1 / 1.2);
el("#plus").onclick = () => viewer?.zoom(1.2);
el("#reset").onclick = () => viewer?.reset();
el("#info").onclick = () => {
  el("#data").hidden = !el("#data").hidden;
  el("#info").setAttribute("aria-expanded", String(!el("#data").hidden));
};
function spin(on: boolean) {
  el("#spin").setAttribute("aria-pressed", String(on));
  viewer?.spin(on);
}
spin(!matchMedia("(prefers-reduced-motion: reduce)").matches);
el("#spin").onclick = () =>
  spin(el("#spin").getAttribute("aria-pressed") !== "true");
el("#full").hidden = !document.fullscreenEnabled;
el("#full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
canvas.onkeydown = (e) => {
  if (e.key === "ArrowLeft") viewer?.orbit(0.15, 0);
  if (e.key === "ArrowRight") viewer?.orbit(-0.15, 0);
  if (e.key === "ArrowUp") viewer?.orbit(0, 0.15);
  if (e.key === "ArrowDown") viewer?.orbit(0, -0.15);
};
