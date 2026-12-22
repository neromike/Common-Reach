import type { ItemKind } from "../bridge/room";
import type { ObjectInfo } from "../bridge/inventory";
import { Icon } from "./Icon";
import { itemViews } from "./itemViews";
import strip from "./hotbar.webp";

function Miniature({ item, used = false }: { item: ItemKind; used?: boolean }) {
  const frame = itemViews.findIndex(view =>
    view.item === item && (view.used === undefined || view.used === used));
  return <svg viewBox={`${frame} 0 1 1`} aria-hidden="true">
    <image href={strip} width={itemViews.length} height={1} />
  </svg>;
}

interface Props {
  slots: (ObjectInfo | undefined)[];
  selected?: string;
  choose(index: number): void;
  nearby(): void;
}

export function Hotbar({ slots, selected, choose, nearby }: Props) {
  return <div className="hotbar" role="group" aria-label="Inventory slots">
    {slots.map((o, i) => {
      const label = o?.name ?? "Empty";
      return <button className="slot" key={i} disabled={!o} aria-keyshortcuts={String(i + 1)}
        title={label + " (" + (i + 1) + ")"} aria-label={"Slot " + (i + 1) + " · " + label}
        aria-pressed={!!o && o.id === selected} onClick={() => choose(i)}>
        <small>{i + 1}</small>
        {o?.item && <Miniature item={o.item} used={o.used} />}
      </button>;
    })}
    <button className="nearby" title="Nearby objects" aria-label="Nearby objects" onClick={nearby}>
      <Icon name="inspect" />
    </button>
  </div>;
}
