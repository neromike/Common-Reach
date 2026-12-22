import type { Mesh } from "three";
import type { Readouts } from "./instruments";
import type { Solid } from "./locations";

// Shared between the directory, the lift signs, navigation and the room builders.
export const rooms = {
  bridge: { deck: "01", name: "Bridge", sign: "BRIDGE", halfWidth: 8, front: -6.4, start: 4.15 },
  workroom: { deck: "02", name: "Engineering workroom", sign: "ENGINEERING", halfWidth: 6.4, front: -3, start: 6.25 },
  quarters: { deck: "03", name: "Your quarters", sign: "QUARTERS", halfWidth: 5.4, front: -1.25, start: 6.3 },
  lounge: { deck: "04", name: "Observation lounge", sign: "LOUNGE", halfWidth: 8, front: -6.4, start: 4 },
} as const;
export type Room = keyof typeof rooms;
export const roomList = Object.keys(rooms) as Room[];

export const activities = {
  brief: "Captain’s desk", archive: "Library", plot: "Flight plot", systems: "Systems status",
  receiver: "Receiver", scout: "Scout bay", manual: "Field manual",
  lights: "Cabin lights", records: "Personal records", messages: "Messages",
  meal: "Join the crew", observe: "Telescope", fabricator: "Fabricator",
} as const;
export type Activity = keyof typeof activities;

export type Meal = "toast" | "fruit" | "tea";
export type Preferences = { evening: boolean; meal: Meal };

export type ItemKind = "tree" | "mug" | "book" | "orange" | "plant" | "tool";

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
  item?: ItemKind;
  action?: Activity;
}

export interface RoomPlan {
  objects?: Prop[];
  spots: { id: Activity; x: number; y: number; z: number; surface?: Mesh }[];
  solids: Solid[];
  update?(readouts: Readouts): void;
  setMeal?(choice: Meal): void;
  setLight?(evening: boolean): void;
}
