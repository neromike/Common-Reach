// Physical workstations and the applications assigned to them are independent.
export const places = {
  port: "Forward left", starboard: "Forward right", aftLeft: "Aft left", aftRight: "Aft right",
} as const;
export type Place = keyof typeof places;
export const positions = Object.keys(places) as Place[];

export const applications = {
  navigation: "Navigation", science: "Science", engineering: "Engineering", command: "Command", tactical: "Tactical",
  operations: "Operations", terminal: "Terminal", survey: "Orbital survey", computer: "Ship computer",
} as const;
export type Application = keyof typeof applications;
export const appList = Object.keys(applications) as Application[];
export type Assignments = Record<Place, Application>;
export const defaults: Assignments = {
  port: "science", starboard: "engineering", aftLeft: "terminal", aftRight: "survey",
};
