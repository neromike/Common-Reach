type Point = { x: number; z: number };

export function angleDelta(from: number, to: number) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

function direction(a: Point, b: Point) {
  const length = Math.hypot(b.x - a.x, b.z - a.z);
  return { x: (b.x - a.x) / length, z: (b.z - a.z) / length };
}

// Join the guide points with cubic curves. Short and long spans share a
// tangent at each join. Bake a distance table once, so walking speed stays
// independent of guide spacing and we can sample past and future footprints.
export function walkingPath(points: Point[]) {
  const tangents = points.map((p, i) => {
    if (!i) return direction(p, points[1]);
    if (i === points.length - 1) return direction(points[i - 1], p);
    const a = direction(points[i - 1], p), b = direction(p, points[i + 1]);
    return direction({ x: 0, z: 0 }, { x: a.x + b.x, z: a.z + b.z });
  });
  const samples = [{ x: points[0].x, z: points[0].z, distance: 0, time: 0, speed: 1, yaw: 0 }];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const span = Math.hypot(b.x - a.x, b.z - a.z);
    const n = Math.ceil(span / 0.04);
    for (let j = 1; j <= n; j++) {
      const t = j / n, mix = t * t * (3 - 2 * t);
      const axis = (k: keyof Point) => a[k] + (b[k] - a[k]) * mix + span * t * (1 - t) *
        ((1 - t) * tangents[i - 1][k] - t * tangents[i][k]);
      const x = axis("x"), z = axis("z"), last = samples[samples.length - 1];
      samples.push({ x, z, distance: last.distance + Math.hypot(x - last.x, z - last.z), time: 0, speed: 1, yaw: 0 });
    }
  }
  const last = samples[samples.length - 1];
  function interval(value: number, key: "time" | "distance") {
    let lo = 0, hi = samples.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (samples[mid][key] <= value) lo = mid;
      else hi = mid;
    }
    const a = samples[lo], b = samples[hi];
    const f = (Math.max(0, Math.min(last[key], value)) - a[key]) / (b[key] - a[key]);
    return { a, b, f };
  }
  function point(distance: number) {
    const { a, b, f } = interval(distance, "distance");
    return { x: a.x + f * (b.x - a.x), z: a.z + f * (b.z - a.z) };
  }
  // Follow the direction of the next step. Budget a little more time
  // around tight bends so the slowdown starts before the corner.
  function heading(distance: number) {
    const center = Math.max(0, Math.min(last.distance, distance));
    const back = point(center - 0.29), ahead = point(center + 0.44);
    return Math.atan2(ahead.x - back.x, ahead.z - back.z);
  }
  for (const [i, p] of samples.entries()) {
    p.yaw = heading(p.distance);
    const bend = Math.abs(angleDelta(heading(p.distance - 0.36), heading(p.distance + 0.36)));
    p.speed = 1 / (1 + 0.25 * bend);
    if (i) {
      const prev = samples[i - 1];
      p.time = prev.time + (p.distance - prev.distance) * 2 / (p.speed + prev.speed);
    }
  }
  function sample(progress: number) {
    const { a, b, f } = interval(progress * last.time, "time");
    return {
      x: a.x + f * (b.x - a.x),
      z: a.z + f * (b.z - a.z),
      yaw: a.yaw + f * angleDelta(a.yaw, b.yaw),
      speed: (a.speed + f * (b.speed - a.speed)) * last.time,
    };
  }
  return { samples, sample, startYaw: samples[0].yaw, endYaw: last.yaw };
}
