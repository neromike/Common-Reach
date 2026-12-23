import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { createBridge, Station } from "../bridge";
import { useLabels, hotbar, fullMessage, type Action, type ObjectInfo } from "../bridge/inventory";
import { activities, mealNames } from "../bridge/room";
import { applications, places, type Assignments, type Place } from "../bridge/consoles";
import { useGame } from "./navigation";
import { Icon } from "./Icon";
import "./inventory.css";

type Scene = NonNullable<ReturnType<typeof createBridge>>;
export type Selection = Station | (ObjectInfo & { inspectOnly?: boolean }) | null;

function stationInfo(id: Station, assignments: Assignments) {
  if (id in places) {
    const desk = id as Place;
    const station = applications[assignments[desk]];
    return { name: station, description: places[desk] + " workstation. Its touch panel is linked to " + station + ". Use the sliders beside its label to change the assignment." };
  }
  const descriptions = {
    navigation: "The helm plots local or interstellar courses and gives you direct control of the thrusters.",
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
    meal: "The window table seats two. There’s an open seat for the officer on watch.",
    observe: "The telescope stores survey images of the ring plane of Caelus.",
    fabricator: "A recessed replicator draws from the ship’s supply of ingredients. Choose a serving to make in the chamber.",
    computer: "Meridian’s voice is focused in this suspended core. The light pulses as the ship answers.",
    lift: "The turbolift turns inside its shaft to line up with the selected deck.",
    exit: "The doors are open.", select: "Choose a deck from inside the turbolift.",
  };
  const key = id as keyof typeof descriptions;
  const names = { ...activities, navigation: "Navigation", lift: "Turbolift", computer: "Meridian", exit: "Step out", select: "Choose deck" };
  return { name: names[key], description: descriptions[key] };
}

type Kit = ReturnType<Scene["kit"]>;
function contents(kit: Kit) {
  return [kit.canPlace, ...kit.stations, ...kit.nearby.map(o => o.id)].join("/");
}

export function Inventory({ scene, selection, select, close, activate, assignments, changed }: {
  scene: Scene; selection: Selection; select(next: Selection): void; close(): void; activate(id: Station): void;
  assignments: Assignments; changed(): void;
}) {
  const panel = useRef<HTMLElement>(null);
  const [feedback, setFeedback] = useState<{ target: Selection; text: string }>();
  const message = feedback?.target === selection && feedback.text;
  const [, refresh] = useState(0);
  const { travel } = useGame();
  const station = typeof selection === "string" ? selection : null;
  const prop = typeof selection === "object" ? selection : null;
  const container = prop?.storage && !prop.inspectOnly ? prop.id : undefined;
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
    changed();
    if (!result) return close();
    const target = [...next.carried, ...next.nearby].find(o => o.id === prop.id) ?? prop;
    setFeedback({ target, text: result });
    select(target);
  }

  function transfer(o: ObjectInfo, storing: boolean) {
    if (!container) return;
    if (!storing && slots.every(Boolean)) {
      setFeedback({ target: selection, text: fullMessage });
      return;
    }
    if (!scene.transfer(o.id, container)) return;
    changed();
    setFeedback({ target: selection, text: storing ? o.name + " stored." : o.name + " returned to your inventory." });
  }
  const slots = hotbar(travel.items);
  const overflow = kit.carried.filter(o => !slots.includes(o));
  const row = (o: ObjectInfo) => <button key={o.id} className="item-row" onClick={() => choose(o)}>
    <Icon name={o.crew ? "chat" : o.item ? "bag" : o.seat !== undefined ? "seat" : "inspect"} />
    {o.name}<Icon name="arrow" />
  </button>;
  const storageList = (items: ObjectInfo[], storing: boolean) => <div className="item-list">
    {items.map(o => <button key={o.id} className="item-row" onClick={() => transfer(o, storing)}>
      <Icon name="bag" />{o.name}<strong>{storing ? "Store" : "Take"}</strong>
    </button>)}
    {!items.length && <p>{storing ? "You’re carrying nothing." : "Empty"}</p>}
  </div>;

  return <aside className={"inventory" + (obj && !container ? " item-popup" : "")}
    ref={panel} aria-label={obj?.name ?? "Nearby objects"}>
    <div className="eyebrow">
      {obj ? <button className="back" aria-label="Back to nearby objects" onClick={() => choose(null)}><Icon name="inspect" /> Nearby</button> : "Within reach"}
      <button aria-label={container ? "Close storage" : "Close details"} onClick={close}><Icon name="close" /></button>
    </div>
    <h2 aria-live="polite">{obj?.name ?? "Nearby objects"}</h2>
    {message && <p className="item-note" role="status">{message}</p>}
    {container ? <>
      <div className="eyebrow">Stored here</div>
      {storageList(kit.stored, false)}
      <div className="eyebrow">Carrying</div>
      {storageList(kit.carried, true)}
    </> : obj ? <>
      {(reachable || !message) && <p>{obj.description}</p>}
      {reachable ? <div className="item-actions">
        {station && <button className="primary" onClick={() => activate(station)}>Use</button>}
        {prop?.action && <button className="primary" onClick={() => activate(prop.action!)}>Use</button>}
        {prop?.seat !== undefined && <button onClick={() => choose(prop)}>Sit</button>}
        {prop?.crew && <button onClick={() => choose(prop)}>Talk</button>}
        {prop?.storage && <button onClick={() => choose({ ...prop, inspectOnly: false })}>Open</button>}
        {prop?.item && <>
          {carried && kit.canPlace && prop.item in mealNames &&
            <button className="primary" onClick={() => act("place")}>Place on table</button>}
          <button className="primary" onClick={() => act(carried ? "drop" : "take")}>
            <Icon name="bag" />{carried ? "Drop" : "Pick up"}
          </button>
          <button onClick={() => act("use")}>Use · {useLabels[prop.item]}</button>
        </>}
      </div> : !message && <small>Out of reach</small>}
    </> : <>
      {!!overflow.length && <>
        <div className="eyebrow">Carried beyond the eight slots</div>
        <div className="item-list">{overflow.map(row)}</div>
        <div className="eyebrow">Within reach</div>
      </>}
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
