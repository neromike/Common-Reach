import { useEffect, useEffectEvent, type CSSProperties } from "react";
import { Vector3 } from "three";
import type { Flight } from "../flight/model";
import { controls, type Pilot } from "../flight/pilot";
import { align, capture, distance, engage, nearest, stopFlight, withinRange } from "../flight/physics";
import { Icon } from "./Icon";

const keys = new Set<string>([...controls.map(c => c[0]), "ShiftLeft", "ShiftRight"]);

function Bearing({ flight }: { flight: Flight }) {
  const { target, attitude, position } = flight;
  const direction = target.position.clone().sub(position).applyQuaternion(attitude.clone().invert()).normalize();
  // Project the target through the same vertical lens as the forward camera.
  const size = Math.max(0.00001, -direction.z) * Math.tan(32 * Math.PI / 180);
  let x = direction.x * innerHeight / innerWidth / size;
  const y = -direction.y / size;
  if (direction.z >= 0 && Math.abs(x) + Math.abs(y) < 1) x = 2;
  const bound = Math.max(1, Math.abs(x) / 0.84, Math.abs(y) / 0.42);
  return <div className="helm-bearing" style={{ left: (50 + x * 50 / bound) + "%", top: (50 + y * 50 / bound) + "%" }}>
    {bound > 1 ? <span style={{ transform: "rotate(" + Math.atan2(x * innerWidth, -y * innerHeight) + "rad)" }}>
      <Icon name="command"/></span> : <i/>}
  </div>;
}

const modes = {
  hold: "Holding position", manual: "Thrusters", plotted: "Course plotted",
  jump: "Jump drive", approach: "Autopilot", orbit: "In orbit", docked: "Docked",
};

export function Helm({ pilot, change }: { pilot: Pilot; change(): void }) {
  const f = pilot.flight;
  const target = f.target;
  const jumping = f.mode === "jump";
  const transit = jumping || f.mode === "approach";
  const local = target.system === f.system.id;
  const closest = nearest(f);
  const near = withinRange(f, closest) ? closest : target;
  const forward = new Vector3(0, 0, -1).applyQuaternion(f.attitude);
  const heading = (Math.atan2(forward.x, -forward.z) * 180 / Math.PI + 360) % 360;
  const elevation = Math.asin(Math.max(-1, Math.min(1, forward.y))) * 180 / Math.PI;
  function brake() {
    pilot.clear();
    stopFlight(f);
    change();
  }
  const halt = useEffectEvent(brake);
  useEffect(() => {
    const events = new AbortController();
    const options = { signal: events.signal, capture: true };
    window.addEventListener("keydown", e => {
      if (e.ctrlKey || e.altKey || e.metaKey || e.target instanceof HTMLSelectElement) return;
      if (e.code !== "Space" && !keys.has(e.code)) return;
      e.preventDefault();
      if (e.repeat) return;
      if (e.code === "Space") halt();
      else if (pilot.flight.mode !== "jump") pilot.press(e.code);
    }, options);
    window.addEventListener("keyup", e => pilot.release(e.code), options);
    return () => events.abort();
  }, [pilot]);

  function key(code: string, cap: string, label: string) {
    return <button key={code} title={label + " (" + cap + ")"} aria-label={label} disabled={jumping}
      aria-pressed={pilot.held.has(code)}
      onPointerDown={e => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        pilot.press(code);
      }}
      onLostPointerCapture={() => pilot.release(code)}
      onClick={e => { if (!e.detail) { pilot.press(code); pilot.release(code); } }}>
      <b>{cap}</b>{label}
    </button>;
  }
  return <div className="helm-layout">
    {jumping && <div className="jump-tunnel" aria-hidden>
      {Array.from({ length: 120 }, (_, i) => <i key={i} style={{
        "--bearing": i * 137.507 + "deg", "--delay": -i * 0.137 + "s",
      } as CSSProperties}/>)}
    </div>}
    <div className="helm-instruments">
      <div>
        <strong>{f.system.name} · {pilot.coasting ? "Coasting" : modes[f.mode]}</strong>
        <output aria-label="Ship coordinates">{f.position.toArray().map((v, i) =>
          <span key={i}>{"XYZ"[i]} {v.toFixed(1)}</span>)} Mm</output>
        <output>{f.velocity.length().toFixed(1)} Mm/s · HDG {heading.toFixed(0)}° · EL {elevation.toFixed(0)}°</output>
      </div>
      <div className="helm-target">
        <select aria-label="Track object" disabled={transit} value={target.id} onChange={e => {
          if (f.course) stopFlight(f);
          f.target = f.system.bodies.find(b => b.id === e.target.value)!;
          e.target.blur();
          change();
        }}>
          {(!local || target.kind === "waypoint") && <option value={target.id}>{target.name}{!local && " · Jump"}</option>}
          {f.system.bodies.map(body => <option key={body.id} value={body.id}>{body.name}</option>)}
        </select>
        {local && <output>{distance(f, target).toFixed(1)} Mm</output>}
      </div>
    </div>
    {local && distance(f, target) > 0.001 && <Bearing flight={f}/>}
    <div className="sight" aria-hidden><i/></div>
    <div className="helm-controls">
      <div className="key-bank">{controls.slice(0, 6).map(([code, cap, label]) => key(code, cap, label))}</div>
      <div className="helm-actions">
        {transit && f.course && <div className="helm-progress">{target.name} · {(f.course.duration - f.course.elapsed).toFixed(1)} s
          <progress max={f.course.duration} value={f.course.elapsed}/></div>}
        {f.anchor ? <strong>{modes[f.mode]} · {f.anchor.name}</strong> :
          f.mode === "plotted" ? <button className="primary" onClick={() => { engage(f); change(); }}>
            {local ? "Engage thrusters" : "Engage jump drive"}</button> :
          !transit && withinRange(f, near) && <button className="primary" onClick={() => {
            pilot.clear(); capture(f, near); change();
          }}>{near.kind === "station" ? "Dock at " : "Orbit "}{near.name}</button>}
        <div className="helm-tools">
          {!transit && <>{key("ShiftLeft", "⇧", "Boost")}
            <button disabled={!local} onClick={() => { align(f); change(); }}>Face target</button></>}
          <button title="Stop (Space)" onClick={brake}>{transit ? "Abort course" :
            f.mode === "docked" ? "Undock" : f.mode === "orbit" ? "Leave orbit" : "Brake"}</button>
        </div>
      </div>
      <div className="key-bank">{controls.slice(6).map(([code, cap, label]) => key(code, cap, label))}</div>
    </div>
  </div>;
}
