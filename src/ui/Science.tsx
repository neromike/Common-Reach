import { useEffect, useRef, useState } from "react";
import type { ScanPlan } from "../game";
import { useGame, number } from "./navigation";
import { Advice, Completed, Go, Heat } from "./Shared";
import { Trace } from "./Trace";
import { Icon } from "./Icon";

function Choice<T extends string | number>({ title, options, selected, choose }: {
  title: string; options: [T, string][]; selected: T; choose(value: T): void;
}) {
  return <fieldset><legend>{title}</legend>
    <div className="choices">{options.map(([key, label]) =>
      <button key={key} aria-pressed={key === selected} onClick={() => choose(key)}>{label}</button>)}</div>
  </fieldset>;
}

function Sensors() {
  const { pending, send, view } = useGame();
  const [mode, setMode] = useState<ScanPlan["mode"]>("passive");
  const [target, setTarget] = useState<ScanPlan["target"]>("probe");
  const [duration, setDuration] = useState<ScanPlan["duration"]>(2);
  const plan = view.scans.find(p => p.mode === mode && p.target === target && p.duration === duration)!;
  if (view.outcome) return <Completed />;
  return <section className="scanner">
    <div className="eyebrow">Instrument settings</div>
    <Choice<ScanPlan["target"]> title="Target" options={[["probe", "Probe"], ["relay", "Relay"]]} selected={target} choose={setTarget} />
    <Choice<ScanPlan["mode"]> title="Sensor" options={[["passive", "Passive optical"], ["active", "Active ranging"]]} selected={mode} choose={setMode} />
    <Choice<ScanPlan["duration"]> title="Integration" options={[[2, "2 min · Quick"], [6, "6 min · Fine"]]} selected={duration} choose={setDuration} />
    <p>{plan.detail}</p>
    <Heat change={plan.heat} />
    <div className="line"><span>{view.offset ? "Off axis · 30°" : "On axis"}</span><strong>{plan.cost}</strong></div>
    {plan.blocked && <p className="warning">{plan.blocked}</p>}
    <button className="primary" disabled={pending || !!plan.blocked}
      onClick={() => send({ type: "scan", id: plan.id })}><Icon name="science" />Run scan</button>
    <Go page="receiver">Configure receiver</Go>
  </section>;
}

function Board() {
  const { view, send, pending } = useGame();
  return <section className="board">
    <div className="eyebrow">Working hypothesis</div>
    <p>Mark a theory to take to Command. New observations test all four predictions.</p>
    {view.hypotheses.map(h => <button key={h.id} disabled={pending || !!view.outcome}
      aria-pressed={view.hypothesis === h.id} onClick={() => send({ type: "hypothesis", id: view.hypothesis === h.id ? null : h.id })}>
      <span className="line"><strong>{h.label}</strong><small className={h.status}>{h.status}</small></span>
      <span>{h.prediction}</span>
      <small>{view.hypothesis === h.id && "✓ Selected · "}Traces {h.evidence.map(n => "#" + number(n)).join(", ")}</small>
    </button>)}
  </section>;
}

function Notes() {
  const { view, pending, send, page } = useGame();
  const [note, setNote] = useState(view.note);
  const editing = useRef(false);
  useEffect(() => {
    // Leaving the notebook should not silently drop the draft at debrief.
    if (editing.current && page !== "evidence" && note !== view.note && !view.outcome) {
      void send({ type: "note", text: note });
    }
    editing.current = page === "evidence";
  }, [page, send, note, view.note, view.outcome]);
  return <section>
    <label className="eyebrow" htmlFor="notes">Officer’s notebook</label>
    <textarea id="notes" placeholder="What changed between traces?" maxLength={1500} rows={5}
      value={note} onChange={e => setNote(e.target.value)} readOnly={!!view.outcome} />
    {!view.outcome && <div className="line">
      <small>{note !== view.note ? "Unsaved · " : ""}{note.length} / 1500</small>
      <button disabled={pending || note === view.note} onClick={() => send({ type: "note", text: note })}>Save note</button>
    </div>}
  </section>;
}

function EvidenceBook() {
  const { view } = useGame();
  const list = [...view.evidence].reverse();
  const [selection, select] = useState(0);
  const [comparison, compare] = useState(list.length > 1 ? list.at(-1)!.id : 0);
  const record = list.find(e => e.id === selection) ?? list[0];
  const other = list.find(e => e.id === comparison && e !== record);
  const options = (exclude?: number) => list.filter(e => e.id !== exclude)
    .map(e => <option key={e.id} value={e.id}>#{number(e.id)} · {e.time} · {e.title}</option>);
  return <section>
    <div className="filters">
      <label>Trace<select value={record.id} onChange={e => select(Number(e.target.value))}>{options()}</select></label>
      <label>Compare with<select value={other?.id || 0} onChange={e => compare(Number(e.target.value))}>
        <option value="0">No comparison</option>{options(record.id)}
      </select></label>
    </div>
    <Trace record={record} compare={other} />
  </section>;
}

export function Science() {
  const { view, page } = useGame();
  const latest = view.evidence.at(-1)!;
  const result = useRef<HTMLElement>(null);
  const layout = useRef<HTMLDivElement>(null);
  const lastId = useRef(latest.id);
  useEffect(() => {
    if (page === "scan" && latest.id !== lastId.current && matchMedia("(max-width: 880px)").matches) {
      result.current?.focus({ preventScroll: true });
      result.current?.scrollIntoView({ block: "start" });
    }
    lastId.current = latest.id;
  }, [latest.id, page]);
  return <>
    <div hidden={page !== "scan"} className="columns scan-layout" ref={layout}>
      <Sensors />
      <div className="stack">
        <section ref={result} tabIndex={-1} className="result">
          <div className="line">
            <h2>Latest trace</h2>
            <Go page="evidence">Compare traces</Go>
          </div>
          <div aria-live="polite"><Trace record={latest} /></div>
        </section>
        <Advice officer={0} />
        <div className="button-row">
          <button className="mobile-return link" onClick={() => layout.current?.scrollIntoView()}>Back to settings</button>
          <Go page="hypotheses">Review hypotheses</Go>
          <Go page="command">Go to Command</Go>
        </div>
      </div>
    </div>
    <div hidden={page !== "evidence"} className="columns">
      <EvidenceBook key={latest.id} />
      <div className="stack"><Notes /><Go page="hypotheses">Review hypotheses</Go></div>
    </div>
    {page === "hypotheses" && <div className="columns">
      <Board />
      <div className="stack">
        <Advice officer={0} />
        <section><div className="eyebrow">Suggested next step</div><h3>{view.objective}</h3>
          <div className="button-row"><Go page="scan">Sensors</Go><Go page="command">Go to Command</Go></div>
        </section>
      </div>
    </div>}
  </>;
}
