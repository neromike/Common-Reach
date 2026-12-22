import { useId } from "react";
import type { Evidence } from "../game";
import { number } from "./navigation";

function Summary({ record, secondary }: { record: Evidence; secondary?: boolean }) {
  return <div className={secondary ? "summary secondary" : "summary"}>
    <h3>#{number(record.id)} · {record.title}<small>{record.time}</small></h3>
    <div className="provenance">{record.source} · {record.duration} min · ±{record.uncertainty} m</div>
    <p>{record.summary}</p>
  </div>;
}

/** A shared vertical scale keeps short measurements comparable with tall ones. */
export function Trace({ record, compare }: { record: Evidence; compare?: Evidence }) {
  const gradient = useId();
  const x = (i: number) => 48 + 62 * i;
  const y = (metres: number) => 155 - metres * 10;
  const points = (data: Evidence) => data.trace.map((v, i) => x(i) + "," + y(v)).join(" ");
  return <div className="trace">
    <div className="eyebrow">Position error · metres</div>
    <svg viewBox="0 0 500 194" role="img" aria-label={"Metres by phase, " + record.trace.join(", ") +
      (compare ? ". Comparison " + compare.trace.join(", ") : "")}>
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#42e8d9" stopOpacity=".35" /><stop offset="1" stopColor="#42e8d9" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 3, 6, 9, 12].map(m => <g key={m}>
        <text x="23" y={y(m) + 4}>{m}</text>
        <path d={"M48 " + y(m) + "h434"} /></g>)}
      {record.trace.map((_, i) => <g key={i}>
        <text x={x(i)} y="181">{i + 1}</text>
        <path d={"M" + x(i) + " 16v139"} /></g>)}
      <polygon points={"48,155 " + points(record) + " 482,155"} fill={"url(#" + gradient + ")"} />
      {compare && <polyline points={points(compare)} stroke="var(--amber)" strokeDasharray="6 5" />}
      <polyline points={points(record)} stroke="var(--mint)" opacity=".12" style={{ strokeWidth: record.uncertainty * 20 }} />
      <polyline points={points(record)} stroke="var(--mint)" />
      {record.trace.map((m, i) => <circle key={i} cx={x(i)} cy={y(m)} r="4" stroke="var(--mint)" strokeWidth="2" fill="#0b1723" />)}
    </svg>
    <div className="phase">Pulse phase</div>
    <Summary record={record} />
    {compare && <Summary record={compare} secondary />}
  </div>;
}
