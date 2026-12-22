import { useEffect, useEffectEvent, useRef, useState, type PointerEvent } from "react";
import type { createBridge, Landmark, Station } from "../bridge";
import type { View } from "../game";
import { activities, rooms, type Activity } from "../bridge/room";
import { activityIcons, activityName } from "./Directory";
import { Icon } from "./Icon";
import { useGame } from "./navigation";
import { applications, places, positions, type Application, type Assignments, type Place } from "../bridge/consoles";
import { Inventory } from "./Inventory";
import type { ObjectInfo } from "../bridge/inventory";
import { Workstations, useWorkstations } from "./Workstations";

type Scene = NonNullable<ReturnType<typeof createBridge>>;
const transit = { lift: "Call lift", select: "Choose deck", exit: "Step out", directory: "Wall directory" } as const;
const stations: Station[] = [...positions, "computer", ...Object.keys(activities) as Activity[],
  ...Object.keys(transit) as (keyof typeof transit)[]];
type Target = Application | Activity | keyof typeof transit;
const isActivity = (app: Target): app is Activity => app in activities;
const isTransit = (app: Target): app is keyof typeof transit => app in transit;
const actions = {
  science: "scan", engineering: "receiver", terminal: "briefing",
  command: "command", tactical: "tactical", operations: "operations",
} as const;
function isDesk(id: Station): id is Place { return id in places; }

function readouts({ heat, isolated, offset, time, scans, evidence, departure, watch, outcome }: View, assignments: Assignments) {
  const trace = evidence.at(-1)!.trace;
  const activePower = scans.find(p => p.mode === "active")!.power;
  const scoutRecovered = evidence.some(e => e.origin === "drone");
  return { heat, isolated, offset, time, trace, activePower, scoutRecovered, assignments, watch, completed: !!outcome, ...departure };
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
  const [selection, setSelection] = useState<Station | ObjectInfo | null>();
  const [count, setCount] = useState<number>();
  const [seated, setSeated] = useState(false);
  const browsing = selection !== undefined;
  const walking = active && !focused && !configuring;
  const [inCabinRoom, setInCabinRoom] = useState(false);
  const { go, view, travel, openSurvey } = useGame();
  const { home, bearing } = travel;
  const current = rooms[home.room];
  const [inOffice, setInOffice] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<Scene | null>(null);
  const pendingFace = useRef<Landmark | null>(null);
  const lastCabin = useRef(false);
  const lastOffice = useRef(false);
  const nearestDesk = useRef<Place | null>(null);
  const sitting = useRef(false);
  const nearest = useRef<Station | null>(null);
  const prompt = useRef<HTMLButtonElement>(null);
  const labels = useRef(new Map<Station, HTMLDivElement>());
  const state = useRef({ active, focused, speaking, home });
  const panels = useRef(readouts(view, assignments));
  const stick = useRef<HTMLDivElement>(null);

  useEffect(() => {
    panels.current = readouts(view, assignments);
    if (active) scene.current?.updateReadouts(panels.current);
  }, [view, active, assignments]);

  function useStation(id: Station) {
    if (!scene.current?.canUse(id)) return;
    setSelection(undefined);
    openStation(isDesk(id) ? assignments[id] : id);
  }
  const activate = useEffectEvent(useStation);
  function inspect(o: Station | ObjectInfo | null) {
    if (o === "lift" || o === "select" || o === "directory") return useStation(o);
    if (o && typeof o !== "string" && o.seat !== undefined) {
      scene.current?.act(o.id, "sit");
      setSelection(undefined);
    } else setSelection(o);
  }
  const examine = useEffectEvent(inspect);

  // The camera updates only DOM transforms. Never render the station tree per frame.
  useEffect(() => {
    let disposed = false;
    async function load() {
      const { createBridge } = await import("../bridge");
      if (disposed) return;
      const bridge = createBridge(canvas.current!, (markers, captain, sittingDown, aimed, cabinRoom = false) => {
        const hint = prompt.current!;
        hint.hidden = !aimed;
        if (aimed) {
          hint.querySelector("b")!.textContent = aimed.seat !== undefined ? "Sit on" : aimed.storage ? "Open" : "Examine";
          hint.querySelector("span")!.textContent = aimed.name;
        }
        if (lastCabin.current !== cabinRoom) {
          lastCabin.current = cabinRoom;
          setInCabinRoom(cabinRoom);
        }
        if (sittingDown !== sitting.current) {
          sitting.current = sittingDown;
          setSeated(sittingDown);
        }
        if (captain !== lastOffice.current) {
          lastOffice.current = captain;
          setInOffice(captain);
        }
        const desk = markers.find(m => m.near && isDesk(m.id))?.id;
        nearestDesk.current = desk && isDesk(desk) ? desk : null;
        nearest.current = markers.find(m => m.near)?.id ?? null;
        for (const [id, label] of labels.current) {
          const marker = markers.find(m => m.id === id);
          if (!marker && label.hidden) continue;
          label.hidden = !marker;
          label.classList.toggle("near", nearest.current === id);
          if (marker) {
            label.classList.toggle("distant", !marker.near);
            const range = label.querySelector("small")!;
            const value = marker.distance.toFixed(1) + " m";
            if (range.textContent !== value) range.textContent = value;
            label.style.setProperty("--x", marker.x + "px");
            label.style.setProperty("--y", marker.y + "px");
          }
        }
      }, examine, state.current.home.room);
      if (!bridge) return onUnavailable();
      scene.current = bridge;
      setCount(bridge.kit().carried.length);
      bridge.updateReadouts(panels.current);
      bridge.setPreferences(state.current.home);
      bridge.setActive(state.current.active);
      bridge.setComputer(state.current.focused, state.current.speaking);
      if (pendingFace.current) bridge.face(pendingFace.current);
    }
    load().catch(onUnavailable);
    return () => {
      disposed = true;
      scene.current?.dispose();
      scene.current = null;
    };
  }, [onUnavailable]);

  useEffect(() => {
    state.current.home = home;
    scene.current?.travel(home.room);
    scene.current?.setPreferences(home);
  }, [home]);
  useEffect(() => {
    if (!bearing) return;
    if (scene.current) scene.current.face(bearing.target);
    else pendingFace.current = bearing.target;
  }, [bearing]);

  useEffect(() => {
    state.current.active = active && !configuring;
    scene.current?.setActive(state.current.active);
  }, [active, configuring]);
  useEffect(() => {
    if (!walking) setSelection(undefined);
  }, [walking]);
  useEffect(() => {
    state.current.focused = focused;
    state.current.speaking = speaking;
    scene.current?.setComputer(focused, speaking);
  }, [focused, speaking]);
  useEffect(() => {
    if (!walking) return;
    function interact(e: KeyboardEvent) {
      if (!scene.current || e.altKey || e.ctrlKey || e.metaKey || e.repeat || e.defaultPrevented) return;
      const id = nearest.current;
      if (e.code === "KeyE") {
        if (id) activate(id);
        else examine(scene.current.aimedAt() ?? null);
      }
      if (e.code === "KeyI") setSelection(current => current === null ? undefined : null);
      if (e.key === "Escape" && browsing) {
        e.preventDefault();
        e.stopPropagation();
        setSelection(undefined);
      }
      if (e.code === "KeyC" && scene.current?.canUse("computer")) {
        e.preventDefault();
        activate("computer");
      }
      if (e.code === "KeyB") scene.current?.faceOffice();
      if (e.code === "KeyF" && nearestDesk.current && scene.current?.canUse(nearestDesk.current)) configure(nearestDesk.current);
      if (e.code === "KeyL") scene.current?.faceLift();
      if (e.code === "KeyR") scene.current?.reset();
    }
    window.addEventListener("keydown", interact, true);
    return () => window.removeEventListener("keydown", interact, true);
  }, [walking, configure, browsing]);

  function openStation(app: Target) {
    if (app === "lift") scene.current?.callLift();
    else if (app === "select") travel.show("lift");
    else if (app === "exit") scene.current?.stepOut();
    else if (app === "directory") travel.show("directory");
    else if (isActivity(app)) travel.interact(app);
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
    <canvas ref={canvas} aria-label={current.name + ". Walk with WASD, drag or use arrows to look."} />
    <div hidden={focused}>
      <div className="vignette" />
      <div className="reticle" />
      {stations.map(id => {
        const app = isDesk(id) ? assignments[id] : id;
        const title = isTransit(app) ? transit[app] : isActivity(app) ?
          activityName(app, home.evening, !!view.outcome) : applications[app];
        const icon = isActivity(app) ? activityIcons[app] : app === "exit" ? "arrow" : app === "select" ? "lift" : app;
        const label = isDesk(id) && app !== "survey" ? "Use " + title + " console" : id === "computer" ? "Talk to Meridian" : title;
        return <div key={id} hidden className={"marker target-" + id}
          ref={item => { if (item) labels.current.set(id, item); else labels.current.delete(id); }}>
          <span className="waypoint"><Icon name={icon} />{title}<small /></span>
          <span className="operate">
            <button aria-label={label} onClick={() => useStation(id)}>
              <Icon name={icon} />{title}<kbd>E</kbd>
            </button>
            {isDesk(id) && <button aria-label={"Configure " + places[id] + " workstation"}
              title="Configure workstation (F)" onClick={() => { if (scene.current?.canUse(id)) configure(id); }}><Icon name="configure" /></button>}
          </span>
          {id !== "select" && id !== "exit" && <i />}
        </div>;
      })}
      {home.room === "bridge" && !inOffice ? <aside className="assignment">
        <div className="eyebrow"><span className="beacon" />{view.outcome ? "Watch complete" : "Current assignment"}</div>
        <h1>{view.title}</h1>
        <p>{view.objective}</p>
        <button className="brief-link" onClick={() => travel.show("directory")}>
          Find a station<Icon name="arrow" />
        </button>
      </aside> : <aside className="assignment room-name" aria-live="polite">
        <div className="eyebrow"><span className="beacon" />Meridian · Deck {current.deck}</div>
        <h1>{inOffice ? "Captain’s room" : inCabinRoom ? "Your cabin" : current.name}</h1>
      </aside>}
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
      <div className="arriving" role="status"><Icon name="lift" />Turbolift · Deck {current.deck} · {current.name}</div>
      <div className="pocket">
        <button hidden className="examine" ref={prompt} onClick={() => inspect(scene.current?.aimedAt() ?? null)}>
          <Icon name="inspect" /><b /> <span />
        </button>
        {seated && <button className="stand" onClick={() => scene.current?.stand()}><Icon name="seat" />Stand up</button>}
        <button aria-label="Inventory" disabled={count === undefined} title="Inventory and nearby objects (I)" onClick={() => { if (scene.current) setSelection(current => current === null ? undefined : null); }}>
          <Icon name="bag" /><span>Inventory</span>{!!count && <b>{count}</b>}<kbd>I</kbd>
        </button>
      </div>
      <div className="view-tools">
        {home.room === "bridge" && <button className="office-link"
          aria-label={inOffice ? "Face bridge" : "Face captain’s room"}
          title={inOffice ? "Face bridge (B)" : "Face captain’s room (B)"}
          onClick={() => scene.current?.faceOffice()}>
          <Icon name={inOffice ? "bridge" : "command"} />
          {inOffice ? "To bridge" : "Captain’s room"}<kbd>B</kbd>
        </button>}
        {document.fullscreenEnabled && <button title="Toggle fullscreen" aria-label="Toggle fullscreen"
          onClick={() => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()}>
          <Icon name="full" /></button>}
      </div>
    </div>
    {walking && browsing && scene.current && <Inventory scene={scene.current} selection={selection}
      select={inspect} close={() => setSelection(undefined)} activate={useStation} assignments={assignments} changed={setCount} />}
    {configuring && <Workstations {...workstations} />}
  </div>;
}
