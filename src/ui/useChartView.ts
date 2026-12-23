import { useEffect, useRef, useState, type PointerEvent, type MouseEvent } from "react";

type Point = { x: number; y: number };
const initial = { x: 0, y: 0, scale: 1 };
const minScale = 0.5, maxScale = 40;

function gesture(pointers: Map<number, Point>) {
  const [a, b] = pointers.values();
  return b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, span: Math.hypot(a.x - b.x, a.y - b.y) }
    : { ...a, span: 0 };
}

// Coordinates are relative to the chart centre. Moving the old gesture
// centre to the new one also keeps the point under a wheel or pinch fixed.
export function useChartView(enabled: boolean) {
  const root = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const moved = useRef(false);
  const [view, setView] = useState(initial);

  function transform(factor: number, from: Point, to = from) {
    setView(v => {
      const scale = Math.max(minScale, Math.min(maxScale, v.scale * factor));
      return { scale, x: to.x + (v.x - from.x) * scale / v.scale, y: to.y + (v.y - from.y) * scale / v.scale };
    });
  }
  function local(e: { clientX: number; clientY: number }) {
    const box = root.current!.getBoundingClientRect();
    return { x: e.clientX - box.left - box.width / 2, y: e.clientY - box.top - box.height / 2 };
  }
  useEffect(() => {
    const node = root.current!;
    if (!enabled) return;
    function wheel(e: WheelEvent) {
      e.preventDefault();
      const delta = e.deltaY * (e.deltaMode === 0 ? 1 : 18);
      transform(Math.exp(-Math.max(-500, Math.min(500, delta)) * 0.002), local(e));
    }
    node.addEventListener("wheel", wheel, { passive: false });
    return () => node.removeEventListener("wheel", wheel);
  }, [enabled]);

  function start(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0 || (e.target as Element).closest(".sm-controls")) return;
    const active = pointers.current;
    moved.current = active.size > 0;
    active.set(e.pointerId, local(e));
    // Preserve taps on a planet. Only capture to the chart after a drag.
    const control = (e.target as Element).closest("button") ?? e.currentTarget;
    control.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const active = pointers.current;
    const point = active.get(e.pointerId);
    if (!point) return;
    const next = local(e);
    if (!moved.current && Math.hypot(next.x - point.x, next.y - point.y) < 5) return;
    moved.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    const before = gesture(active);
    active.set(e.pointerId, next);
    const after = gesture(active);
    transform(before.span && after.span ? after.span / before.span : 1, before, after);
  }
  function end(e: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(e.pointerId);
  }
  function suppressDrag(e: MouseEvent) {
    if (e.detail && moved.current && !(e.target as Element).closest(".sm-controls")) e.stopPropagation();
  }

  return {
    root, view,
    events: enabled ? { onPointerDown: start, onPointerMove: move, onPointerCancel: end, onPointerUp: end,
      onLostPointerCapture: (e: PointerEvent<HTMLDivElement>) => { if (e.target === e.currentTarget) end(e); },
      onClickCapture: suppressDrag } : {},
    canZoomIn: view.scale < maxScale, canZoomOut: view.scale > minScale,
    zoomBy: (factor: number) => transform(factor, { x: 0, y: 0 }),
    reset: () => setView(initial),
  };
}
