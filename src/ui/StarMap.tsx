import { useEffect, useId, useState, type CSSProperties } from "react";
import { Vector3 } from "three";
import { waypoint } from "../flight/physics";
import { systems, systemOf, type Body, type Flight, type System } from "../flight/model";
import { useChartView } from "./useChartView";
import "./star-map.css";

interface Props {
  flight: Flight;
  target: Body;
  system: System;
  sector: boolean;
  select(body: Body): void;
  zoom(sector: boolean): void;
}

type Point = { x: number; y: number };
type Box = Point & { w: number; h: number };
const gap = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);
const coords = (p: Point) => p.x + "," + p.y;

// Fit the chart to its actual container. The same projection applies to the
// ship and every point on the course, including detours around other bodies.
function projection(points: Vector3[], w: number, h: number, padding: number, view: Point & { scale: number }) {
  const axis = (values: number[], size: number, offset: number) => {
    const start = Math.min(...values), end = Math.max(...values);
    const scale = view.scale * Math.max(1, size - 2 * padding) / Math.max(0.01, end - start);
    return { scale, project: (value: number) => offset + size / 2 + (value - (start + end) / 2) * scale };
  };
  const x = axis(points.map(p => p.x), w, view.x);
  const z = axis(points.map(p => p.z), h, view.y);
  return { project: (p: Vector3) => ({ x: x.project(p.x), y: z.project(p.z) }), sx: x.scale, sz: z.scale };
}

// Chart symbols deliberately overstate radii. Move crowded symbols a little
// and keep a leader back to the true point. Prefer labels underneath.
function layout(width: number, height: number, controls: boolean) {
  const taken: Box[] = controls ? [{ x: 72, y: height - 26, w: 144, h: 52 }] : [];
  function score(b: Box) {
    const clipped = Math.max(0, b.w / 2 + 3 - Math.min(b.x, width - b.x)) +
      Math.max(0, b.h / 2 + 3 - Math.min(b.y, height - b.y));
    return 100 * clipped + taken.reduce((s, a) => s + Math.max(0, (a.w + b.w) / 2 - Math.abs(a.x - b.x)) *
      Math.max(0, (a.h + b.h) / 2 - Math.abs(a.y - b.y)), 0);
  }
  function choose(options: Box[]) {
    let best = options[0], cost = Infinity;
    for (const b of options) {
      const n = score(b);
      if (n < cost) { best = b; cost = n; }
      if (!cost) break;
    }
    taken.push(best);
    return best;
  }
  return {
    score,
    symbol(p: Point, size: number) {
      const center = { ...p, w: size, h: size };
      if (!score(center)) return choose([center]);
      const points = [center];
      for (let r = 6; r < 85; r += 6) for (let i = 0; i < 16; i++) {
        const a = Math.PI * i / 8;
        points.push({ ...center, x: p.x + Math.sin(a) * r, y: p.y + Math.cos(a) * r });
      }
      return choose(points);
    },
    label(p: Box, w: number, h: number) {
      const dx = (p.w + w) / 2, dy = (p.h + h) / 2;
      const offsets = [[0, dy], [0, -dy], [dx, 0], [-dx, 0], [-dx, dy], [dx, dy], [dx, -dy], [-dx, -dy]];
      return choose([0, 14, 28].flatMap(extra => offsets.map(([x, y]) => ({
        x: p.x + x + Math.sign(x) * extra, y: p.y + y + Math.sign(y) * extra, w, h,
      }))));
    },
  };
}

// A route to a nearby station can be shorter than the ship icon. Keep the
// full chart and show a magnified copy of that short leg in clear space.
function Approach({ route, ship, w, h, score }: {
  route: Point[]; ship: Point; w: number; h: number; score(b: Box): number;
}) {
  const span = (v: number[]) => Math.max(...v) - Math.min(...v);
  const xs = route.map(p => p.x), ys = route.map(p => p.y);
  const dx = span(xs), dy = span(ys);
  if (Math.max(dx, dy) > 52 || Math.max(dx, dy) < 0.01) return null;
  const width = Math.min(w * .37, 157), height = Math.min(h * .4, 135);
  const scale = Math.min((width - 40) / dx, (height - 52) / dy);
  const cx = Math.min(...xs) + dx / 2, cy = Math.min(...ys) + dy / 2;
  const expand = (p: Point) => ({ x: (p.x - cx) * scale, y: (p.y - cy) * scale + 9 });
  const points = route.map(expand), end = points.at(-1)!, current = expand(ship);
  for (const y of [h - height / 2 - 12, height / 2 + 12, h / 2]) {
    for (const x of [w - width / 2 - 12, width / 2 + 12, w / 2]) {
      if (score({ x, y, w: width + 12, h: height + 12 })) continue;
      return <g transform={"translate(" + x + "," + y + ")"} fill="none" stroke="#75ffec">
        <rect x={-width / 2} y={-height / 2} width={width} height={height} rx="8" stroke="#577c94" fill="#0a1d2af5"/>
        <text className="sm-detail" x={-width / 2 + 12} y={-height / 2 + 18}
          stroke="none" fill="#b2cede">APPROACH ×{scale.toFixed(1)}</text>
        <polyline points={points.map(coords).join(" ")} strokeWidth="1.8" strokeDasharray="5 3"/>
        <circle cx={points[0].x} cy={points[0].y} r="4"/>
        <circle cx={end.x} cy={end.y} r="8" stroke="#ffbe78" fill="#ffbe7829"/>
        <circle cx={end.x} cy={end.y} r="2" stroke="#ffbe78"/>
        <circle cx={current.x} cy={current.y} r="5.5" fill="#75ffec"/>
      </g>;
    }
  }
  return null;
}

// Separate paths by brightness. A deterministic tile keeps the distant
// field steady while the ship, target highlights and labels move.
const starlight = [500, 130, 32].map((count, i) => {
  let seed = 373 + i * 47;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  return Array.from({ length: count }, () => "M" + Math.floor(rand() * 420) + " " + Math.floor(rand() * 420) + "h.1").join("");
});

function Glyph({ body }: { body: Body }) {
  if (body.kind === "waypoint") return <svg className="sm-station" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M2 12L12 2L22 12L12 22Z" fill="#201913" stroke="#ffc179" strokeWidth="2"/>
    <circle cx="12" cy="12" r="3" fill="#ffc179"/>
  </svg>;
  if (body.kind === "station") return <svg className="sm-station" viewBox="-16 -16 32 32" aria-hidden="true">
    <g transform="rotate(28)" strokeWidth="1.1">
      <path d="M-14 0H14M0-14V14" stroke="#d3eaff" strokeWidth="2.5"/>
      <path d="M-15-8H-9V8H-15ZM9-8H15V8H9Z" fill="#407aa8" stroke="#8dcdf2"/>
      <path d="M-15-3H-9M-15 3H-9M9-3H15M9 3H15" stroke="#123563"/>
      <circle r="6.5" fill="#274962" stroke="#b6e7ff" strokeWidth="2.8"/>
      <circle r="2.7" fill="#7dffe0"/>
    </g>
  </svg>;
  return <>
    {body.rings && <i className="sm-ring"/>}
    <i className={"sm-globe sm-" + body.surface}/>
    {body.rings && <i className="sm-ring sm-front"/>}
  </>;
}

export function StarMap({ flight, target, system, sector, select, zoom }: Props) {
  const { root, events, view, zoomBy, reset, canZoomIn, canZoomOut } = useChartView(!sector);
  const [{ w, h }, resize] = useState({ w: 0, h: 0 });
  const id = useId();
  useEffect(() => {
    const observer = new ResizeObserver(([{ contentRect }]) => {
      if (contentRect.width && contentRect.height) resize({ w: contentRect.width, h: contentRect.height });
    });
    observer.observe(root.current!);
    return () => observer.disconnect();
  }, []);

  const compact = w < 540 || h < 350;
  const { course, position } = flight;
  const bodies = sector ? systems.map(s => s.bodies[0]) :
    target.kind === "waypoint" ? [...system.bodies, target] : system.bodies;
  const vectors = sector ? systems.map(s => s.location) : bodies.map(b => b.position);
  const jump = course && course.from.id !== course.target.system;
  const path = sector
    ? jump ? [course.from.location, systemOf(course.target).location] : []
    : course?.target.system === system.id ? course.path : [];
  const ship = sector ? jump && flight.mode === "jump"
    ? course.from.location.clone().lerp(systemOf(course.target).location, course.elapsed / course.jump)
    : flight.system.location : flight.system === system ? position : undefined;
  // Fit only on entry or explicit reset. A new pin or a coasting ship
  // must not shift the world underneath the player's pointer.
  const fitPoints = () => [...system.bodies.map(b => b.position), ...path, ...(ship ? [ship.clone()] : []),
    ...(target.kind === "waypoint" ? [target.position] : [])];
  const [frame, setFrame] = useState(fitPoints);
  // The parent dialog opens after mount. Don't accept clicks until its
  // final dimensions are known, even if the first WebGL frame is slow.
  if (!w || !h) return <div className="map-measure" ref={root}/>;
  const { project, sx, sz } = projection(sector ? vectors : frame, w, h,
    Math.max(compact ? 42 : 65, Math.min(w, h) * (sector ? 0.22 : 0.15)), view);
  const { symbol, label, score } = layout(w, h, !sector);
  const sun = project(vectors[0]);
  const visible = (p: Point) => p.x >= 0 && p.x <= w && p.y >= 0 && p.y <= h;
  const positions = bodies.map((body, i) => ({ body, p: project(vectors[i]) }));
  const markers = positions.filter(({ p }) => visible(p)).map(({ body, p }) => {
    const diameter = (compact ? 0.7 : 1) * (sector ? 32 : body.kind === "star" ? 54 :
      body.kind === "station" ? 28 : body.kind === "moon" ? 17 : 18 + Math.sqrt(body.radius) * 3);
    // Set the station badge aside so the docked ship and the last segment
    // of the approach stay visible at the actual berth.
    const point = symbol(body.kind === "station" ? { x: p.x - diameter - 12, y: p.y + 5 } : p,
      diameter + (compact ? 7 : 15));
    const light = Math.atan2(sun.y - point.y, sun.x - point.x);
    return { p, body, point, diameter, light };
  });
  const shipPoint = ship && project(ship);
  const here = shipPoint && visible(shipPoint) && symbol(shipPoint, compact ? 20 : 26);
  const captions = markers.map(m => label(m.point, sector ? compact ? 88 : 120 :
    m.body.name.length * (compact ? 6.7 : 8.5) + 12, sector ? compact ? 33 : 40 : compact ? 17 : 26));
  const shipLabel = here && label(here, compact ? 67 : 84, compact ? 20 : 24);
  const forward = new Vector3(0, 0, -1).applyQuaternion(flight.attitude);
  const route = path.map(project);
  const heading = sector ? route.length ? Math.atan2(route[1].x - route[0].x, route[0].y - route[1].y) * 180 / Math.PI : 30
    : Math.atan2(forward.x * sx, -forward.z * sz) * 180 / Math.PI;

  return <div className={"star-map" + (compact ? " sm-small" : "")} ref={root}
    {...events} data-system={!sector || undefined}
    role="group" aria-label={sector ? "Sector chart" : system.name + " system chart"}
    onClick={e => {
      if (sector || e.target !== e.currentTarget) return;
      const bounds = e.currentTarget.getBoundingClientRect();
      const { position: center } = system.bodies[0];
      const altitude = flight.system === system ? position.y : center.y;
      select(waypoint(system, new Vector3(center.x + (e.clientX - bounds.left - sun.x) / sx,
        altitude, center.z + (e.clientY - bounds.top - sun.y) / sz)));
    }}
    onWheel={e => { if (sector && !e.ctrlKey && e.deltaY < -4) zoom(false); }}>
    {!sector && <div className="sm-controls">
      <button aria-label="Zoom out" disabled={!canZoomOut} onClick={() => zoomBy(1 / 1.5)}>−</button>
      <button title="Fit system" aria-label="Fit system" onClick={() => { setFrame(fitPoints()); reset(); }}>
        {Number(view.scale.toFixed(1))}×
      </button>
      <button aria-label="Zoom in" disabled={!canZoomIn} onClick={() => zoomBy(1.5)}>+</button>
    </div>}
    <svg className="sm-base" aria-hidden="true" width="100%" height="100%">
      <defs>
        <pattern id={id + "sky"} width="420" height="420" patternUnits="userSpaceOnUse">
          {starlight.map((d, i) => <path key={i} d={d} stroke={["#a6d7ff55", "#fee7bd88", "#dcfaffbf"][i]}
            strokeLinecap="round" strokeWidth={[0.9, 1.2, 1.8][i]}/>)}
        </pattern>
        <pattern id={id + "grid"} width="74" height="74" patternUnits="userSpaceOnUse" x="25" y="22">
          <path d="M0 0H74 M0 0V74" stroke="#89dfff1d"/>
          <path d="M0 0H4 M0 0V4M70 0H74 M0 70V74" stroke="#89dfff64"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={"url(#" + id + "sky)"}/>
      <rect width="100%" height="100%" fill={"url(#" + id + "grid)"}/>
      {!sector && positions.filter(m => m.body.kind === "planet").map(({ p, body }) => {
        const radius = Math.hypot((p.x - sun.x) / sx, (p.y - sun.y) / sz);
        return <ellipse key={body.id} cx={sun.x} cy={sun.y} rx={radius * sx} ry={radius * sz} fill="none"
          stroke="#acdbff" strokeOpacity={target === body ? 0.51 : 0.27} strokeDasharray="3 4"/>;
      })}
      {route.length > 1 && <g className="sm-course" fill="none" stroke="#75ffec">
        <polyline points={route.map(coords).join(" ")} strokeWidth="6" opacity=".13"/>
        <polyline points={route.map(coords).join(" ")} strokeWidth="2" strokeDasharray="8 5"/>
        <circle cx={route[0].x} cy={route[0].y} r="5" fill="#06121c" strokeWidth="2"/>
      </g>}
      {markers.map(({ body, point, p }, i) => {
        const caption = captions[i];
        return <g key={body.id} stroke="#a1cce9" strokeOpacity=".7">
          {gap(point, p) > 6 && <>
            <line x1={p.x} y1={p.y} x2={point.x} y2={point.y}/>
            <circle cx={p.x} cy={p.y} r="2" fill="#7396b1"/>
          </>}
          {point.x !== caption.x && point.y !== caption.y &&
            <line x1={point.x} y1={point.y} x2={caption.x} y2={caption.y} strokeOpacity=".33"/>}
        </g>;
      })}
      {here && shipLabel && <g className="sm-ship">
        {gap(here, shipPoint) > 5 && <line x1={here.x} y1={here.y} x2={shipPoint.x} y2={shipPoint.y}
          stroke="#71ebdc" strokeDasharray="2 3"/>}
        <line x1={here.x} y1={here.y} x2={shipLabel.x} y2={shipLabel.y} stroke="#71ebdc" strokeOpacity=".55"/>
        <g transform={"translate(" + coords(here) + ") rotate(" + heading + ")"}>
          <path d="M0-12 9 10 0 6-9 10Z" stroke="#09252b" strokeWidth="2" fill="#7ffff1"/>
          <path d="M0-5V4L5 6Z" fill="#0b8f9c"/>
        </g>
        <rect x={shipLabel.x - shipLabel.w / 2} y={shipLabel.y - shipLabel.h / 2} width={shipLabel.w} height={shipLabel.h}
          rx="5" fill="#0b343c" stroke="#72ece18a"/>
        <text x={shipLabel.x} y={shipLabel.y} dy=".35em" textAnchor="middle">Meridian</text>
      </g>}
      {!sector && route.length > 1 && shipPoint && visible(shipPoint) &&
        <Approach route={route} ship={shipPoint} w={w} h={h} score={score}/>}
    </svg>
    {markers.map(({ point, body, diameter, light }, i) => <button type="button" className="sm-target"
      key={body.id} style={{ left: point.x, top: point.y, "--diameter": diameter + "px", "--tint": body.color,
        "--lit": light + "rad" } as CSSProperties}
      aria-label={"Select " + body.name + (sector ? " system" : "")}
      aria-pressed={sector ? body.system === target.system : body.id === target.id}
      onClick={() => select(body)} onDoubleClick={() => { if (sector) zoom(false); }}>
      <Glyph body={body}/>
      <span className="sm-label" style={{ left: "calc(50% + " + (captions[i].x - point.x) + "px)",
        top: "calc(50% + " + (captions[i].y - point.y) + "px)" }}>
        {body.name}
        {sector && <small>{flight.system.id === body.system ? "Current system" :
          flight.system.location.distanceTo(systemOf(body).location).toFixed(1) + " ly"}</small>}
      </span>
    </button>)}
  </div>;
}
