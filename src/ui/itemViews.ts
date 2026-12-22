import type { ItemKind } from "../bridge/room";

// The hotbar and scripts/render-hotbar.mjs share the same frames. Angles
// in degrees keep the atlas cover, scanner display and dishes in view.
const poses: Record<ItemKind, [yaw: number, pitch: number, changesWithUse?: boolean]> = {
  tree: [8, 11, true],
  plant: [-33, 28, true],
  orange: [-26, 32],
  book: [24, 52],
  tool: [29, 54, true],
  mug: [15, 30, true],
  tea: [6, 25],
  fruit: [12, 30],
  toast: [-17, 48],
};

export const itemViews = (Object.keys(poses) as ItemKind[]).flatMap(item => {
  const [yaw, pitch, changes] = poses[item];
  return (changes ? [false, true] : [undefined]).map(used => ({ item, yaw, pitch, used }));
});
