import { expect, test } from "@playwright/test";
import { applyCommand, createCampaign, project } from "../src/game";
import { answerComputer } from "../src/game/computer";

test("Meridian advises from the officer’s readings without advancing the watch or guessing the cause", () => {
  const view = project(createCampaign());
  const before = structuredClone(view);
  expect(answerComputer(view, "What’s next?")).toMatchObject({
    text: expect.stringContaining(view.objective), station: "scan",
  });
  expect(answerComputer(view, "What caused this?").text).toContain("can’t separate");
  for (const model of view.hypotheses) {
    const reply = answerComputer(view, "What about " + model.label + "?");
    expect(reply.text).toContain("remains a possibility");
    expect(reply.text).toContain(model.prediction);
  }
  expect(answerComputer(view, "How hot is the receiver?").text).toContain("18%");
  expect(view).toEqual(before);
});

test("Meridian follows live evidence, the selected hypothesis, and the final report", () => {
  let state = applyCommand(createCampaign(), { type: "hypothesis", id: "motion" });
  const ask = (q: string) => answerComputer(project(state), q);
  state = applyCommand(state, { type: "scan", id: "passive-probe-2" });
  expect(ask("What did the latest scan show?").text).toContain(state.evidence.at(-1)!.summary);
  expect(ask("My theory?").text).toContain("Probe motion conflicts");
  expect(ask("What should I do?").station).toBe("receiver");
  state = applyCommand(state, { type: "action", id: "isolate" });
  expect(ask("What now?").station).toBe("scan");
  state = applyCommand(state, { type: "scan", id: "active-probe-6" });
  expect(ask("What’s the cause?").text).toContain("Field coupling fits");
  expect(ask("What's next?").station).toBe("command");
  state = applyCommand(state, { type: "decide", id: "publish" });
  expect(ask("Debrief").text).toBe(state.outcome!.finding);
  state = applyCommand(state, { type: "next" });
  expect(ask("Last watch").text).toContain(state.archive[0].finding);
  state = applyCommand(state, { type: "scan", id: "passive-probe-2" });
  expect(ask("What’s next?").text).toContain("08:08");
});

test("the computer notices a hot receiver and respects a private notebook", () => {
  let state = applyCommand(createCampaign(), { type: "scan", id: "active-probe-6" });
  state = applyCommand(state, { type: "scan", id: "active-probe-2" });
  state = applyCommand(state, { type: "note", text: "Unsent private note" });
  const view = project(state);
  expect(answerComputer(view, "Heat?").text).toContain("doubled");
  expect(answerComputer(view, "Watch log").text).toContain("66% heat");
  expect(answerComputer(view, "Watch log").text).not.toContain(view.note);
});

test("traffic answers respect delays and a missed departure", () => {
  let state = createCampaign();
  const ask = (q: string) => answerComputer(project(state), q);
  expect(ask("How much time is left?").text).toContain("08:30");
  state = applyCommand(state, { type: "action", id: "delay" });
  expect(ask("Sable?").text).toContain("44 minutes until the 08:45 slot");
  for (let i = 0; i < 8; i++) state = applyCommand(state, { type: "action", id: "reposition" });
  expect(ask("Traffic").text).toContain("missed");
});

test("bridge questions offer directions and non-destructive shortcuts", () => {
  const view = project(createCampaign());
  expect(answerComputer(view, "Where’s the lift?").station).toBe("directory");
  expect(answerComputer(view, "Where’s the captain’s room?").text).toContain("press B");
  expect(answerComputer(view, "Where is the workroom?").text).toContain("Deck 02");
  expect(answerComputer(view, "Where are my quarters?").text).toContain("Deck 03");
  expect(answerComputer(view, "How do I reassign a workstation?").text).toContain("press F");
  expect(answerComputer(view, "Who are you?").text).toContain("Meridian");
  expect(answerComputer(view, "Hello, Meridian. Open tactical.").station).toBe("tactical");
  expect(answerComputer(view, "Tell me a recipe").station).toBe("guide");
});
