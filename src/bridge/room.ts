import type { Group, Mesh } from "three";
import type { Readouts } from "./instruments";
import type { Solid } from "./locations";

// Shared between the directory, the lift signs, navigation and the room builders.
export const rooms = {
  bridge: { deck: "01", name: "Bridge", sign: "BRIDGE", halfWidth: 8, front: -6.4, start: 0.59 },
  workroom: { deck: "02", name: "Engineering workroom", sign: "ENGINEERING", halfWidth: 6.4, front: -3, start: 6.25 },
  quarters: { deck: "03", name: "Crew quarters", sign: "QUARTERS", halfWidth: 5.4, front: -13.25, start: 7.25 },
  lounge: { deck: "04", name: "Observation lounge", sign: "LOUNGE", halfWidth: 4.8, front: -3.15, start: 4 },
} as const;
export type Room = keyof typeof rooms;
export const roomList = Object.keys(rooms) as Room[];

export const activities = {
  brief: "Captain’s desk", archive: "Library", plot: "Flight plot", systems: "Systems status",
  receiver: "Receiver", scout: "Scout bay", manual: "Field manual",
  lights: "Cabin lights", records: "Personal records", messages: "Messages",
  meal: "Join the crew", observe: "Telescope", fabricator: "Replicator",
} as const;
export type Activity = keyof typeof activities;

export const mealNames = { toast: "Citrus toast", fruit: "Orchard bowl", tea: "Tea for two" };
export type Meal = keyof typeof mealNames;
export type Preferences = { evening: boolean };

export type ItemKind = Meal | "tree" | "mug" | "book" | "orange" | "plant" | "tool";

// Local-space interaction bounds, centered on the visible object. Seats
// specify a camera yaw. Movable items are drawn independently of the deck.
export interface Prop {
  id: string;
  name: string;
  description: string;
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  depth: number;
  angle?: number;
  seat?: number;
  settings?: { x: number; z: number }[]; // Local offsets on a tabletop.
  storage?: boolean;
  crew?: boolean;
  item?: ItemKind;
  action?: Activity;
}

type SolidPosition = Pick<Solid, "x" | "z">;

export interface Shelf {
  contents: Group;
  width: number;
  height: number;
  depth: number;
}

export interface RoomPlan {
  objects?: Prop[];
  residence?: {
    readonly open: number;
    shelves: Record<string, Shelf[]>;
    step(p: SolidPosition, dt: number, imani?: SolidPosition): boolean;
    setStorage(id: string, open: boolean): void;
  };
  spots: { id: Activity; x: number; y: number; z: number; surface?: Mesh }[];
  solids: Solid[];
  update?(readouts: Readouts): void;
  animate?(time: number): void;
  setMeal?(choice?: Meal): void;
  setLight?(evening: boolean): void;
}
