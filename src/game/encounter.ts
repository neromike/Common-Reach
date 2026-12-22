import type { Analysis } from "./knowledge";
import type { Campaign, Cause, Hypothesis, Option, Report } from "./types";

// Only the instrument model needs the cause. Dialogue depends on the watch
// context and the evidence, including in a replay of the three field cases.
interface Scenario {
  cause: Cause;
  title: string;
  opening: string;
  reserveBus: boolean;
  canDelay: boolean;
}

const cases: Scenario[] = [
  {
    cause: "coupling", title: "A Place Already Occupied",
    opening: "Kepler Station sees its maintenance probe in two positions, 12 m apart. Verify the readings before traffic resumes.",
    reserveBus: false, canDelay: true,
  },
  {
    cause: "clock", title: "A Second Position",
    opening: "A week later, Kepler’s night crew spots the same 12 m split on a replacement probe. Check the new readings before reopening the lane.",
    reserveBus: true, canDelay: true,
  },
  {
    cause: "saturation", title: "Across the Approach",
    opening: "Meridian returns to Kepler a month later for a route inspection. A probe at the outer berth appears 12 m off course during each range cycle.",
    reserveBus: false, canDelay: false,
  },
];

export function scenario(watch: number) {
  return cases[(watch - 1) % cases.length];
}

export function slot(state: Campaign) {
  return state.extended ? 45 : 30;
}

export function reserved(state: Campaign) {
  return scenario(state.watch).reserveBus && state.elapsed < 8;
}

export function briefing(state: Campaign) {
  if (state.outcome) return state.outcome.summary;
  const traffic = state.elapsed >= slot(state)
    ? "Sable missed its slot and awaits clearance for the next orbit."
    : `Survey ship Sable needs a route before 08:${slot(state)} or it must wait another orbit.`;
  return `${scenario(state.watch).opening} ${traffic}`;
}

export const breakfast = "Over breakfast, Imani points out a moon tracing a thin shadow on the rings. “An eclipse every breakfast. I’ll miss this orbit.”";

export function crew(state: Campaign, analysis: Analysis) {
  let advice = "Compare Kepler’s range trace with a passive optical track. If the probe moved, both should see it.";
  if (state.archive.length) {
    advice = "Our last report is in the library. A familiar reading could have a different cause. Start with a fresh optical track.";
  }
  if (analysis.optical) {
    advice = analysis.supported
      ? `${analysis.supported.label} fits the observations so far. ${analysis.precise ? "We can publish our results with a safe route." : "Collect a longer active trace before publishing."}`
      : "The probe looks steady. Try isolating the receiver or changing bearing before ranging it again.";
  }
  if (analysis.supported?.id === "coupling" && analysis.precise) {
    advice = analysis.structured
      ? "The relay and probe respond in a pattern tied to geometry. We can request contact review."
      : "Map the field. Range the relay, and compare one target from both bearings with the same reference.";
  }
  let engineer = reserved(state)
    ? "Cold storage needs the independent bus until 08:08. We can reposition now or send a scout."
    : "The optical camera has its own clock. Switch active ranging to an independent supply to test the shared clock.";
  if (state.isolated) engineer = "The independent receiver draws another 12 kW. Try an active track here, then compare off axis.";
  if (state.heat > 60) engineer = "The receiver is hot. Flush the loop before measuring to halve the uncertainty.";
  if (state.outcome) {
    advice = state.outcome.finding;
    engineer = "The receiver is back with the duty crew. Meet me by the lounge window when you’re ready.";
  }
  return [
    { name: "Imani Vale", role: "Survey analyst", advice },
    { name: "Tomas Reed", role: "Chief engineer", advice: engineer },
  ];
}

const findings: Record<Hypothesis["id"], string> = {
  motion: "Both instruments registered probe motion. Check the maintenance thrusters before restoring traffic.",
  clock: "The shared timing path introduced a false position. Use independent clocks until the faulty link is located.",
  saturation: "Traffic overloaded active ranging on the approach line. Move off axis until the source is identified.",
  coupling: "The active field couples to the reference path. Keep ranging silent near the relay. Its origin remains unknown.",
};

interface Recommendation extends Option {
  result: string;
  conversation: string;
}

export function recommendations(analysis: Analysis): Recommendation[] {
  const options: Recommendation[] = [
    {
      id: "guide", label: "Guide by optics", cost: "Passive route",
      detail: "Pause active ranging and escort Sable on an optical track.",
      blocked: analysis.optical ? null : "Verify the probe with a passive optical track first.",
      result: "Kepler switches off the emitters. Sable follows the optical beacons safely past the probe.",
      conversation: "Tomas sets down a cup of tea. “Did you see Sable flash her running lights? That was her pilot thanking us.”",
    },
    {
      id: "publish", label: "Publish the diagnosis", cost: "Research record",
      detail: "File a reference dataset and give Kepler a tested traffic procedure.",
      blocked: !analysis.supported ? "Establish a supported explanation first."
        : !analysis.precise ? "Record a 6 min active test on the relay, off axis or with isolation." : null,
      result: "Kepler adopts your procedure. Sable clears the approach and your traces enter the Accord library.",
      conversation: "Tomas brings two mugs to the window. “Our calibration notes are already in the pilot handbook. They kept your plots.”",
    },
    {
      id: "refer", label: "Refer to specialists", cost: "Traffic hold",
      detail: "Send the record to Survey and Contact. Kepler will hold the route for review.",
      blocked: null,
      result: "The regional team accepts your record. Sable waits in a safe berth while specialists investigate.",
      conversation: "Tomas slides you a bowl of noodles. “The next watch won’t have to start cold. I sent them the raw traces too.”",
    },
    {
      id: "withdraw", label: "Withdraw Meridian", cost: "Route closed",
      detail: "Leave the corridor and advise Kepler to divert traffic.",
      blocked: null,
      result: "Meridian backs away. Kepler closes the lane and Sable takes the long route around Caelus.",
      conversation: "Tomas watches Sable’s running lights recede. “The long way round gives them a view of the rings. I hope they get a quiet passage.”",
    },
  ];
  if (analysis.structured) {
    options.unshift({
      id: "signal", label: "Flag a structured response", cost: "Contact review",
      detail: "Preserve the geometry study for contact specialists and keep the relay quiet.",
      blocked: null,
      result: "Kepler opens an optical route. Survey and Contact marks the relay for a passive listening watch.",
      conversation: "Tomas sketches the two bearings in spilled sugar. “If someone meant us to see that, I wonder how long they’ve waited for a reply.”",
    });
  }
  return options;
}

export function report(state: Campaign, analysis: Analysis, choice: Recommendation): Report {
  const missed = state.elapsed >= slot(state) ? "Sable loses one orbit awaiting the next slot. " : "";
  const finding = analysis.supported
    ? findings[analysis.supported.id]
    : analysis.optical
      ? "Optical tracking confirms a stationary probe. The active discrepancy remains unresolved."
      : "Kepler reported a split position. Actual probe motion remains unverified.";
  return {
    watch: state.watch, title: choice.label,
    summary: missed + choice.result, finding, conversation: choice.conversation,
    evidence: state.evidence, note: state.note,
  };
}
