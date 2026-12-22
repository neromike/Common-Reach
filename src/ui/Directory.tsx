import { useEffect, useRef } from "react";
import { activities, rooms, roomList, type Activity, type Meal, type Room } from "../bridge/room";
import { places, positions } from "../bridge/consoles";
import { Icon, type IconName } from "./Icon";
import { useGame } from "./navigation";
import "./directory.css";

const decks: Record<Room, { icon: IconName; description: string; actions: Activity[] }> = {
  bridge: { icon: "bridge", description: "Forward · Watch stations · Captain’s room", actions: ["plot", "systems", "brief", "archive"] },
  workroom: { icon: "engineering", description: "Aft port · Receiver · Scout · Manual", actions: ["receiver", "scout", "manual"] },
  quarters: { icon: "quarters", description: "Cabins · Your room is at the far end", actions: ["messages", "records", "lights"] },
  lounge: { icon: "tea", description: "Port bow · Replicator · Telescope", actions: ["meal", "fabricator", "observe"] },
};

export const activityIcons: Record<Activity, IconName> = {
  plot: "tactical", systems: "operations", brief: "command", archive: "notebook",
  messages: "mail", records: "notebook", lights: "lights",
  receiver: "engineering", manual: "notebook", scout: "operations",
  meal: "chat", observe: "survey", fabricator: "meal",
};

const meals = {
  toast: ["Citrus toast", "Sourdough, orange marmalade and a little sea salt."],
  fruit: ["Orchard bowl", "Sliced pears, green grapes and strawberries."],
  tea: ["Tea for two", "A pot of black tea steeped with orange peel."],
} as const;

export function activityName(id: Activity, evening: boolean, complete: boolean) {
  if (id === "lights") return evening ? "Day lighting" : "Evening lighting";
  if (id === "meal") return complete ? "Talk with Tomas" : "Crew table";
  return activities[id];
}

function DeckList() {
  const { travel, view } = useGame();
  const { home, graphics, panel, selectDeck, interact, face } = travel;
  const location = graphics ? home.room : travel.browse;
  const here = rooms[location];
  const lift = panel === "lift";
  const guide = graphics && !lift;
  return <>
    <h2>{lift ? "Select a deck" : "Deck directory"}</h2>
    <div className="deck-list">
      {roomList.map(id => {
        const current = id === location;
        const { deck, name } = rooms[id];
        return <button key={id} aria-current={current ? "location" : undefined} disabled={guide || (current && lift)}
          aria-label={name} onClick={() => selectDeck(id)}>
          <span className="deck-index">{deck}</span>
          <Icon name={decks[id].icon} />
          <span className="deck-description"><strong>{name}</strong><small>{decks[id].description}</small></span>
          {current ? <span className="here">{graphics ? "Here" : "Open"}</span> : !guide && <Icon name="arrow" />}
        </button>;
      })}
    </div>
    {guide && <p>Press L to face the turbolift. Walk inside to change decks. Choose a landmark below to turn toward it, then walk closer to use it.</p>}
    {lift ? <p>Choose a destination or press 1–4. When the doors open, walk out or choose Step out.</p> :
      <div className="deck-actions">
        <div className="eyebrow">{guide ? "Face a landmark" : here.name}</div>
        {guide && <>
          <button onClick={() => face("lift")}><Icon name="lift" />Turbolift</button>
          {location === "bridge" && <>
            {positions.map(id => <button key={id} onClick={() => face(id)}>{places[id]}</button>)}
            <button onClick={() => face("computer")}><Icon name="computer" />Meridian</button>
          </>}
        </>}
        {guide && location === "quarters" && <>
          <button onClick={() => face("cabin")}><Icon name="quarters" />Your cabin</button>
          <button onClick={() => face("wardrobe")}><Icon name="bag" />Wardrobes</button>
          <button onClick={() => face("dresser")}><Icon name="bag" />Dresser</button>
        </>}
        {decks[location].actions.map(id => <button key={id} onClick={() => guide ? face(id) : interact(id)}>
          <Icon name={activityIcons[id]} />{activityName(id, home.evening, !!view.outcome)}
        </button>)}
      </div>}
  </>;
}

function Replicator() {
  const { travel, view } = useGame();
  return <>
    <h2>Table for two</h2>
    <p>Choose a serving for the window table. The galley runs on its own supply of ingredients.</p>
    <div className="deck-list">
      {(Object.keys(meals) as Meal[]).map(meal =>
        <button key={meal} aria-pressed={travel.home.meal === meal} onClick={() => travel.serve(meal)}>
          <Icon name={meal === "tea" ? "tea" : "meal"} />
          <span className="deck-description"><strong>{meals[meal][0]}</strong><small>{meals[meal][1]}</small></span>
          {travel.home.meal === meal && <Icon name="check" />}
        </button>)}
    </div>
    <p>Changing the table setting takes no watch time.{!view.outcome && !view.lounge && " Join Imani at the crew table for breakfast."}</p>
  </>;
}

function Observation() {
  const { openSurvey, travel } = useGame();
  return <>
    <h2>Rings of Caelus</h2>
    <img className="observatory" src="./lounge.svg" alt="Caelus and its rings beyond the observation window" />
    <p>At the inner edge, the rings appear almost solid. A little farther out, a moon casts a narrow shadow across the ice.</p>
    {travel.graphics && <button className="primary" onClick={openSurvey}><Icon name="survey" />Open orbital survey</button>}
  </>;
}

export function Directory() {
  const { travel } = useGame();
  const ref = useRef<HTMLDialogElement>(null);
  const { panel, show } = travel;
  const deckList = panel === "lift" || panel === "directory";
  const label = panel === "lift" ? "Lift" : panel === "fabricator" ? "Replicator" :
    panel === "observation" ? "Telescope" : "Deck directory";
  useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog className="directory" aria-label={label} ref={ref} onCancel={() => show(null)}
    onKeyDown={e => {
      if (!deckList || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
      const id = travel.graphics && panel !== "lift" ? undefined : roomList[Number(e.key) - 1];
      if (e.code === "KeyM" || id) {
        e.stopPropagation();
        e.preventDefault();
        if (id && !(panel === "lift" && id === travel.home.room)) travel.selectDeck(id);
        else if (!id) show(null);
      }
    }}>
    <div className="eyebrow">
      <Icon name={panel === "lift" ? "lift" : "directory"} />
      Meridian · {panel === "directory" ? "Deck " + rooms[travel.graphics ? travel.home.room : travel.browse].deck : label}
      <button aria-label="Close" onClick={() => show(null)}><Icon name="close" /></button>
    </div>
    {deckList ? <DeckList /> : panel === "fabricator" ? <Replicator /> : <Observation />}
  </dialog>;
}
