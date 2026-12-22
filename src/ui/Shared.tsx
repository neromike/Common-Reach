import type { ReactNode } from "react";
import type { Option } from "../game";
import { Icon, type IconName } from "./Icon";
import { deckOf, useGame, type Page } from "./navigation";

export function Go({ page, icon, children, primary = false }: {
  page: Page; icon?: IconName; children: ReactNode; primary?: boolean;
}) {
  const { go, travel, page: current } = useGame();
  if (travel.graphics && (deckOf(page) !== deckOf(current) || page === "lounge" || current === "lounge")) return null;
  return <button className={primary ? "primary" : "link"} onClick={() => go(page)}>
    {icon && <Icon name={icon} />}{children}{!icon && <Icon name="arrow" />}
  </button>;
}

export function Advice({ officer }: { officer: 0 | 1 }) {
  const { view } = useGame();
  const { name, role, advice } = view.crew[officer];
  return <div className="advice">
    <div className="person"><Icon name="chat" />{name}<small>{role}</small></div>
    <p>{advice}</p>
  </div>;
}

export function Heat({ change = 0 }: { change?: number }) {
  const { view: { heat } } = useGame();
  return <div className="heat">
    <div className="line"><span>Receiver heat</span><strong>{heat}%{change !== 0 && " → " + (heat + change) + "%"}</strong></div>
    <div className="meter" style={{ color: heat > 60 ? "var(--amber)" : "var(--mint)" }} aria-hidden="true">
      <div style={{ width: Math.min(heat + Math.max(0, change), 100) + "%" }} />
      <div style={{ width: Math.min(heat, heat + change) + "%" }} />
    </div>
    {heat > 60 && <div className="warning">Hot receiver · Uncertainty doubled</div>}
  </div>;
}

export function Operation({ action }: { action: Option }) {
  const { pending, send } = useGame();
  return <div className="operation">
    <button disabled={pending || !!action.blocked} aria-label={action.label}
      onClick={() => send({ type: "action", id: action.id })}>
      {action.label} <small>{action.cost}</small><Icon name="arrow" />
    </button>
    <p>{action.detail}</p>
    {action.blocked && <p className="warning">{action.blocked}</p>}
  </div>;
}

export function Completed() {
  const { view } = useGame();
  return <section>
    <h2>Watch complete</h2>
    <p>{view.outcome?.summary}</p>
    <Go page="command" primary>View debrief</Go>
  </section>;
}
