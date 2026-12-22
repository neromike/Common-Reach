import { useEffect, useRef, type PointerEvent } from "react";
import type { createBridge, Station } from "../bridge";
import type { View } from "../game";
import { Icon } from "./Icon";
import { decks, useGame } from "./navigation";

type Scene = NonNullable<ReturnType<typeof createBridge>>;
const stations: Station[] = ["science", "engineering", "terminal", "survey"];
const actions = { science: "scan", engineering: "receiver", terminal: "briefing" } as const;

function readouts({ heat, isolated, offset, time, evidence }: View) {
  const latest = evidence.at(-1)!;
  const trace = latest.origin === "station" ? null : latest.trace;
  return { heat, isolated, offset, time, trace };
}

interface Props {
  active: boolean;
  onUnavailable(): void;
}

export function Bridge({ active, onUnavailable }: Props) {
  const { go, view, openSurvey } = useGame();
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<Scene | null>(null);
  const nearest = useRef<Station | null>(null);
  const labels = useRef(new Map<Station, HTMLButtonElement>());
  const enabled = useRef(active);
  const panels = useRef(readouts(view));
  const stick = useRef<HTMLDivElement>(null);

  useEffect(() => {
    panels.current = readouts(view);
    if (active) scene.current?.updateReadouts(panels.current);
  }, [view, active]);

  // The camera updates only DOM transforms. Never render the station tree per frame.
  useEffect(() => {
    let disposed = false;
    async function load() {
      const { createBridge } = await import("../bridge");
      if (disposed) return;
      const bridge = createBridge(canvas.current!, markers => {
        nearest.current = markers.find(m => m.near)?.id ?? null;
        for (const [id, button] of labels.current) {
          const marker = markers.find(m => m.id === id);
          button.hidden = !marker;
          if (marker) {
            button.style.transform = `translate3d(${marker.x}px, ${marker.y}px, 0) translate(-50%, -100%)`;
            button.classList.toggle("near", nearest.current === id);
          }
        }
      });
      if (!bridge) return onUnavailable();
      scene.current = bridge;
      bridge.updateReadouts(panels.current);
      bridge.setActive(enabled.current);
    }
    load().catch(onUnavailable);
    return () => {
      disposed = true;
      scene.current?.dispose();
      scene.current = null;
    };
  }, [onUnavailable]);

  useEffect(() => {
    enabled.current = active;
    scene.current?.setActive(active);
    if (!active) return;
    function interact(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
      if (e.code === "KeyE" && nearest.current) labels.current.get(nearest.current)?.click();
      if (e.code === "KeyR") scene.current?.reset();
    }
    window.addEventListener("keydown", interact);
    return () => window.removeEventListener("keydown", interact);
  }, [active]);

  function move(e: PointerEvent<HTMLDivElement>) {
    const pad = e.currentTarget;
    if (!pad.hasPointerCapture(e.pointerId)) return;
    const rect = pad.getBoundingClientRect();
    const dx = e.clientX - rect.x - rect.width / 2;
    const dy = e.clientY - rect.y - rect.height / 2;
    const scale = Math.max(rect.width / 3, Math.hypot(dx, dy));
    stick.current!.style.transform = `translate(${dx / scale * 28}px,${dy / scale * 28}px)`;
    scene.current?.move(dx / scale, -dy / scale);
  }

  return <div className="bridge-view">
    <canvas ref={canvas} aria-label="Meridian bridge. Walk with WASD, drag or use arrows to look." />
    <div className="vignette" />
    <div className="reticle" />
    {stations.map(id => <button key={id} hidden className="marker"
      aria-label={id === "survey" ? "Orbital survey" : "Use " + decks[id].label + " console"}
      ref={item => { if (item) labels.current.set(id, item); else labels.current.delete(id); }}
      onClick={() => id === "survey" ? openSurvey() : go(actions[id])}>
      <span><Icon name={id} />{id === "survey" ? "Orbital survey" : decks[id].label}<kbd>E</kbd></span>
      <i />
    </button>)}
    <aside className="assignment">
      <div className="eyebrow"><span className="beacon" />{view.outcome ? "Watch complete" : "Current assignment"}</div>
      <h1>{view.title}</h1>
      <p>{view.objective}</p>
      <button className="brief-link" onClick={() => go(view.outcome ? "command" : "briefing")}>
        {view.outcome ? "View debrief" : "View briefing"}<Icon name="arrow" />
      </button>
    </aside>
    <div className="joystick" aria-hidden="true"
      onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); move(e); }}
      onPointerMove={move} onLostPointerCapture={() => {
        stick.current!.style.transform = "";
        scene.current?.move(0, 0);
      }}><div ref={stick} /></div>
    <div className="walk-hint">
      <span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Move</span>
      <span><Icon name="mouse" /> Drag to look</span>
    </div>
    <div className="view-tools">
      <button title="Recenter view (R)" aria-label="Recenter view" onClick={() => scene.current?.reset()}><Icon name="reset" /></button>
      {document.fullscreenEnabled && <button title="Toggle fullscreen" aria-label="Toggle fullscreen"
        onClick={() => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()}>
        <Icon name="full" /></button>}
    </div>
  </div>;
}
