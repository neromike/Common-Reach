import type { ItemKind } from "../bridge/room";
import type { ObjectInfo } from "../bridge/inventory";
import { Icon } from "./Icon";

// Hand-sized silhouettes stay readable on a touch screen without rendering
// eight more 3D scenes. Colour and trim match the corresponding deck props.
function miniature(item: ItemKind) {
  switch (item) {
    case "tree": return <>
      <path d="M20 33V17L11 10M20 25l9-12" fill="none" stroke="#bd7952" strokeWidth="3" />
      <path fill="#56b779" d="M6 23C1 16 7 10 11 10C11 1 23 1 26 7C37 4 40 17 34 22C28 27 23 22 19 20Q12 28 6 23" />
      <g fill="#ffab43"><circle cx="10" cy="17" r="3.6"/><circle cx="21" cy="10" r="3.5"/><circle cx="30" cy="18" r="3.4"/></g>
      <path fill="#e5edf2" d="M6 28H34L32 37H8Z"/><path stroke="#49d9e2" d="M25 32h5"/>
    </>;
    case "plant": return <>
      <path fill="#87ce70" d="M20 28Q3 26 2 10Q13 12 16 19Q10 12 20 2Q29 14 24 18Q29 10 38 10Q33 26 20 28Z"/>
      <path fill="#469768" d="M20 29Q7 26 8 17L20 24L32 15Q34 27 20 29"/>
      <path fill="#fff0d5" d="M7 25H33L29 37H11Z"/><path stroke="#59999d" strokeWidth="3" d="M7 26H33"/>
    </>;
    case "orange": return <>
      <circle cx="20" cy="23" r="14" fill="#fc8d25"/><path fill="#ffe893" d="M9 23Q9 14 18 13Q13 16 9 23"/>
      <path fill="#8bd46c" d="M20 11Q20 1 34 4Q31 12 20 11"/>
    </>;
    case "book": return <g transform="rotate(-17 20 20)">
      <rect x="8" y="4" width="25" height="32" rx="3" fill="#287c91" stroke="#a5e0dc"/>
      <path stroke="#fff3d2" strokeWidth="3" d="M10 33H32"/>
      <path stroke="#ffc573" d="M12 4V31M16 10H29"/>
      <ellipse cx="22" cy="20" rx="8" ry="3" fill="none" stroke="#ffc573"/>
      <circle cx="22" cy="20" r="4" fill="#ffc573"/>
    </g>;
    case "tool": return <g transform="rotate(16 20 20)">
      <rect x="9" y="3" width="22" height="34" rx="4" fill="#acbccc"/>
      <path fill="#183242" d="M12 7H28V24H12Z"/>
      <path fill="none" stroke="#5af2ef" strokeWidth="2" d="M13 17h3l2-7l4 11l2-5h3"/>
      <circle cx="24" cy="30" r="3" fill="#ffb24c"/>
    </g>;
    case "mug": return <>
      <circle cx="30" cy="19" r="6" fill="none" stroke="#efe9da" strokeWidth="4"/>
      <path fill="#fff5df" d="M5 9H30L27 34H8Z"/><path stroke="#3196a1" strokeWidth="4" d="M6 15H29"/>
      <ellipse cx="17.5" cy="9" rx="12.5" ry="4.5" fill="#794026" stroke="#fff2ca" strokeWidth="2"/>
    </>;
    case "tea": return <>
      <circle cx="31" cy="21" r="6" fill="none" stroke="#64caca" strokeWidth="3"/>
      <path fill="#5bbcc1" d="M11 19L2 12L6 23L11 27C15 38 35 32 31 19C29 10 15 9 11 19"/>
      <path fill="#fff4d9" d="M11 14L16 8H26L31 14Z"/><circle fill="#ffc372" cx="21" cy="7" r="3"/>
      <path stroke="#fff4d9" strokeWidth="2" d="M9 34H33"/>
    </>;
    case "fruit": return <>
      <circle cx="19" cy="13" r="8" fill="#ffde87"/><circle cx="11" cy="18" r="6" fill="#89d266"/>
      <circle cx="28" cy="16" r="7" fill="#8dd765"/><circle cx="20" cy="18" r="7" fill="#ef6550"/>
      <path fill="#4fa9b2" d="M3 21H37L29 34H11Z"/><path stroke="#ffcd81" strokeWidth="3" d="M3 21H37"/>
    </>;
    case "toast": return <>
      <ellipse cx="20" cy="30" rx="18" ry="5" fill="#fff2d5"/>
      <g transform="rotate(13 20 20)"><rect x="7" y="7" rx="6" width="27" height="22" fill="#ffba5f" stroke="#bb652d" strokeWidth="3"/>
        <rect x="11" y="11" rx="4" width="19" height="14" fill="#ed802c"/><path fill="#fff49c" d="M15 14H25V21H15Z"/></g>
    </>;
  }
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
        {o?.item && <svg viewBox="0 0 40 40" aria-hidden="true">{miniature(o.item)}</svg>}
      </button>;
    })}
    <button className="nearby" title="Nearby objects" aria-label="Nearby objects" onClick={nearby}>
      <Icon name="inspect" />
    </button>
  </div>;
}
