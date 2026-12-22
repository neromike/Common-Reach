import { expect, test } from "@playwright/test";
import { applyCommand, createCampaign, isCampaign, project } from "../src/game";
import type { Campaign, Command } from "../src/game";

const scan = (id: string): Command => ({ type: "scan", id });
const action = (id: string): Command => ({ type: "action", id });
const decide = (id: string): Command => ({ type: "decide", id });
const optical = scan("passive-probe-2");
const range = scan("active-probe-6");

function play(state: Campaign, ...commands: Command[]) {
  for (const command of commands) {
    const before = structuredClone(state);
    const next = applyCommand(state, command);
    expect(state).toEqual(before);
    expect(isCampaign(next)).toBe(true);
    state = next;
  }
  return state;
}

test("the projection and crew depend on observations, not the committed cause", () => {
  const start = createCampaign();
  const view = project(start);
  expect(view).not.toHaveProperty("cause");
  expect(view).toEqual(project({ ...start, cause: "saturation" }));
  expect(view.hypotheses.every(h => h.status === "Tentative")).toBe(true);
  expect(view.evidence[0]).toMatchObject({ source: expect.stringContaining("Kepler"), time: "08:00" });
  const baseline = play(start, range, range);
  const [initial, first, second] = baseline.evidence;
  expect(first.trace).toEqual(second.trace);
  expect(Math.max(...first.trace)).toBe(Math.max(...initial.trace));
  expect(first.time).not.toEqual(second.time);
  expect(project(baseline)).toEqual(project({ ...baseline, cause: "clock" }));
});

test("the same experiment discriminates the three reviewed causes and preserves past records", () => {
  let state = createCampaign();
  for (const [cause, peak] of [["coupling", 6], ["clock", 0], ["saturation", 12]] as const) {
    expect(state.cause).toBe(cause);
    expect(Math.max(...state.evidence[0].trace)).toBe(12);
    expect(() => applyCommand(state, decide("publish"))).toThrow();
    const result = play(state, { type: "note", text: "Compare clocks" }, optical, action("drone"));
    expect(Math.max(...result.evidence[2].trace)).toBe(peak);
    const supported = project(result).hypotheses.filter(h => h.status === "Supported");
    expect(supported.map(h => h.id)).toEqual([cause]);
    const end = play(result, decide("publish"));
    expect(end.outcome?.conversation).toContain("pilot handbook");
    state = play(end, { type: "next" });
    expect(state.archive.at(-1)).toMatchObject({ evidence: result.evidence, note: result.note });
    expect(state.evidence).toHaveLength(1);
    expect(state.note).toBe("");
  }
  expect(new Set(state.archive.map(report => report.finding)).size).toBe(3);
});

test("isolation and bearing change the measured field and reveal a structured response", () => {
  const state = play(createCampaign(), optical, action("isolate"), range);
  const view = project(state);
  expect(view.time).toBe("08:10");
  expect(view.evidence.at(-1)).toMatchObject({ isolated: true, uncertainty: 0.25 });
  expect(view.decisions.find(item => item.id === "publish")?.blocked).toBeNull();
  expect(() => applyCommand(state, decide("signal"))).toThrow();
  const mapped = play(state, action("reposition"), range, action("logs"));
  expect(mapped.evidence.map(e => Math.max(...e.trace))).toEqual([12, 0, 6, 3, 6]);
  expect(play(mapped, decide("signal")).outcome?.summary).toContain("listening watch");
  expect(() => applyCommand(mapped, action("logs"))).toThrow();
});

test("heat, power, cooling and uncertainty match the preview and enforce the limit", () => {
  const initial = createCampaign();
  const estimate = (state: Campaign) => project(state).scans.find(s => s.id === "active-probe-6")!;
  expect(estimate(initial)).toMatchObject({ power: 84, heat: 36 });
  expect(estimate(play(initial, action("isolate")))).toMatchObject({ power: 96, heat: 42 });
  const hot = play(initial, range, range);
  expect(hot.heat).toBe(initial.heat + estimate(initial).heat * 2);
  expect(estimate(hot).blocked).toContain("100%");
  expect(() => applyCommand(hot, range)).toThrow(/100%/);
  const warm = play(hot, optical);
  expect(warm.evidence.at(-1)?.uncertainty).toBe(1);
  const cold = play(warm, action("cool"), optical);
  expect(cold.evidence.at(-1)?.uncertainty).toBe(0.5);
  expect(estimate(cold).blocked).toBeNull();
  expect(play(cold, action("cool"), action("cool")).heat).toBe(0);
});

test("each advertised exposure enforces its preview across bearings, references and heat limits", () => {
  let watch = createCampaign();
  for (let i = 0; i < 3; i++) {
    for (const heat of [0, 60, 61, 100]) {
      for (const isolated of [true, false]) {
        for (const offset of [true, false]) {
          const state = { ...watch, elapsed: 8, heat, isolated, offset };
          for (const plan of project(state).scans) {
            const run = () => applyCommand(state, scan(plan.id));
            if (plan.blocked) {
              expect(run).toThrow(plan.blocked);
              continue;
            }
            const next = run();
            expect(isCampaign(next)).toBe(true);
            expect(next.heat).toBe(heat + plan.heat);
            expect(next.elapsed).toBe(state.elapsed + plan.duration);
            expect(next.evidence.at(-1)).toMatchObject({ target: plan.target, mode: plan.mode, offset });
          }
        }
      }
    }
    watch = play(watch, decide("withdraw"), { type: "next" });
  }
});

test("cautious exits, reservations and missed windows never force a risky launch", () => {
  const start = createCampaign();
  expect(() => applyCommand(start, decide("guide"))).toThrow();
  const guided = play(start, optical, decide("guide"));
  expect(guided.outcome?.finding).toContain("unresolved");
  const second = play(guided, { type: "next" });
  expect(() => applyCommand(second, action("isolate"))).toThrow(/08:08/);
  expect(play(second, action("reposition"), optical, action("isolate")).isolated).toBe(true);
  const third = play(second, decide("withdraw"), { type: "next" });
  expect(() => applyCommand(third, action("delay"))).toThrow();
  const waiting = Array<Command>(5).fill(action("reposition"));
  const nearDeadline = play(start, ...waiting.slice(0, 4));
  const preview = project(nearDeadline);
  expect(preview.scans.find(s => s.id === "passive-probe-6")?.detail).toContain("miss its slot");
  expect(preview.actions.find(a => a.id === "delay")?.detail).not.toContain("miss its slot");
  const missed = play(third, ...waiting);
  expect(missed.outcome).toBeNull();
  expect(play(missed, decide("refer")).outcome?.summary).toContain("one orbit");
  expect(play(start, action("delay"), ...waiting, decide("refer")).outcome?.summary).not.toContain("one orbit");
});

test("checkpoint round trip preserves an active experiment and private notes", () => {
  const start = play(createCampaign(), action("breakfast"), optical, action("isolate"),
    { type: "hypothesis", id: "clock" }, { type: "note", text: "What if I’m wrong?" });
  const resumed = JSON.parse(JSON.stringify(start));
  expect(isCampaign(resumed)).toBe(true);
  expect(project(createCampaign()).lounge).toBeNull();
  expect(project(resumed).lounge).toContain("Imani");
  const result = play(resumed, range, decide("publish"));
  expect(result).toEqual(play(start, range, decide("publish")));
  expect(result.evidence).toEqual(play(createCampaign(), action("breakfast"), optical, action("isolate"), range).evidence);
  expect(() => applyCommand(result, decide("withdraw"))).toThrow();
  expect(() => applyCommand(start, action("breakfast"))).toThrow();
  expect(() => applyCommand(start, { type: "next" })).toThrow();
  expect(() => applyCommand(start, scan("unknown"))).toThrow();
  expect(() => applyCommand(start, { type: "note", text: "x".repeat(1501) })).toThrow();
  expect(() => applyCommand(start, { type: "hypothesis", id: "unknown" })).toThrow();
  for (const invalid of [null, {}, { ...start, cause: "clock" }, { ...start, heat: 101 },
    { ...start, evidence: [{}] }, { ...start, elapsed: -1 }, { ...start, outcome: {} }]) {
    expect(isCampaign(invalid)).toBe(false);
  }
  resumed.evidence[0].trace[0] = -1;
  expect(isCampaign(resumed)).toBe(false);
});
