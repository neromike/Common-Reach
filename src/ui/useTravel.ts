import { loadFlight } from "../flight/storage";
import { useState } from "react";
import { roomList, type Activity, type Meal, type Preferences, type Room } from "../bridge/room";
import { carry, loadInventory, outputDish, replicate, saveInventory } from "../bridge/inventory";
import type { Landmark } from "../bridge";
import type { Page } from "./navigation";

const storageKey = "meridian.ship";
type Panel = "directory" | "lift" | "fabricator" | "observation";
interface Home extends Preferences { room: Room }

function loadHome(): Home {
  const defaults: Home = { room: "bridge", evening: false };
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    if (roomList.includes(saved?.room)) defaults.room = saved.room;
    defaults.evening = saved?.evening === true;
  } catch { /* Device preferences never block a watch. */ }
  return defaults;
}

// Room and domestic preferences are local to the device. Only the ordinary
// station screens issue campaign commands, including breakfast with Imani.
export function useTravel(go: (page: Page) => void, graphics: boolean) {
  const [flight] = useState(loadFlight);
  const [items] = useState(loadInventory);
  const [revision, refresh] = useState(0);
  const [home, setHome] = useState(loadHome);
  const [panel, show] = useState<Panel | null>(null);
  const [browse, setBrowse] = useState<Room>("bridge");
  const [bearing, setBearing] = useState<{ target: Landmark } | null>(null);

  function save(changes: Partial<Home>) {
    const next = { ...home, ...changes };
    setHome(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); }
    catch { /* Session only. */ }
  }

  // Browsing facilities in the text interface never changes the 3D deck.
  function selectDeck(room: Room) {
    if (!graphics) {
      setBrowse(room);
      return;
    }
    if (panel === "lift") ride(room);
  }

  // Only the occupied car can request a ride from the 3D view.
  function ride(room: Room) {
    if (room === home.room) return;
    save({ room });
    show(null);
  }

  function face(target: Landmark) {
    setBearing({ target });
    show(null);
    go("bridge");
  }

  function interact(id: Activity) {
    if (id === "lights") {
      save({ evening: !home.evening });
      if (graphics) {
        show(null);
        go("bridge");
      }
    } else if (id === "fabricator") show("fabricator");
    else if (id === "observe") show("observation");
    else {
      const pages = {
        plot: "tactical", systems: "operations", brief: "command", archive: "library",
        records: "library", messages: "briefing", meal: "lounge",
        manual: "guide", receiver: "receiver", scout: "operations" } as const;
      show(null);
      go(pages[id]);
    }
  }

  function finishOrder() {
    saveInventory(items);
    refresh(n => n + 1);
    show(graphics ? null : "directory");
  }

  function serve(meal: Meal) {
    if (replicate(items, meal)) finishOrder();
  }

  function collect() {
    const dish = outputDish(items);
    if (!dish || !carry(items, dish)) return false;
    finishOrder();
    return true;
  }

  return { flight, items, revision, collect, ride, home, panel, browse, graphics, selectDeck, show, interact, serve, face, bearing };
}

export type Travel = ReturnType<typeof useTravel>;
