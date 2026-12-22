import { useEffect, useEffectEvent, useRef, type PointerEvent } from "react";
import type { createBridge, Station } from "../bridge";
import type { View } from "../game";
import { Icon } from "./Icon";
import { useGame } from "./navigation";
import { applications, places, positions, type Application, type Assignments, type Place } from "../bridge/consoles";
import { Workstations, useWorkstations } from "./Workstations";

type Scene = NonNullable<ReturnType<typeof createBridge>>;
const stations: Station[] = [...positions, "computer", "lift", "lounge"];
const actions = {
  science: "scan", engineering: "receiver", terminal: "briefing",
  command: "command", tactical: "tactical", operations: "operations",
} as const;
function isDesk(id: Station): id is Place { return id in places; }

function readouts({ heat, isolated, offset, time, evidence, departure, watch, outcome }: View, assignments: Assignments) {
  const latest = evidence.at(-1)!;
  const trace = latest.origin === "station" ? null : latest.trace;
  return { heat, isolated, offset, time, trace, assignments, watch, completed: !!outcome, ...departure };
}

interface Props {
  active: boolean;
  focused: boolean;
  speaking: boolean;
  onComputer(): void;
  onUnavailable(): void;
}

export function Bridge({ active, focused, speaking, onUnavailable, onComputer }: Props) {
  const workstations = useWorkstations();
  const { assignments, configuring, configure } = workstations;
  const walking = active && !focused && !configuring;
  const { go, view, openSurvey } = useGame();
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<Scene | null>(null);
  const nearestDesk = useRef<Place>("port");
  const nearest = useRef<Station | null>(null);
  const labels = useRef(new Map<Station, HTMLDivElement>());
  const state = useRef({ active, focused, speaking });
  const panels = useRef(readouts(view, assignments));
  const stick = useRef<HTMLDivElement>(null);

  useEffect(() => {
    panels.current = readouts(view, assignments);
    if (active) scene.current?.updateReadouts(panels.current);
  }, [view, active, assignments]);

  const activate = useEffectEvent((id: Station) => openStation(isDesk(id) ? assignments[id] : id));

  // The camera updates only DOM transforms. Never render the station tree per frame.
  useEffect(() => {
    let disposed = false;
    async function load() {
      const { createBridge } = await import("../bridge");
      if (disposed) return;
      const bridge = createBridge(canvas.current!, markers => {
        const desk = markers.find(m => isDesk(m.id))?.id;
        if (desk && isDesk(desk)) nearestDesk.current = desk;
        nearest.current = markers.find(m => m.near)?.id ?? null;
        for (const [id, label] of labels.current) {
          const marker = markers.find(m => m.id === id);
          label.hidden = !marker;
          label.classList.toggle("near", nearest.current === id);
          if (marker) {
            label.style.setProperty("--x", marker.x + "px");
            label.style.setProperty("--y", marker.y + "px");
          }
        }
      }, activate, () => go("lounge"));
      if (!bridge) return onUnavailable();
      scene.current = bridge;
      bridge.updateReadouts(panels.current);
      bridge.setActive(state.current.active);
      bridge.setComputer(state.current.focused, state.current.speaking);
    }
    load().catch(onUnavailable);
    return () => {
      disposed = true;
      scene.current?.dispose();
      scene.current = null;
    };
  }, [onUnavailable, go]);

  useEffect(() => {
    state.current.active = active && !configuring;
    scene.current?.setActive(state.current.active);
  }, [active, configuring]);
  useEffect(() => {
    state.current.focused = focused;
    state.current.speaking = speaking;
    scene.current?.setComputer(focused, speaking);
  }, [focused, speaking]);
  useEffect(() => {
    if (!walking) return;
    function interact(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat || e.defaultPrevented) return;
      const id = nearest.current;
      if (e.code === "KeyE" && id) activate(id);
      if (e.code === "KeyF") configure(nearestDesk.current);
      if (e.code === "KeyL") scene.current?.faceLift();
      if (e.code === "KeyR") scene.current?.reset();
    }
    window.addEventListener("keydown", interact);
    return () => window.removeEventListener("keydown", interact);
  }, [walking, configure]);

  function openStation(app: Application | "lift" | "lounge") {
    if (app === "lift") scene.current?.callLift();
    else if (app === "lounge") scene.current?.ride();
    else if (app === "computer") onComputer();
    else if (app === "survey") openSurvey();
    else go(actions[app]);
  }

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
    <div hidden={focused}>
      <div className="vignette" />
      <div className="reticle" />
      {stations.map(id => {
        const app = isDesk(id) ? assignments[id] : id;
        const title = app === "lift" ? "Call lift" : app === "lounge" ? "Travel to lounge" : applications[app];
        const label = isDesk(id) && app !== "survey" ? "Use " + title + " console" : id === "computer" ? "Talk to Meridian" : title;
        return <div key={id} hidden className={"marker target-" + id}
          ref={item => { if (item) labels.current.set(id, item); else labels.current.delete(id); }}>
          <span>
            <button aria-label={label} onClick={() => openStation(app)}>
              <Icon name={app === "lounge" ? "lift" : app} />{title}<kbd>E</kbd>
            </button>
            {isDesk(id) && <button aria-label={"Configure " + places[id] + " workstation"}
              title="Configure workstation (F)" onClick={() => configure(id)}><Icon name="configure" /></button>}
          </span>
          {id !== "lounge" && <i />}
        </div>;
      })}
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
        <button title="Face lift (L)" aria-label="Face lift" onClick={() => scene.current?.faceLift()}><Icon name="lift" /></button>
        <button title="Recenter view (R)" aria-label="Recenter view" onClick={() => scene.current?.reset()}><Icon name="reset" /></button>
        {document.fullscreenEnabled && <button title="Toggle fullscreen" aria-label="Toggle fullscreen"
          onClick={() => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()}>
          <Icon name="full" /></button>}
      </div>
    </div>
    {configuring && <Workstations {...workstations} />}
  </div>;
}
