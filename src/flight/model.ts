import { Quaternion, Vector3 } from "three";

export interface Body {
  id: string;
  name: string;
  system: string;
  kind: "star" | "planet" | "moon" | "station" | "waypoint";
  position: Vector3;
  radius: number;
  surface: "gas" | "ice" | "rock" | "sun" | "station" | "pin";
  color: string;
  rings?: boolean;
}

export interface System {
  id: string;
  name: string;
  location: Vector3;
  bodies: Body[];
}

// Local coordinates are in megametres (1,000 km), sector positions in
// light years. Compressed separations keep manual trips playable.
function system(name: string, location: number[], define: (add: (
  name: string, surface: Exclude<Body["surface"], "pin">, color: string, radius: number,
  x: number, y: number, z: number, rings?: boolean, moon?: boolean
) => void) => void): System {
  const id = name.toLowerCase();
  const bodies: Body[] = [];
  define((title, surface, color, radius, x, y, z, rings, moon) => {
    const kind = surface === "sun" ? "star" : surface === "station" ? "station" : moon ? "moon" : "planet";
    bodies.push({ id: title.toLowerCase().replaceAll(" ", "-"), name: title, position: new Vector3(x, y, z),
      system: id, surface, color, radius, kind, rings });
  });
  return { id, name, location: new Vector3(...location), bodies };
}

export const systems = [
  system("Helion", [0, 0, 0], add => {
    add("Helion", "sun", "#ffce87", 90, -1650, 220, 800);
    add("Vesper", "rock", "#df7349", 4.187, -2170, 71, 248);
    add("Caelus", "gas", "#49bbcf", 58.23, 89, 35, -460, true);
    add("Iona", "rock", "#b5c3d7", 8, 424, 33, -45, false, true);
    add("Kepler Station", "station", "#80ffdf", 5, -24, 9, -106);
    add("Nivalis", "ice", "#968eef", 24.62, -2930, -80, 3340);
  }),
  system("Aster", [-5.2, 0.8, -3.9], add => {
    add("Aster", "sun", "#aadaff", 134, 0, 0, 0);
    add("Ferrum", "rock", "#cf9c65", 16, 687, 26, 432);
    add("Haven", "gas", "#65c5a4", 45, 899, 190, -1470);
    add("Lark Relay", "station", "#80ffdf", 6, 433, 94, -1670);
    add("Orison", "ice", "#8eacff", 39, -2470, -209, 1140, true);
  }),
  system("Ember", [6.8, -1.3, -2.6], add => {
    add("Ember", "sun", "#ff8655", 71, 0, 0, 0);
    add("Caldera", "rock", "#f48455", 14, -140, 32, -531);
    add("Saffron", "gas", "#fdbe66", 52, -1070, 132, 761, true);
    add("Kite", "ice", "#80d9f8", 25, 2300, -226, 630);
    add("Spindle Port", "station", "#80ffdf", 5, 2030, -169, 940);
  }),
  system("Lyra", [2.6, 1.1, 5.7], add => {
    add("Lyra", "sun", "#fff3d8", 109, 0, 0, 0);
    add("Pelagos", "ice", "#4e92e3", 18, -790, -85, 620);
    add("Verge", "rock", "#c48b9b", 12, 830, 50, 1390);
    add("Eyrie Station", "station", "#80ffdf", 6, 430, 76, 1540);
    add("Thale", "gas", "#c49aec", 60, 740, 145, -2060, true);
  }),
];

export const bodies = systems.flatMap(s => s.bodies);
export const systemOf = (body: Body) => systems.find(s => s.id === body.system)!;

export interface Course {
  from: System;
  origin: Vector3;
  departure: string;
  target: Body;
  path: Vector3[];
  length: number;
  elapsed: number;
  duration: number;
  jump: number;
}

export interface Flight {
  system: System;
  position: Vector3;
  attitude: Quaternion;
  velocity: Vector3;
  target: Body;
  mode: "hold" | "manual" | "plotted" | "jump" | "approach" | "orbit" | "docked";
  course?: Course;
  anchor?: Body;
}

export function newFlight(): Flight {
  return { system: systems[0], position: new Vector3(), attitude: new Quaternion(), velocity: new Vector3(),
    target: systems[0].bodies[2], mode: "hold" };
}
