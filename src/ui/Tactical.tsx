import { useId } from "react";
import type { Evidence } from "../game";
import { number, useGame } from "./navigation";
import { Completed, Go, Operation } from "./Shared";
import "./tactical.css";

// Only the change in bearing is measured. Distances between symbols are schematic.
function ApproachPlot({ tracked }: { tracked: boolean }) {
  const { view } = useGame();
  const grid = useId();
  const lane = tracked ? "var(--mint)" : "var(--amber)";
  return <svg className="approach-plot" viewBox="0 0 464 236" role="img"
    aria-label={`Kepler approach. Meridian is ${view.offset ? "30 degrees off axis" : "on the traffic axis"}. ` +
      (tracked ? "Optical track recorded." : "Probe position unverified.")}>
    <defs>
      <pattern id={grid} width="24" height="24" patternUnits="userSpaceOnUse">
        <path d="M0 0H24M0 0V24" stroke="currentColor" strokeOpacity=".12" />
      </pattern>
    </defs>
    <rect width="464" height="236" fill={`url(#${grid})`} />
    <text x="18" y="30" fill={lane}>{tracked ? "Optical track recorded" : "Probe unverified"}</text>
    <g transform="translate(86 176)">
      <g fill="none" stroke="currentColor" strokeOpacity=".18">
        {[74, 148, 222, 296].map(radius => <circle key={radius} r={radius} />)}
        <path d="M0-176V60 M-86 0H0" />
      </g>
      <path d="M0 0H296A296 296 0 0 0 256.34-148Z" fill="#79e8df0a" />
      <path d="M0 0H378" stroke={lane} strokeWidth="26" opacity=".09" />
      <path d="M0-13H378M0 13H378" stroke={lane} opacity=".48" strokeDasharray="4 6" />
      <path d="M96 0A96 96 0 0 0 83.14-48" stroke="currentColor" fill="none" />
      <text x="115" y="-24" textAnchor="middle">30°</text>
      {[0, -30].map(angle => {
        const here = view.offset === (angle === -30);
        return <g key={angle} transform={`rotate(${angle})`} fill="none" stroke="var(--mint)">
          <path d="M0 0H277" strokeWidth="2" strokeDasharray={here ? undefined : "5 6"} opacity={here ? 1 : .5} />
          {here ? <g transform="translate(296 0)">
            <circle r="18" fill="#10323e" />
            <path d="M-12 0 10-9 6 0 10 9Z" fill="var(--mint)" />
          </g> : <circle cx="296" r="6" opacity=".5" />}
        </g>;
      })}
      <text x={view.offset ? 265 : 296} y={view.offset ? -106 : 43} textAnchor="middle" fill="var(--mint)">Meridian</text>
      <g stroke="currentColor" fill="#152636" strokeWidth="2">
        <path d="M-31-6H31V6H-31Z M-18-6V6M18-6V6M0-23V23" />
        <circle r="13" /><circle r="5" fill="currentColor" />
      </g>
      <text x="0" y="-34" textAnchor="middle">Kepler</text>
      <g transform="translate(-15 41)">
        <path d="M-15-5H4L16 0 4 5H-15L-10 0Z" fill="currentColor" />
        <text x="24" y="6">Sable</text>
      </g>
      <g transform="translate(166 0)" stroke={lane} fill="#10202b" strokeWidth="2">
        <circle r="18" strokeDasharray={tracked ? undefined : "3 5"} />
        <path d="M0-8 8 0 0 8-8 0Z" fill={lane} />
      </g>
      <text x="166" y="43" textAnchor="middle" fill={lane}>Probe</text>
    </g>
  </svg>;
}

function Peak({ label, reading }: { label: string; reading?: Evidence }) {
  return <div>
    <small>{label}</small>
    <h3>{reading ? `${Math.max(...reading.trace)} ± ${reading.uncertainty} m` : "Unobserved"}</h3>
    {reading && <small>#{number(reading.id)} · {reading.time} · {reading.offset ? "30°" : "0°"}</small>}
  </div>;
}

function Escort() {
  const { view, send, pending } = useGame();
  const { remaining, slot } = view.departure;
  const guide = view.decisions.find(d => d.id === "guide")!;
  const check = view.scans.find(s => s.mode === "passive" && s.target === "probe" && s.duration === 2)!;
  return <section>
    <div className="line">
      <div className="eyebrow">Departure · {slot}</div>
      <time>{remaining ? remaining + " min left" : "Slot missed"}</time>
    </div>
    <h2>{remaining ? "Sable at berth" : "Sable held for one orbit"}</h2>
    {guide.blocked ? <>
      <p>Active ranging alone can’t confirm the probe’s motion. {check.detail}</p>
      <button className="primary" disabled={pending || !!check.blocked}
        onClick={() => send({ type: "scan", id: check.id })}>Track probe by optics</button>
      <small>{check.blocked ?? check.cost}</small>
    </> : <>
      <p>Optical escort available. Sable will wait for a recommendation from Command.</p>
      <Go page="command" primary>Review departure options</Go>
    </>}
    {view.actions.filter(a => ["reposition", "drone", "delay"].includes(a.id))
      .map(action => <Operation action={action} key={action.id} />)}
  </section>;
}

export function Tactical() {
  const { view } = useGame();
  const probe = view.evidence.filter(e => e.target === "probe");
  const optical = probe.filter(e => e.mode === "passive").at(-1);
  const active = probe.filter(e => e.mode === "active").at(-1);
  const latest = view.events.at(-1)!;
  return <div className="columns">
    <section>
      <div className="line">
        <div className="eyebrow">{view.outcome ? "Final plot" : "Traffic plot"} · Schematic</div>
        <small>{view.offset ? "30° off axis" : "On axis"}</small>
      </div>
      <h2>Kepler approach</h2>
      <ApproachPlot tracked={!!optical} />
      <div className="probe-peaks">
        <Peak label="Active peak" reading={active} />
        <Peak label="Optical peak" reading={optical} />
      </div>
      <div className="button-row">
        <Go page="evidence">Compare traces</Go>
        <Go page="command">{view.outcome ? "View decision" : "Advise Kepler"}</Go>
      </div>
    </section>
    <div className="stack">
      {view.outcome ? <Completed /> : <Escort />}
      <div className="event" role="status"><time>{latest.time}</time><span>{latest.text}</span></div>
    </div>
  </div>;
}
