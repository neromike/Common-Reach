import { useEffect, useRef, useState, type CSSProperties } from "react";
import { systemOf, type Body, type Flight } from "../flight/model";
import { departureName, distance, engage, nearest, plot, stopFlight, withinRange, capture } from "../flight/physics";
import type { Pilot, NavView } from "../flight/pilot";
import { saveFlight } from "../flight/storage";
import { Helm } from "./Helm";
import { Icon } from "./Icon";
import { StarMap } from "./StarMap";
import "./flight.css";

const typeName = (b: Body) => b.kind === "waypoint" ? "Open space" : b.kind === "planet" ?
  ({ gas: "Gas giant", rock: "Rocky planet", ice: "Ice giant" } as Record<string, string>)[b.surface] :
  b.kind === "station" ? "Orbital station" : b.kind === "moon" ? "Moon" : "Star";

function Portrait({ body }: { body: Body }) {
  if (body.kind === "waypoint") return <div className="nav-portrait nav-pin"><Icon name="pin"/></div>;
  return <div className={"nav-portrait nav-" + body.surface} aria-hidden="true"
    style={{ "--tint": body.color } as CSSProperties}>
    {body.rings && <i/>}
    {body.kind === "station" ? <svg viewBox="-50 -50 100 100">
      <path d="M-6-42H6V40H-6ZM-45 17H45" stroke="#e7d5bd" strokeWidth="3" fill="#44607a"/>
      <path d="M-46-2H-26V35H-46ZM26-2H46V35H26Z" stroke="#88c5e9" fill="#225384"/>
      <ellipse cy="-9" rx="28" ry="12" stroke="#8ffbf8" fill="#34495b" strokeWidth="5"/>
      <ellipse cy="-14" rx="20" ry="9" fill="#b1c9d3"/>
    </svg> : <b/>}
    {body.rings && <i/>}
  </div>;
}

function Chart({ flight: f, change }: { flight: Flight; change(): void }) {
  const [sector, zoom] = useState(f.mode === "jump" || f.target.system !== f.system.id);
  useEffect(() => {
    if (f.mode === "approach") zoom(false);
  }, [f.mode]);
  const target = f.target;
  const system = systemOf(target);
  const remote = f.system !== system;
  const course = f.course;
  const travelling = f.mode === "jump" || f.mode === "approach";
  const plotted = f.mode === "plotted";
  const pin = target.kind === "waypoint";
  const atPin = pin && !remote && !course && distance(f, target) < 0.001;
  const arrived = f.anchor === target;
  const dock = target.kind === "station";
  const from = course?.from ?? f.system;
  const departure = course?.departure ?? departureName(f);
  const interstellar = system !== from;
  const localDistance = course?.length ?? distance(f, target);
  const start = () => {
    if (plotted) engage(f);
    else plot(f, target);
    zoom(remote);
    change();
  };
  function select(body: Body) {
    if (travelling) return;
    if (body !== f.target && plotted) stopFlight(f);
    f.target = body;
    change();
  }
  const controls = <div className="course-buttons">
    {!travelling && !arrived && !atPin && <button className="primary" onClick={start}>
      <Icon name={plotted ? "command" : "navigation"} />
      {plotted ? remote ? "Engage jump drive" : "Engage thrusters" : "Plot course"}
    </button>}
    {f.mode === "manual" && <button onClick={() => { stopFlight(f); change(); }}>Brake</button>}
    {course ? <button onClick={() => { stopFlight(f); change(); }}>
      {plotted ? "Clear course" : "Abort course"}
    </button> : arrived ? <button onClick={() => { stopFlight(f); change(); }}>
      {dock ? "Undock" : "Leave orbit"}</button> :
      withinRange(f, target) && <button onClick={() => { capture(f, target); change(); }}>
        {dock ? "Dock" : "Enter orbit"}</button>}
  </div>;
  return <div className="chart-layout">
    <section className="nav-chart">
      <div className="chart-toolbar">
        <h2>{sector ? "Local sector" : system.name + " system"}</h2>
        {remote && !travelling && <button className="locate" title="Find Meridian" aria-label="Find Meridian"
          onClick={() => { select(f.anchor ?? nearest(f)); zoom(false); }}><Icon name="pin"/></button>}
        <button className="scale" onClick={() => zoom(!sector)}
          aria-label={sector ? "Zoom in to " + system.name : "Zoom out to sector"}>
          <span>{sector ? "+" : "−"}</span>{sector ? system.name + " system" : "Sector"}
        </button>
      </div>
      <div className="map-space">
        <StarMap key={sector ? "sector" : system.id} flight={f} target={target} system={system} sector={sector} zoom={zoom} select={select}/>
      </div>
      <div className="chart-fix">
        <span><Icon name="command"/> Meridian · {f.system.name}</span>
        <output aria-label="Ship coordinates">{f.position.toArray().map((v,i) =>
          <span key={i}><b>{"XYZ"[i]}</b> {v.toFixed(1)}</span>)} Mm</output>
      </div>
    </section>
    <section className="course-detail" aria-label="Flight plan">
      <div className="destination">
        <Portrait body={target}/>
        <div>
          <div className="eyebrow">{sector && target.kind === "star" ? "System" : typeName(target)}</div>
          <h2>{target.name}</h2>
          <p>{pin ? target.position.toArray().map(n => n.toFixed(1)).join(" · ") + " Mm" :
            sector && target.kind === "star" ? (system.bodies.length - 1) + " destinations near the star" :
            target.kind === "station" ? "Docking available" : target.radius.toLocaleString("en-US", { maximumFractionDigits: 2 }) + " Mm radius"}</p>
        </div>
      </div>
      <div className="route-detail">
        <div><small>Departure</small><strong>{from.name} · {departure}</strong></div>
        <div><small>{pin ? "Hold at" : dock ? "Dock at" : "Orbit"}</small><strong>{target.name === system.name ? system.name + " · Star" : system.name + " · " + target.name}</strong></div>
      </div>
      <div className="nav-range">
        {interstellar && <div>Jump drive <span>{from.location.distanceTo(system.location).toFixed(2)} ly</span></div>}
        {(!remote || course) && <div>{course ? "Thrusters" : "Range"} <span>{localDistance.toFixed(1)} Mm</span></div>}
        {course && <div>{travelling ? "Remaining" : "Flight time"} <span>{(course.duration - course.elapsed).toFixed(1)} s</span></div>}
      </div>
      <div className="plan-bottom">
        <p role="status">{travelling ? (f.mode === "jump" ? "Jump drive engaged" : "Thrusters engaged") :
          plotted ? "Course plotted" : atPin ? "At waypoint" : arrived ? dock ? "Docked" : "In orbit" :
          sector ? "Zoom in to choose a planet or station." : "Drag to pan. Scroll or pinch to zoom. Tap open space to set a waypoint."}</p>
        {travelling && course && <progress value={course.elapsed} max={course.duration} aria-label="Course progress"/>}
        {controls}
      </div>
    </section>
  </div>;
}

interface Props { pilot: Pilot; view: NavView; navigate(next: NavView | null): void }

export function Navigation({ pilot, view, navigate }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [, refresh] = useState(0);
  const chart = view === "chart";
  useEffect(() => {
    ref.current?.showModal();
    let last = pilot.flight.mode;
    const timer = window.setInterval(() => {
      if (pilot.moving || last !== pilot.flight.mode) refresh(n => n + 1);
      last = pilot.flight.mode;
    }, chart ? 100 : 55);
    return () => window.clearInterval(timer);
  }, [pilot, chart]);
  function change() {
    saveFlight(pilot.flight);
    refresh(n => n + 1);
  }
  return <dialog ref={ref} aria-label="Navigation" className={"flight-panel " + view}
    onCancel={() => navigate(null)}>
    <div className="nav-bar">
      <h1><Icon name="navigation"/>Navigation</h1>
      <div className="nav-switch">
        <button aria-pressed={chart} onClick={() => navigate("chart")}><Icon name="survey"/>Star chart</button>
        <button aria-pressed={!chart} onClick={() => navigate("helm")}><Icon name="command"/>Manual helm</button>
      </div>
      <button className="nav-close" aria-label="Close navigation" title="Return to bridge (Esc)" onClick={() => navigate(null)}>
        <Icon name="close"/>
      </button>
    </div>
    {chart ? <Chart flight={pilot.flight} change={change}/> : <Helm pilot={pilot} change={change}/>}
  </dialog>;
}
