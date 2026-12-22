import { peak } from "./instruments";
import type { Cause, Evidence, Hypothesis } from "./types";

export const models = [
  {
    id: "motion",
    label: "Probe motion",
    prediction: "Optical and active tracks should show the same 12 m shift. The relay stays still.",
  },
  {
    id: "clock",
    label: "Shared clock fault",
    prediction: "Active errors should vanish on an isolated reference, regardless of bearing.",
  },
  {
    id: "saturation",
    label: "Traffic saturation",
    prediction: "Isolation should leave the full shift intact. Moving off the traffic axis should clear it.",
  },
  {
    id: "coupling",
    label: "Field coupling",
    prediction: "Isolation should halve the shift. Off axis, the probe response weakens and the relay response grows.",
  },
] as const satisfies { id: Cause | "motion"; label: string; prediction: string }[];

/** Compare public readings with model predictions, never with the hidden cause. */
export function analyze(evidence: Evidence[]) {
  const optical = evidence.some(e => e.mode === "passive" && e.target === "probe");
  const active = evidence.filter(e => e.mode === "active");
  const tests = active.filter(e => e.isolated || e.offset || e.target === "relay");
  const relevant = evidence.filter(e => e.mode === "active" || e.target === "probe");
  const hypotheses: Hypothesis[] = models.map(model => {
    const conflicts = relevant.filter(
      e => Math.abs(peak(model.id, e) - Math.max(...e.trace)) > e.uncertainty,
    );
    return {
      ...model,
      status: conflicts.length ? "Contradicted" : "Tentative",
      evidence: (conflicts.length ? conflicts : relevant).map(e => e.id),
    };
  });
  const viable = hypotheses.filter(h => h.status === "Tentative");
  const supported = optical && viable.length === 1 ? viable[0] : null;
  if (supported) supported.status = "Supported";

  const precise = tests.some(e => e.uncertainty <= 0.5);
  // Two matched observations bracket the geometry change. Only eight
  // combinations of target, reference and bearing exist, even on long watches.
  const geometries = new Set(active.map(e => `${e.target}-${e.isolated}-${e.offset}`));
  const paired = active.some(e => geometries.has(`${e.target}-${e.isolated}-${!e.offset}`));
  const relay = tests.some(e => e.target === "relay");
  const structured = supported?.id === "coupling" && precise && paired && relay;

  let objective = "Send Kepler a traffic recommendation.";
  if (!optical) objective = "Take a passive optical track of the probe.";
  else if (!supported) objective = "Test active ranging on an isolated receiver or from a new bearing.";
  else if (!precise) objective = "Take a 6 min active scan with isolation, off axis or on the relay.";
  return { hypotheses, optical, supported, precise, paired, relay, structured, objective };
}

export type Analysis = ReturnType<typeof analyze>;
