import * as T from "three";
import { cream, graphite, ivory, teal } from "./finishes";
import { group, type Model } from "./model";
import type { Meal } from "./room";

const honey = 0xf3af55;

// Origin at the base of the plate, shared by the chamber, shelves and deck.
export function serving(m: Model, meal: Meal) {
  const dish = group(m.root, 0, 0.028, 0);
  const round = (color: number, y: number, top: number, base: number, h: number) =>
    m.part(dish, color, 0, y, 0, new T.CylinderGeometry(top, base, h, 40));
  round(cream, -0.014, 0.217, 0.171, 0.028);
  round(honey, -0.005, 0.218, 0.216, 0.004);
  if (meal === "toast") {
    for (let i = 0; i < 2; i++) {
      const slice = group(dish, i * 0.081 - 0.04, i * 0.038, 0);
      slice.rotation.y = i ? -0.22 : 0.31;
      m.box(slice, 0xb55c29, 0, 0.018, 0, 0.165, 0.036, 0.2, 0.017);
      m.box(slice, 0xffbc5c, 0, 0.036, 0, 0.142, 0.006, 0.173);
      for (let j = 0; j < 10; j++) {
        m.box(slice, 0xe5721d, Math.sin(j * 4) * 0.05, 0.04, 0.014 * (j - 4), 0.034, 0.004, 0.008).rotation.y = j;
      }
    }
    m.box(dish, 0xffeb93, 0.043, 0.088, 0, 0.063, 0.02, 0.054, 0.009);
  } else if (meal === "fruit") {
    round(teal, 0.039, 0.155, 0.091, 0.078);
    round(honey, 0.078, 0.157, 0.155, 0.007);
    for (let i = 0; i < 7; i++) {
      const a = i * Math.PI / 3, r = i ? 0.092 : 0;
      const fruit = m.part(dish, [0xdc4038, 0xffed98, 0x96bf48][i % 3], r * Math.cos(a), i ? 0.09 : 0.131,
        r * Math.sin(a), new T.SphereGeometry(0.049, 14, 9));
      if (i % 3 === 1) fruit.scale.set(0.72, 1, 1.24);
    }
  } else {
    dish.rotation.y = -0.18;
    m.part(dish, teal, 0, 0.101, 0, new T.SphereGeometry(0.119, 24, 16)).scale.y = 0.88;
    round(ivory, 0.202, 0.04, 0.084, 0.039);
    round(honey, 0.182, 0.087, 0.087, 0.007);
    m.part(dish, graphite, 0, 0.222, 0, new T.SphereGeometry(0.021, 12, 7));
    m.part(dish, teal, 0.131, 0.122, 0, new T.TorusGeometry(0.062, 0.014, 8, 24));
    m.part(dish, teal, -0.122, 0.136, 0, new T.CylinderGeometry(0.023, 0.047, 0.171, 16)).rotation.z = 0.84;
  }
}
