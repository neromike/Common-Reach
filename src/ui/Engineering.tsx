import { useGame } from "./navigation";
import { Advice, Completed, Go, Heat, Operation } from "./Shared";
import { Icon } from "./Icon";

function Receiver() {
  const { view } = useGame();
  const { isolated } = view;
  return <section>
    <div className="eyebrow">Active ranging circuit</div>
    <div className="circuit">
      <div className={!isolated ? "live" : ""}>Shared bus</div>
      <div className={isolated ? "live" : ""}>Independent</div>
      <svg viewBox="0 0 200 30" preserveAspectRatio="none" aria-hidden="true">
        <path d="M50 0v15h50v15" className={isolated ? "" : "live"} />
        <path d="M150 0v15h-50v15" className={isolated ? "live" : ""} />
      </svg>
      <div className="live load"><Icon name="signal" /> Receiver · {view.scans.find(s => s.mode === "active")?.power} kW</div>
    </div>
    <p>{isolated ? "Isolated supply and clock" : "Shared supply and clock"} · {view.offset ? "30° off axis" : "On approach axis"}</p>
    <Heat />
    <Go page="scan">Return to sensors</Go>
  </section>;
}

export function Engineering() {
  const { page, view, travel } = useGame();
  const operations = page === "operations";
  const actions = view.actions.filter(a => a.category === (operations ? "operations" : "engineering") && a.id !== "breakfast");
  const last = view.events.at(-1)!;
  return <div className="columns">
    <div className="stack">
      {view.outcome ? <Completed /> : <section>
        <h2>{operations ? "Helm & coordination" : "Power & cooling"}</h2>
        {actions.map(action => <Operation action={action} key={action.id} />)}
        <Go page={operations ? "receiver" : "operations"}>{operations ? "Power & cooling" : "Helm & operations"}</Go>
      </section>}
      <div className="event" role="status"><time>{last.time}</time><span>{last.text}</span></div>
    </div>
    <div className="stack">
      {!operations ? <Receiver /> : <section>
        <div className="eyebrow">Traffic control</div>
        <h2>{view.offset ? "30° off axis" : "On approach axis"}</h2>
        <p>{view.briefing}</p>
        <Go page="evidence">Review traces</Go>
      </section>}
      <Advice officer={1} />
      {travel.graphics && <button className="link" onClick={() => travel.show("directory")}>
        <Icon name="directory" />Find Engineering on Deck 02</button>}
    </div>
  </div>;
}
