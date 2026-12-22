import type { Report } from "../game";
import { Icon } from "./Icon";
import { useGame, number } from "./navigation";
import { Advice, Go, Operation } from "./Shared";

function Briefing() {
  const { view, openSurvey, travel } = useGame();
  return <div className="columns">
    <div className="stack">
      <section>
        <div className="eyebrow">Watch {number(view.watch)} · Survey systems</div>
        <h2>{view.title}</h2>
        <p className="lead">{view.briefing}</p>
        <hr />
        <h3>{view.outcome ? "Decision sent" : "Suggested next step"}</h3>
        <p>{view.objective}</p>
        <div className="button-row">
          <Go primary page={view.outcome ? "command" : "scan"}>{view.outcome ? "View debrief" : "Open Science"}</Go>
          {!view.outcome && <Go page="command">Advise Kepler</Go>}
        </div>
      </section>
      <section>
        <div className="eyebrow">Ship directory</div>
        <div className="button-row">
          <Go page="operations" icon="engineering">Operations</Go>
          <button className="link" onClick={() => travel.show("directory")}><Icon name="directory" />Explore decks</button>
          <Go page="lounge" icon="tea">Crew table</Go>
          <button className="link" onClick={openSurvey}><Icon name="survey" />Orbital survey</button>
        </div>
      </section>
    </div>
    <div className="stack">
      <Advice officer={0} /><Advice officer={1} />
      <Go page="guide" icon="notebook">Instrument manual</Go>
    </div>
  </div>;
}

function LibraryEntry({ report }: { report: Report }) {
  return <section>
    <div className="eyebrow">Watch {number(report.watch)} · {report.title}</div>
    <h3>{report.finding}</h3>
    <p>{report.summary}</p>
    {report.note && <p className="note">{report.note}</p>}
    <details><summary>Saved traces ({report.evidence.length})</summary>
      {report.evidence.map(e => <div key={e.id} className="record">
        <h3>#{number(e.id)} · {e.time} · {e.title}</h3>
        <small>{e.source} · {e.duration} min · ±{e.uncertainty} m</small>
        <p>{e.trace.join(" / ")} m</p>
      </div>)}
    </details>
  </section>;
}

function Manual() {
  return <div className="columns">
    <section>
      <div className="eyebrow">01 · Science</div>
      <h2>Reading a trace</h2>
      <p>A trace measures the difference between a target’s observed and charted positions in metres. The eight points cover one pulse cycle. The shaded band shows measurement uncertainty.</p>
      <h3>Passive optical</h3>
      <p>Uses light and its own clock. A flat trace means no motion was detected within the instrument’s limits. An unobserved target has no trace.</p>
      <h3>Active ranging</h3>
      <p>Emits a pulse. A delay can imitate movement. Compare one target with optics, then vary the reference or bearing. A six-minute integration gives four times finer precision.</p>
      <Go page="scan">Open sensors</Go>
    </section>
    <section>
      <div className="eyebrow">02 · Engineering</div>
      <h2>Testing the reference</h2>
      <p>Isolate active ranging to use an independent clock. It takes 12 kW more. Use Operations to change bearing, request station logs, send the scout or negotiate more time.</p>
      <h3>Thermal limits</h3>
      <p>Above 60% heat a scan has twice the uncertainty. Tests that exceed 100% are blocked. Flush coolant to shed up to 40 points or perform other work to cool by one point a minute.</p>
      <h3>Closing the watch</h3>
      <p>In Command, recommend a route or refer the case. You can always withdraw. Time moves only by the costs shown. Sable waits for clearance even if its slot closes.</p>
      <Go page="receiver">Open Engineering</Go>
    </section>
  </div>;
}

function Lounge() {
  const { view, go, pending, send, travel } = useGame();
  const breakfast = view.actions.find(a => a.id === "breakfast")!;
  return <div className="lounge">
    <img src="./lounge.svg" alt="Two cups by a quiet window overlooking the rings of Caelus" />
    <section>
      <div className="eyebrow">Observation lounge · Deck 04</div>
      {travel.graphics && <button className="link" onClick={() => travel.show("directory")}>
        <Icon name="directory" />Deck directory</button>}
      <h2>{view.outcome ? "A seat by the window" : "Morning over Caelus"}</h2>
      {view.outcome ? <>
        <p className="lead">{view.outcome.conversation}</p>
        <button className="primary" disabled={pending}
          onClick={async () => { if (await send({ type: "next" })) go("briefing"); }}>
          Start next watch <Icon name="arrow" /></button>
        <Go page="library">Review library</Go>
      </> : <>
        <p className="lead">{view.lounge ??
          "The galley smells of orange peel and coffee. Imani waves you over. Behind her, the rings are just beginning to catch the light."}</p>
        {!breakfast.blocked && <Operation action={breakfast} />}
        <Go page="briefing">Return to briefing</Go>
      </>}
    </section>
  </div>;
}

export function Terminal() {
  const { page, view } = useGame();
  switch (page) {
    case "log": return <section>
      <div className="eyebrow">Watch {number(view.watch)} · Newest first</div>
      {[...view.events].reverse().map((event, i) =>
        <div className="event" key={i}><time>{event.time}</time><span>{event.text}</span></div>)}
    </section>;
    case "library": return <div className="stack">
      {!view.outcome && !view.archive.length && <section>
        <h2>Research library</h2>
        <p>When you send your first recommendation, the report, saved notes and instrument traces will appear here.</p>
        <Go page="evidence">View current evidence</Go>
      </section>}
      {view.outcome && <LibraryEntry report={view.outcome} />}
      {[...view.archive].reverse().map(report => <LibraryEntry key={report.watch} report={report} />)}
    </div>;
    case "guide": return <Manual />;
    case "lounge": return <Lounge />;
    default: return <Briefing />;
  }
}
