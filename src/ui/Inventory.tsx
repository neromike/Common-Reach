import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { createBridge, Station } from "../bridge";
import { useLabels, type Action, type ObjectInfo } from "../bridge/inventory";
import { activities } from "../bridge/room";
import { applications, places, type Assignments, type Place } from "../bridge/consoles";
import { useGame } from "./navigation";
import { Icon } from "./Icon";
import "./inventory.css";

type Scene = NonNullable<ReturnType<typeof createBridge>>;
type Selection = Station | ObjectInfo | null;

function stationInfo(id: Station, assignments: Assignments) {
  if (id in places) {
    const desk = id as Place;
    const station = applications[assignments[desk]];
    return { name: station, description: places[desk] + " workstation. Its touch panel is linked to " + station + ". Use the sliders beside its label to change the assignment." };
  }
  const descriptions = {
    brief: "The captain’s terminal has a direct link to Kepler traffic control. File the departure recommendation here.",
    archive: "A shelf of records from previous watches. It keeps the original traces alongside the officer’s notes.",
    plot: "The flight plot tracks Sable’s departure window and Meridian’s approach angle.",
    systems: "The systems display links the helm and scout bay. Its outer ring shows how much heat the receiver has stored.",
    receiver: "The ranging receiver compares the return pulse with its clock reference. Isolate the clock or flush the heat buffer here.",
    scout: "A short-range optical scout rests in its charging cradle. Its instruments have their own clock.",
    manual: "A field manual for the ranging array. The open page shows the current power and clock configuration.",
    lights: "A dimmable ring lamp. Its bedside control switches the whole cabin between day and evening light.",
    records: "A personal copy of the watch archive, synchronized with the captain’s library.",
    messages: "Your private terminal holds messages from the crew and the current assignment.",
    meal: "The window table is set for two. There’s an open seat for the officer on watch.",
    observe: "A stabilized telescope tracks the ring plane of Caelus as Meridian moves.",
    fabricator: "A recessed replicator draws from the ship’s supply of ingredients. Choose a setting for the crew table.",
    computer: "Meridian’s voice is focused in this suspended core. The light pulses as the ship answers.",
    lift: "The turbolift turns inside its shaft to line up with the selected deck.",
    directory: "A directory of the four decks served by this turbolift.",
    exit: "The doors are open.", select: "Choose a deck from inside the turbolift.",
  };
  const key = id as keyof typeof descriptions;
  const names = { ...activities, lift: "Turbolift", directory: "Directory", computer: "Meridian", exit: "Step out", select: "Choose deck" };
  return { name: names[key], description: descriptions[key] };
}

type Kit = ReturnType<Scene["kit"]>;
function contents(kit: Kit) {
  return [...kit.stations, ...kit.nearby.map(o => o.id)].join("/");
}

export function Inventory({ scene, selection, select, close, activate, assignments, changed }: {
  scene: Scene; selection: Selection; select(next: Selection): void; close(): void; activate(id: Station): void;
  assignments: Assignments; changed(count: number): void;
}) {
  const panel = useRef<HTMLElement>(null);
  const [feedback, setFeedback] = useState<{ target: Selection; text: string }>();
  const message = feedback?.target === selection && feedback.text;
  const [, refresh] = useState(0);
  const { travel } = useGame();
  const station = typeof selection === "string" ? selection : null;
  const prop = typeof selection === "object" ? selection : null;
  const container = prop?.storage ? prop.id : undefined;
  const kit = scene.kit(container);
  const obj = prop ?? (station && stationInfo(station, assignments));
  const carried = kit.carried.some(o => o.id === prop?.id);
  const reachable = prop ? carried || kit.nearby.some(o => o.id === prop.id) : !!station && scene.canUse(station);
  const previous = contents(kit);

  // The card lives alongside the viewport. Only redraw the list if its
  // membership or order changes as the player or crew walk around.
  const onFrame = useEffectEvent(() => {
    const next = scene.kit();
    if (container && !next.nearby.some(o => o.id === container)) return close();
    if (contents(next) !== previous) refresh(i => i + 1);
  });
  useEffect(() => scene.observeKit(onFrame), [scene]);
  useEffect(() => {
    if (!container) return;
    scene.setStorage(container, true);
    return () => scene.setStorage(container, false);
  }, [scene, container]);

  const dismiss = useEffectEvent(close);
  useEffect(() => {
    panel.current?.scrollTo(0, 0);
    if (!selection || container) return;
    const timer = window.setInterval(() => {
      if (!panel.current?.matches(":hover, :focus-within")) dismiss();
    }, 12000);
    return () => window.clearInterval(timer);
  }, [selection, container, message]);

  function choose(next: Selection) {
    setFeedback(undefined);
    select(next);
  }
  function act(action: Action) {
    if (!prop) return;
    const result = scene.act(prop.id, action);
    const next = scene.kit();
    changed(next.carried.length);
    if (!result) return close();
    const target = [...next.carried, ...next.nearby].find(o => o.id === prop.id) ?? null;
    setFeedback({ target, text: result });
    select(target);
  }

  function transfer(o: ObjectInfo, storing: boolean) {
    if (!container || !scene.transfer(o.id, container)) return;
    changed(scene.kit().carried.length);
    setFeedback({ target: selection, text: storing ? o.name + " stored." : o.name + " returned to your inventory." });
  }
  const row = (o: ObjectInfo) => <button key={o.id} className="item-row" onClick={() => choose(o)}>
    <Icon name={o.item ? "bag" : o.seat !== undefined ? "seat" : "inspect"} />
    {o.name}<Icon name="arrow" />
  </button>;
  const storageList = (items: ObjectInfo[], storing: boolean) => <div className="item-list">
    {items.map(o => <button key={o.id} className="item-row" onClick={() => transfer(o, storing)}>
      <Icon name="bag" />{o.name}<strong>{storing ? "Store" : "Take"}</strong>
    </button>)}
    {!items.length && <p>{storing ? "You’re carrying nothing." : "Empty"}</p>}
  </div>;

  return <aside className={"inventory" + (obj && !container ? " item-popup" : "")}
    ref={panel} aria-label={obj?.name ?? "Inventory"}>
    <div className="eyebrow">
      {obj ? <button className="back" aria-label="Back to inventory" onClick={() => choose(null)}><Icon name="bag" /> Inventory</button> : "Personal effects"}
      <button aria-label={container ? "Close storage" : "Close inventory"} onClick={close}><Icon name="close" /></button>
    </div>
    <h2 aria-live="polite">{obj?.name ?? "Inventory"}</h2>
    {message && <p className="item-note" role="status">{message}</p>}
    {container ? <>
      <div className="eyebrow">Stored here</div>
      {storageList(kit.stored, false)}
      <div className="eyebrow">Carrying</div>
      {storageList(kit.carried, true)}
    </> : obj ? <>
      <p>{obj.description}</p>
      {reachable ? <div className="item-actions">
        {station && <button className="primary" onClick={() => activate(station)}>Use</button>}
        {prop?.action && <button className="primary" onClick={() => {
          if (scene.kit().nearby.some(p => p.id === prop.id)) travel.interact(prop.action!);
        }}>Use</button>}
        {prop?.item && <>
          <button className="primary" onClick={() => act(carried ? "drop" : "take")}>
            <Icon name="bag" />{carried ? "Drop" : "Pick up"}
          </button>
          <button onClick={() => act("use")}>Use · {useLabels[prop.item]}</button>
        </>}
      </div> : <small>Out of reach</small>}
    </> : <>
      <div className="item-list">{kit.carried.map(row)}</div>
      {!kit.carried.length && <p>You’re carrying nothing. Walk up to an object and click it to examine or pick it up.</p>}
      <div className="eyebrow">Within reach</div>
      <div className="item-list">
        {kit.stations.map(id => <button className="item-row" key={id} onClick={() => choose(id)}>
          <Icon name="inspect" />{stationInfo(id, assignments).name}<Icon name="arrow" />
        </button>)}
        {kit.nearby.map(row)}
      </div>
      {!kit.nearby.length && !kit.stations.length && <p>Move closer to a seat, console or other object.</p>}
    </>}
  </aside>;
}
