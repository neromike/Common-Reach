import type { Campaign, Cause, Evidence, ScanPlan, Setup } from "./types";

/**
 * Fictional range model, expressed as residuals from a stationary chart position.
 * The reference node couples most strongly on the probe line, then on the relay
 * line after a bearing change. An independent clock halves this coupling, removes
 * a shared timing fault entirely, and cannot fix an overloaded receiver.
 */
export function peak(cause: Cause | "motion", setup: Setup): number {
  const { mode, target, isolated, offset } = setup;
  if (cause === "motion") return target === "probe" ? 12 : 0;
  if (mode === "passive") return 0;
  switch (cause) {
    case "coupling":
      return (target === (offset ? "relay" : "probe") ? 12 : 6) * (isolated ? 0.5 : 1);
    case "clock":
      return isolated ? 0 : 12;
    case "saturation":
      return offset ? 0 : 12;
  }
}

const modes = ["passive", "active"] as const;
const targets = ["probe", "relay"] as const;
const durations = [2, 6] as const;

// 36 MJ range buffer, 6 kW cooling, 50% of active power lost as heat.
// Optical hardware bypasses this buffer. Each point is 360 kJ.
export function scanPlans(ship: Pick<Campaign, "heat" | "isolated">): ScanPlan[] {
  const plans: ScanPlan[] = [];
  for (const mode of modes) {
    const passive = mode === "passive";
    const power = passive ? 28 : ship.isolated ? 96 : 84;
    const receiver = passive ? "Optical" : ship.isolated ? "Independent" : "Shared";
    for (const target of targets) {
      for (const duration of durations) {
        const heat = Math.max(-ship.heat, (passive ? -1 : power / 12 - 1) * duration);
        plans.push({
          id: `${mode}-${target}-${duration}`,
          label: passive ? "Passive optical" : "Active ranging",
          detail: passive
            ? "Track visible motion without exciting the field."
            : `${receiver} reference. The pulse can perturb coupled equipment.`,
          cost: `${duration} min · ${power} kW · ${heat > 0 ? "+" : ""}${heat}% heat`,
          blocked: ship.heat + heat > 100
            ? "Heat would exceed 100%. Flush the receiver in Engineering or shorten the scan."
            : null,
          mode, target, duration, power, heat,
        });
      }
    }
  }
  return plans;
}

/** Eight phase bins of a repeatable pulse. No scan rerolls the physical cause. */
export function pulse(cause: Cause, exposure: Setup, uncertainty: number) {
  const deviation = peak(cause, exposure);
  return [0, 0, 1, 0.5, 0.25, 0, 0, 0].map(
    fraction => Math.round(deviation * fraction / uncertainty) * uncertainty,
  );
}

export function measure(
  state: Pick<Campaign, "cause" | "heat" | "evidence">,
  time: string,
  exposure: Setup & Pick<Evidence, "origin" | "duration">,
): Evidence {
  const { origin, mode, target, duration, isolated, offset } = exposure;
  const precision = duration === 6 ? 0.25 : 1;
  const warm = origin === "ship" && state.heat > 60;
  const uncertainty = precision * (warm ? 2 : 1) * (mode === "passive" ? 0.5 : 1);
  const trace = pulse(state.cause, exposure, uncertainty);
  const deviation = Math.max(...trace);
  const source = {
    station: "Kepler Station",
    ship: "Meridian",
    logs: "Kepler archive",
    drone: "Scout drone",
  }[origin];
  const reference = mode === "passive" ? "optical" : isolated ? "isolated" : "shared";
  const summary = deviation === 0
    ? "No displacement detected across all eight phases."
    : `Peak +${deviation} m at phase 3. The reading returns to baseline by phase 6.`;
  return {
    id: state.evidence.length + 1,
    time,
    ...exposure,
    source: `${source} · ${reference} · ${offset ? "off axis" : "on axis"}`,
    title: `${target === "probe" ? "Probe" : "Relay"} · ${mode === "passive" ? "Optical track" : "Active range"}`,
    summary: summary + (warm ? " A warm receiver doubles uncertainty." : ""),
    trace, uncertainty,
  };
}
