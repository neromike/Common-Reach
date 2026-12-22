import { useEffect, useRef, useState } from "react";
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
    fabricator: "The galley fabricator uses its own supply of ingredients. Choose a setting for the crew table.",
    computer: "Meridian’s voice is focused in this suspended core. The light pulses as the ship answers.",
    lift: "The turbolift turns inside its shaft to line up with the selected deck.",
    directory: "A directory of the four decks served by this turbolift.",
    exit: "The doors are open.", select: "Choose a deck from inside the turbolift.",
  };
  const key = id as keyof typeof descriptions;
  const names = { ...activities, lift: "Turbolift", directory: "Directory", computer: "Meridian", exit: "Step out", select: "Choose deck" };
  return { name: names[key], description: descriptions[key] };
}

export function Inventory({ scene, initial, close, activate, assignments, changed }: {
  scene: Scene; initial: Selection; close(): void; activate(id: Station): void;
  assignments: Assignments; changed(count: number): void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selection, select] = useState<Selection>(initial);
  const [message, setMessage] = useState("");
  const { travel } = useGame();
  const kit = scene.kit();
  const station = typeof selection === "string" ? selection : null;
  const prop = typeof selection === "object" ? selection : null;
  const obj = prop ?? (station && stationInfo(station, assignments));
  const carried = kit.carried.some(o => o.id === prop?.id);
  function choose(next: Selection) {
    setMessage("");
    select(next);
    dialog.current?.scrollTo(0, 0);
  }
  function act(action: Action) {
    if (!prop) return;
    const result = scene.act(prop.id, action);
    const next = scene.kit();
    changed(next.carried.length);
    if (!result) return close();
    setMessage(result);
    select([...next.carried, ...next.nearby].find(o => o.id === prop.id) ?? null);
  }

  useEffect(() => { dialog.current?.showModal(); }, []);
  const row = (o: ObjectInfo) => <button key={o.id} title={"Examine " + o.name} className="item-row" onClick={() => choose(o)}>
    <Icon name={o.item ? "bag" : o.seat !== undefined ? "seat" : "inspect"} />
    {o.name}<Icon name="arrow" />
  </button>;
  return <dialog className="inventory" ref={dialog} aria-label={obj?.name ?? "Inventory"} onCancel={close}>
    <div className="eyebrow">
      {obj ? <button className="back" onClick={() => choose(null)}>‹ Inventory</button> : "Personal effects"}
      <button aria-label="Close inventory" onClick={close}><Icon name="close" /></button>
    </div>
    <h2>{obj?.name ?? "Inventory"}</h2>
    {message && <p className="item-note" role="status">{message}</p>}
    {obj ? <>
      <p>{obj.description}</p>
      <div className="item-actions">
        {station && <button className="primary" onClick={() => { close(); activate(station); }}>Use</button>}
        {prop?.action && <button className="primary" onClick={() => { close(); travel.interact(prop.action!); }}>Use</button>}
        {prop?.seat !== undefined && <button className="primary" onClick={() => act("sit")}><Icon name="seat" />Sit down</button>}
        {prop?.item && <>
          <button className="primary" onClick={() => act(carried ? "drop" : "take")}>
            <Icon name="bag" />{carried ? "Drop" : "Pick up"}
          </button>
          <button onClick={() => act("use")}>Use · {useLabels[prop.item]}</button>
        </>}
      </div>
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
  </dialog>;
}
