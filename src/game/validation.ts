import { noteLimit } from "./campaign";
import { scenario } from "./encounter";
import { pulse } from "./instruments";
import { models } from "./knowledge";
import type { Campaign, Evidence, Report } from "./types";

const text = (value: unknown): value is string => typeof value === "string";
const time = (value: unknown) => text(value) && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
const note = (value: unknown) => text(value) && value.length <= noteLimit;

function readings(items: Evidence[], watch: number) {
  if (!Array.isArray(items) || !items.length || items[0]?.origin !== "station") return false;
  return items.every((e, index) =>
    e && e.id === index + 1 && time(e.time) &&
    ["station", "ship", "logs", "drone"].includes(e.origin) &&
    (e.mode === "passive" || e.mode === "active") && (e.target === "probe" || e.target === "relay") &&
    (e.duration === 2 || e.duration === 6) && typeof e.isolated === "boolean" && typeof e.offset === "boolean" &&
    text(e.title) && text(e.source) && text(e.summary) &&
    Number.isFinite(e.uncertainty) && e.uncertainty > 0 && e.uncertainty <= 2 &&
    Array.isArray(e.trace) && e.trace.length === 8 &&
    pulse(scenario(watch).cause, e, e.uncertainty).every((sample, i) => e.trace[i] === sample)
  );
}

function report(item: Report, watch: number) {
  return item && item.watch === watch && text(item.title) && text(item.summary) &&
    text(item.conversation) && text(item.finding) && note(item.note) && readings(item.evidence, watch);
}

/** Validate at the storage boundary, before interpreting any active or archived trace. */
export function isCampaign(value: unknown): value is Campaign {
  if (!value || typeof value !== "object") return false;
  const s = value as Campaign;
  return Number.isSafeInteger(s.watch) && s.watch > 0 && s.cause === scenario(s.watch).cause &&
    Number.isSafeInteger(s.elapsed) && s.elapsed >= 0 &&
    Number.isInteger(s.heat) && s.heat >= 0 && s.heat <= 100 &&
    typeof s.isolated === "boolean" && typeof s.offset === "boolean" &&
    typeof s.extended === "boolean" && typeof s.breakfast === "boolean" &&
    note(s.note) && (s.hypothesis === null || models.some(model => model.id === s.hypothesis)) &&
    readings(s.evidence, s.watch) && Array.isArray(s.events) && s.events.length > 0 &&
    s.events.every(event => event && time(event.time) && text(event.text)) &&
    (s.outcome === null || report(s.outcome, s.watch)) &&
    Array.isArray(s.archive) && s.archive.length === s.watch - 1 &&
    s.archive.every((item, index) => report(item, index + 1));
}
