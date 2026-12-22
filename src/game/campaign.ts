import { breakfast, briefing, crew, recommendations, report, reserved, scenario, slot } from "./encounter";
import { measure, scanPlans } from "./instruments";
import { analyze } from "./knowledge";
import type { Action, Campaign, Command, Evidence, Option, Report, View } from "./types";

const start = "08:00";
export const noteLimit = 1500;

function clock(minutes: number) {
  const hours = (8 + Math.floor(minutes / 60)) % 24;
  return [hours, minutes % 60].map(value => String(value).padStart(2, "0")).join(":");
}

const baseline = {
  mode: "active", target: "probe", isolated: false, offset: false, duration: 2,
} as const;

function startWatch(archive: Report[]): Campaign {
  const watch = archive.length + 1;
  const state: Campaign = {
    watch, cause: scenario(watch).cause,
    elapsed: 0, heat: 18, isolated: false, offset: false, extended: false, breakfast: false,
    evidence: [], events: [{ time: start, text: "Kepler Station sent a disputed probe track." }],
    note: "", hypothesis: null, archive, outcome: null,
  };
  state.evidence.push(measure(state, start, { ...baseline, origin: "station" }));
  return state;
}

export function createCampaign(): Campaign {
  return startWatch([]);
}

interface Procedure extends Action {
  minutes: number;
}

function procedures(state: Campaign): Procedure[] {
  const performed = (origin: Evidence["origin"]) => state.evidence.some(e => e.origin === origin);
  return [
    {
      category: "engineering", id: "isolate",
      label: state.isolated ? "Restore shared bus" : "Isolate receiver",
      detail: state.isolated ? "Reconnect the ship’s clock and save 12 kW during active tests."
        : "Use an independent clock and supply for active ranging. Adds 12 kW under load.",
      minutes: 2, cost: "2 min",
      blocked: reserved(state) ? "Cold storage holds the independent supply until 08:08." : null,
    },
    {
      category: "engineering", id: "cool", label: "Flush coolant",
      detail: "Cool the receiver. Above 60% heat, uncertainty doubles.",
      minutes: 5, cost: `5 min · −${Math.min(state.heat, 40)}% heat`,
      blocked: state.heat ? null : "The receiver is cold.",
    },
    {
      category: "operations", id: "reposition",
      label: state.offset ? "Return to approach" : "Move off axis",
      detail: state.offset ? "Return to Kepler’s original sightline." : "Ask helm to shift 30° away from the traffic lane.",
      minutes: 6, cost: "6 min", blocked: null,
    },
    {
      category: "operations", id: "logs", label: "Request station logs",
      detail: "Retrieve the relay’s active range trace from Kepler’s shared receiver.",
      minutes: 3, cost: "3 min", blocked: performed("logs") ? "Logs received." : null,
    },
    {
      category: "operations", id: "drone", label: "Deploy scout",
      detail: "Send an unoccupied drone to range the probe on axis with an independent reference.",
      minutes: 8, cost: "8 min · 1 scout", blocked: performed("drone") ? "The scout is recharging." : null,
    },
    {
      category: "operations", id: "delay", label: "Request a delay",
      detail: "Ask Sable to extend the traffic window by 15 minutes.",
      minutes: 1, cost: "1 min",
      blocked: state.extended ? "Extension granted." : state.elapsed >= slot(state) ? "The window has closed."
        : !scenario(state.watch).canDelay ? "Sable cannot extend this berth reservation." : null,
    },
    {
      category: "operations", id: "breakfast", label: "Breakfast with Imani",
      detail: "Watch the rings from the galley while the receiver cools.",
      minutes: 5, cost: "5 min", blocked: state.breakfast ? "Imani has returned to duty." : null,
    },
  ];
}

export function project(state: Campaign): View {
  const analysis = analyze(state.evidence);
  const untilDeparture = slot(state) - state.elapsed;
  function preview<T extends Option>(option: T, minutes: number) {
    if (option.blocked || option.id === "delay" || untilDeparture <= 0 || minutes < untilDeparture) return option;
    return { ...option, detail: `${option.detail} Sable will miss its slot and wait one orbit.` };
  }
  const { watch, heat, isolated, offset, evidence, hypothesis, note, events, outcome, archive } = state;
  return {
    watch, time: clock(state.elapsed), title: scenario(watch).title,
    departure: { slot: clock(slot(state)), remaining: Math.max(0, untilDeparture) },
    briefing: briefing(state), objective: outcome ? "Review the debrief or start another watch." : analysis.objective,
    heat, isolated, offset,
    scans: scanPlans(state).map(scan => preview(scan, scan.duration)),
    actions: procedures(state).map(({ minutes, ...option }) => preview(option, minutes)),
    decisions: recommendations(analysis).map(({ result, conversation, ...option }) => option),
    evidence, hypotheses: analysis.hypotheses, hypothesis, note,
    crew: crew(state, analysis), lounge: state.breakfast ? breakfast : null, events, outcome, archive,
  };
}

function requireOption<T extends Option>(options: T[], id: string): T {
  const choice = options.find(item => item.id === id);
  if (!choice) throw new Error("Unknown or unavailable operation.");
  if (choice.blocked) throw new Error(choice.blocked);
  return choice;
}

function log(state: Campaign, text: string) {
  state.events.push({ time: clock(state.elapsed), text });
}

// Advance exactly one operation. No wall time passes between commands.
function advance(state: Campaign, minutes: number, heat = -minutes) {
  const before = state.elapsed;
  const releasing = reserved(state);
  state.elapsed += minutes;
  state.heat = Math.max(0, state.heat + heat);
  if (releasing && !reserved(state)) {
    state.events.push({ time: "08:08", text: "Cold storage released the independent supply." });
  }
  if (before < slot(state) && state.elapsed >= slot(state)) {
    state.events.push({ time: clock(slot(state)), text: "Sable’s departure window closed. The pilot will wait one orbit." });
  }
}

function operate(state: Campaign, choice: Procedure) {
  if (choice.id === "delay") state.extended = true;
  advance(state, choice.minutes, choice.id === "cool" ? -40 : undefined);
  const time = clock(state.elapsed);
  switch (choice.id) {
    case "isolate":
      state.isolated = !state.isolated;
      return log(state, state.isolated ? "Independent receiver online." : "Shared reference restored.");
    case "cool":
      return log(state, `Receiver cooled to ${state.heat}%.`);
    case "reposition":
      state.offset = !state.offset;
      return log(state, state.offset ? "Helm shifted 30° off axis." : "Returned to the approach line.");
    case "logs":
      state.evidence.push(measure(state, time, { ...baseline, origin: "logs", target: "relay" }));
      return log(state, "Kepler’s archived relay trace is ready to compare.");
    case "drone":
      state.evidence.push(measure(state, time, { ...baseline, origin: "drone", isolated: true, duration: 6 }));
      return log(state, "Scout recovered. Its independent range trace is ready.");
    case "delay":
      return log(state, "Sable negotiated a new departure slot at 08:45.");
    case "breakfast":
      state.breakfast = true;
      return log(state, breakfast);
  }
}

/** Commands are atomic. Unchanged history is shared, appended collections are copied. */
export function applyCommand(current: Campaign, command: Command): Campaign {
  if (command.type === "next") {
    if (!current.outcome) throw new Error("Send a recommendation before leaving this watch.");
    return startWatch([...current.archive, current.outcome]);
  }
  if (current.outcome) throw new Error("This watch has already ended.");
  const state = { ...current, events: [...current.events], evidence: [...current.evidence] };
  switch (command.type) {
    case "note":
      if (typeof command.text !== "string" || command.text.length > noteLimit)
        throw new Error(`Notes are limited to ${noteLimit} characters.`);
      state.note = command.text;
      break;
    case "hypothesis": {
      const selected = analyze(state.evidence).hypotheses.find(h => h.id === command.id);
      if (!selected && command.id !== null) throw new Error("Unknown hypothesis.");
      state.hypothesis = command.id;
      log(state, selected ? `Working hypothesis · ${selected.label}` : "Cleared working hypothesis.");
      break;
    }
    case "scan": {
      const { mode, target, duration, heat } = requireOption(scanPlans(state), command.id);
      advance(state, duration, heat);
      const reading = measure(current, clock(state.elapsed), {
        mode, target, duration, origin: "ship",
        isolated: mode === "active" && state.isolated, offset: state.offset,
      });
      state.evidence.push(reading);
      log(state, `${reading.title} · ${duration} min · ${state.heat}% heat`);
      break;
    }
    case "action":
      operate(state, requireOption(procedures(state), command.id));
      break;
    case "decide": {
      const analysis = analyze(state.evidence);
      const choice = requireOption(recommendations(analysis), command.id);
      state.outcome = report(state, analysis, choice);
      log(state, choice.label);
      break;
    }
    default:
      throw new Error("Unknown command.");
  }
  return state;
}
