import { useState } from "react";
import { roomList, type Activity, type Meal, type Preferences, type Room } from "../bridge/room";
import type { Page } from "./navigation";

const storageKey = "meridian.ship";
type Panel = "directory" | "lift" | "fabricator" | "observation";
interface Home extends Preferences { room: Room }

function loadHome(): Home {
  const defaults: Home = { room: "bridge", evening: false, meal: "toast" };
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    if (roomList.includes(saved?.room)) defaults.room = saved.room;
    if (saved?.meal === "fruit" || saved?.meal === "tea") defaults.meal = saved.meal;
    defaults.evening = saved?.evening === true;
  } catch { /* Device preferences never block a watch. */ }
  return defaults;
}

// Room and domestic preferences are local to the device. Only the ordinary
// station screens issue campaign commands, including breakfast with Imani.
export function useTravel(go: (page: Page) => void, graphics: boolean) {
  const [home, setHome] = useState(loadHome);
  const [panel, show] = useState<Panel | null>(null);
  const [viaLift, setViaLift] = useState(false);

  function save(changes: Partial<Home>) {
    const next = { ...home, ...changes };
    setHome(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); }
    catch { /* Session only. */ }
  }

  function visit(room: Room) {
    setViaLift(panel === "lift");
    if (room !== home.room) save({ room });
    show(graphics ? null : "directory");
    if (graphics) go("bridge");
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

  function serve(meal: Meal) {
    save({ meal });
    show(graphics ? null : "directory");
    if (graphics) go("bridge");
  }

  return { home, panel, viaLift, graphics, visit, show, interact, serve };
}

export type Travel = ReturnType<typeof useTravel>;
