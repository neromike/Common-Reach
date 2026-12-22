import { useState } from "react";
import { useGame, number } from "./navigation";
import { Advice, Go } from "./Shared";
import { Icon } from "./Icon";

function Debrief() {
  const { view, send, go, pending } = useGame();
  const report = view.outcome!;
  return <div className="columns">
    <section>
      <div className="eyebrow">Watch {number(report.watch)} · Debrief</div>
      <h2>{report.title}</h2>
      <p className="lead">{report.summary}</p>
      <hr />
      <h3>Library entry</h3>
      <p>{report.finding}</p>
      <Go page="library">Open library</Go>
    </section>
    <section>
      <div className="eyebrow">Off watch</div>
      <h2>The lounge</h2>
      <p>Tomas has saved you a seat by the observation window.</p>
      <Go page="lounge" icon="tea" primary>Join Tomas</Go>
      <button disabled={pending} onClick={async () => { if (await send({ type: "next" })) go("briefing"); }}>
        Start next watch <Icon name="arrow" />
      </button>
    </section>
  </div>;
}

export function Command() {
  const { view, pending, send } = useGame();
  const [id, select] = useState("");
  if (view.outcome) return <Debrief />;
  const choice = view.decisions.find(d => d.id === id);
  const working = view.hypotheses.find(h => h.id === view.hypothesis);
  const supported = view.hypotheses.find(h => h.status === "Supported");
  return <div className="columns">
    <section className="board">
      <div className="eyebrow">Traffic recommendation</div>
      <h2>Advise Kepler Station</h2>
      {view.decisions.map(d => <button key={d.id} aria-pressed={d.id === id}
        disabled={!!d.blocked} onClick={() => select(d.id)}>
        <span className="line"><strong>{d.label}</strong><small>{d.cost}</small></span>
        <span>{d.detail}</span>
        {d.blocked && <span className="warning">{d.blocked}</span>}
      </button>)}
      {choice && <p>“{choice.label}” will end this watch and enter the decision in the ship’s record.</p>}
      <button className="primary" disabled={!choice || pending}
        onClick={() => send({ type: "decide", id })}>Send recommendation <Icon name="command" /></button>
    </section>
    <div className="stack">
      <section>
        <div className="eyebrow">Officer’s brief</div>
        <h2>{view.title}</h2>
        <p>{view.briefing}</p>
        <hr />
        <h3>{view.evidence.length} {view.evidence.length === 1 ? "trace" : "traces"} on file</h3>
        <p>{supported ? "Supported by the record · " + supported.label : "No single explanation established."}</p>
        {working && <p>Working hypothesis · {working.label} ({working.status.toLowerCase()})</p>}
        <Go page="hypotheses">Review predictions</Go>
      </section>
      <Advice officer={0} />
    </div>
  </div>;
}
