import { useEffect, useEffectEvent, useRef, useState, type PointerEvent } from "react";
import type { createBridge, Landmark, Station } from "../bridge";
import type { View } from "../game";
import { activities, rooms, roomList, type Room, type Activity } from "../bridge/room";
import { activityIcons, activityName } from "./Directory";
import { Icon } from "./Icon";
import { useGame } from "./navigation";
import { applications, places, positions, type Application, type Assignments, type Place } from "../bridge/consoles";
import { Inventory } from "./Inventory";
import { Navigation } from "./FlightPanel";
import type { NavView } from "../flight/pilot";
import { CrewDialog } from "./CrewDialog";
import { Hotbar } from "./Hotbar";
import type { Conversation } from "../bridge/conversation";
import { hotbar, outputDish, type ObjectInfo } from "../bridge/inventory";
import { Workstations, useWorkstations } from "./Workstations";

type Scene = NonNullable<ReturnType<typeof createBridge>>;
const transit = { lift: "Call lift", select: "Choose deck", exit: "Step out", directory: "Wall directory" } as const;
const stations: Station[] = [...positions, "navigation", "computer", ...Object.keys(activities) as Activity[],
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
  const [ready, setReady] = useState(false);
  const [, refresh] = useState(0);
  const [aboard, setAboard] = useState(false);
  const [conversation, converse] = useState<Conversation>();
  const floorKeys = useRef(new Map<Room, HTMLButtonElement>());
  const previousLift = useRef(false);
  const [seated, setSeated] = useState(false);
  const browsing = selection !== undefined;
  const [nav, setNav] = useState<NavView | null>(null);
  const walking = active && !focused && !configuring && !conversation && !nav;
  const [inCabinRoom, setInCabinRoom] = useState(false);
  const { go, view, travel, openSurvey } = useGame();
  const { home, bearing } = travel;
  const current = rooms[home.room];
  const slots = hotbar(travel.items);
  const dish = outputDish(travel.items);
  const [passenger, setPassenger] = useState<string>();
  const requestRide = useEffectEvent((deck: Room, name: string) => {
    setPassenger(name);
    setSelection(undefined);
    travel.ride(deck);
  });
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

  function navigate(view: NavView | null) {
    scene.current?.setNavigation(view);
    setNav(view);
  }
  function findHelm() {
    const bridge = scene.current;
    if (bridge?.atHelm || bridge?.canUse("navigation")) navigate("chart");
    else bridge?.face("navigation");
  }
  const navKey = useEffectEvent(findHelm);
  function chooseSlot(index: number) {
    const item = slots[index];
    if (item) setSelection(current => current && typeof current !== "string" && current.id === item.id ? undefined : item);
  }
  function chooseFloor(deck: Room) {
    if (walking && scene.current?.canUse("select") && deck !== home.room) {
      setPassenger(undefined);
      setSelection(undefined);
      travel.ride(deck);
    }
  }
  function collect() {
    setSelection(undefined);
    if (!travel.collect()) travel.show("fabricator");
  }
  function useStation(id: Station) {
    if (!scene.current?.canUse(id)) return;
    if (id === "fabricator" && dish) return collect();
    setSelection(undefined);
    openStation(isDesk(id) ? assignments[id] : id);
  }
  const activate = useEffectEvent(useStation);
  function inspect(o: Station | ObjectInfo | null) {
    if (o === "navigation" || o === "lift" || o === "select" || o === "directory") return useStation(o);
    if (o && typeof o !== "string" && o.crew) {
      const response = scene.current?.talk(o.id);
      if (!response) return;
      if (!response.accepted) return setSelection({ ...o, description: response.reason });
      setSelection(undefined);
      converse(response.conversation);
      return;
    }
    if (o && typeof o !== "string") {
      if (o.action === "fabricator" && scene.current?.canUse("fabricator")) return useStation("fabricator");
      if (dish?.id === o.id) return collect();
    }
    if (o && typeof o !== "string" && o.seat !== undefined) {
      scene.current?.act(o.id, "sit");
      setSelection(undefined);
    } else setSelection(o);
  }
  const examine = useEffectEvent(inspect);
  const slotKey = useEffectEvent(chooseSlot);
  const floorKey = useEffectEvent(chooseFloor);

  // The camera updates only DOM transforms. Never render the station tree per frame.
  useEffect(() => {
    let disposed = false;
    async function load() {
      const { createBridge } = await import("../bridge");
      if (disposed) return;
      const bridge = createBridge(canvas.current!, (markers, captain, sittingDown, aimed, cabinRoom = false) => {
        const hint = prompt.current!;
        hint.hidden = !aimed || !!(aimed.action === "fabricator" && scene.current?.canUse("fabricator"));
        if (aimed) {
          hint.querySelector("b")!.textContent = aimed.crew ? "Talk to" : aimed.seat !== undefined ? "Sit on" :
            aimed.storage ? "Open" : travel.items[aimed.id]?.room === "replicator" ? "Pick up" : "Examine";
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
        const inside = !!scene.current?.aboard;
        if (inside !== previousLift.current) {
          previousLift.current = inside;
          setAboard(inside);
          setSelection(undefined);
        }
        const keys = scene.current?.liftKeys() ?? [];
        for (const [deck, button] of floorKeys.current) {
          const key = keys.find(k => k.deck === deck);
          button.hidden = !key;
          if (key) Object.assign(button.style, {
            left: key.x + "px", top: key.y + "px", width: key.width + "px", height: key.height + "px",
          });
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
      }, examine, state.current.home.room, travel.items, requestRide, travel.flight);
      if (!bridge) return onUnavailable();
      scene.current = bridge;
      setReady(true);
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
    scene.current?.refreshInventory();
  }, [travel.revision]);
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
      if (e.code === "KeyN" && home.room === "bridge") navKey();
      if (e.code === "KeyE") {
        const aimed = scene.current.aimedAt();
        if (aimed?.crew) examine(aimed);
        else if (id) activate(id);
        else if (scene.current.aboard) activate("select");
        else examine(aimed ?? null);
      }
      if (/^[1-8]$/.test(e.key)) {
        const index = Number(e.key) - 1;
        if (scene.current.aboard) {
          if (roomList[index]) floorKey(roomList[index]);
        } else slotKey(index);
        e.preventDefault();
      }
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
  }, [walking, configure, browsing, home.room]);

  function openStation(app: Target) {
    if (app === "navigation") navigate("chart");
    else if (app === "lift") scene.current?.callLift();
    else if (app === "select") { setPassenger(undefined); travel.show("lift"); }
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
    <div hidden={focused || !!nav}>
      <div className="vignette" />
      <div className="reticle" />
      {roomList.map((deck, i) => <button hidden key={deck} className="floor-key"
        aria-label={rooms[deck].name} aria-keyshortcuts={String(i + 1)} disabled={deck === home.room}
        ref={el => { if (el) floorKeys.current.set(deck, el); else floorKeys.current.delete(deck); }}
        onClick={() => chooseFloor(deck)} />)}
      {stations.map(id => {
        const app = isDesk(id) ? assignments[id] : id;
        const title = app === "fabricator" && dish ? "Pick up " + dish.name : isTransit(app) ? transit[app] : isActivity(app) ?
          activityName(app, home.evening, !!view.outcome) : applications[app];
        const icon = isActivity(app) ? activityIcons[app] : app === "exit" ? "arrow" : app === "select" ? "lift" : app;
        const label = id === "navigation" ? "Navigation console" : isDesk(id) && app !== "survey" ? "Use " + title + " console" : id === "computer" ? "Talk to Meridian" : title;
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
        <button className="brief-link nav-link" disabled={!ready} aria-label="Navigation" onClick={findHelm}><Icon name="navigation" />Navigation<kbd>N</kbd></button>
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
      <div className="arriving" role="status"><Icon name="lift" /><span>{passenger ? passenger + " chose" : "Turbolift ·"} Deck {current.deck} · {current.name}</span></div>
      <div className="pocket">
        <button hidden className="examine" ref={prompt} onClick={() => inspect(scene.current?.aimedAt() ?? null)}>
          <Icon name="inspect" /><b /> <span />
        </button>
        {seated && scene.current?.atHelm && <div className="chair-controls">
          <button onClick={() => navigate("chart")}><Icon name="navigation" />Star chart</button>
          <button onClick={() => navigate("helm")}><Icon name="command" />Manual helm</button>
        </div>}
        {seated && <button className="stand" onClick={() => scene.current?.stand()}><Icon name="seat" />Stand up</button>}
        {ready && !aboard && <Hotbar slots={slots} choose={chooseSlot}
          selected={selection && typeof selection !== "string" ? selection.id : undefined}
          nearby={() => setSelection(current => current === null ? undefined : null)} />}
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
      select={inspect} close={() => setSelection(undefined)} activate={useStation} assignments={assignments} changed={() => refresh(n => n + 1)} />}
    {nav && scene.current && <Navigation pilot={scene.current.pilot} view={nav} navigate={navigate} />}
    {conversation && <CrewDialog conversation={conversation} close={() => {
      scene.current?.endConversation();
      converse(undefined);
    }} />}
    {configuring && <Workstations {...workstations} />}
  </div>;
}
