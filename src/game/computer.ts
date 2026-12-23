import type { View } from "./types";

// Meridian can point an officer to an instrument, but never issues orders.
// The only source of answers is the same public view the officer can inspect.
type Station = "directory" | "briefing" | "scan" | "evidence" | "hypotheses" | "receiver"
  | "operations" | "tactical" | "command" | "guide" | "log" | "library" | "lounge";

export interface Reply {
  text: string;
  station?: Station;
}

function nextStep(view: View): Reply {
  if (view.outcome) return { text: view.outcome.summary + " " + view.objective, station: "command" };
  const optical = view.evidence.some(e => e.mode === "passive" && e.target === "probe");
  const canPublish = view.decisions.some(d => d.id === "publish" && !d.blocked);
  if (!optical) return { text: view.objective + " Light gives us a second way to check the range reading.", station: "scan" };
  if (canPublish) return { text: view.objective + " We have enough evidence to publish a diagnosis.", station: "command" };
  if (view.heat > 60) return { text: "I’d cool the receiver first. Its heat is doubling our uncertainty. " + view.objective, station: "receiver" };
  if (!view.isolated && !view.offset) {
    const blocked = view.actions.find(a => a.id === "isolate")?.blocked;
    return blocked
      ? { text: blocked + " We can change our bearing or send the scout in the meantime.", station: "operations" }
      : { text: view.objective + " Engineering can put the receiver on an independent clock.", station: "receiver" };
  }
  return { text: view.objective + " We’re already set up for that test.", station: "scan" };
}

function traffic(view: View): Reply {
  if (view.outcome) return { text: view.outcome.summary, station: "command" };
  const { remaining, slot } = view.departure;
  if (!remaining) return { text: "Sable missed the " + slot + " slot. The pilot is waiting one orbit for clearance.", station: "tactical" };
  const delay = view.actions.find(a => a.id === "delay")!;
  return {
    text: `It’s ${view.time}. Sable has ${remaining} minute${remaining === 1 ? "" : "s"} until the ${slot} slot. ` +
      (delay.blocked ?? "Operations can request fifteen extra minutes."),
    station: "tactical",
  };
}

function analysis(view: View, question: string): Reply {
  const supported = view.hypotheses.find(h => h.status === "Supported");
  const named = view.hypotheses.find(h => question.includes(h.id));
  const selected = view.hypotheses.find(h => h.id === view.hypothesis);
  const theory = named ?? (question.includes("my ") ? selected : supported ?? selected);
  if (!theory) return { text: "I can’t separate the remaining explanations yet. " + view.crew[0].advice, station: "hypotheses" };
  const assessment = {
    Tentative: "remains a possibility",
    Supported: "fits our readings",
    Contradicted: "conflicts with our readings",
  };
  return { text: `${theory.label} ${assessment[theory.status]}. ${theory.prediction}`, station: "hypotheses" };
}

export function answerComputer(view: View, input: string, location?: string): Reply {
  const q = input.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const latest = view.evidence.at(-1)!;
  if (/\b(navigation|helm|pilot|thrusters?|jump drive|star chart|plot a course)\b/.test(q)) {
    return { text: "Navigation is the middle console in the forward row. Press N on the bridge to find the console, or sit in the chair. Choose a destination on the star chart or use the manual helm.", station: "directory" };
  }
  if (/\b(captain|captains|office|ready room|study)\b/.test(q)) {
    return { text: "The captain’s room is to starboard on Deck 01. From the bridge entrance press B to face the doors and walk forward. The desk opens Command, and the archive holds our research library.", station: "directory" };
  }
  if (/\b(turbolift|lift|elevator|decks?|directory|ship map|find the lounge|get to the lounge|where( is|s) the lounge)\b/.test(q)) {
    return { text: "Press L to face the turbolift. Walk inside and tap a floor button or press 1–4. The bridge is on Deck 01, engineering on 02, your quarters on 03 and the lounge on Deck 04. M opens the directory from anywhere.", station: "directory" };
  }
  if (/\b(quarters|my room|cabin|bedroom|lighting|my messages)\b/.test(q)) {
    return { text: "Walk to the end of the hall on Deck 03. Your door opens automatically. You can store personal effects in either wardrobe or the dresser.", station: "directory" };
  }
  if (/\b(workroom|workshop|where( is|s) engineering|scout bay)\b/.test(q)) {
    return { text: "The engineering workroom is on Deck 02. The receiver is straight ahead as you leave the lift. The field manual is on the left and the scout bay on the right.", station: "directory" };
  }
  if (/\b(configure|reassign|customize|work ?stations?|consoles?|change stations?)\b/.test(q)) {
    return { text: "Each of the four consoles can do a different job. Use the settings icon beside its label, or stand nearby and press F to choose a station." };
  }
  if (/\b(controls?|walk|move around|keyboard|shortcuts?|look around)\b/.test(q)) {
    return { text: "Walk with WASD or the touch pad. Drag or use the arrow keys to look. Hold Shift to run. Click or press Enter to use a station. E examines an object, R recenters your view, and C calls me." };
  }
  if (/\b(last watch|previous|library|archive|past watches)\b/.test(q)) {
    const last = view.outcome && /\b(library|archive)\b/.test(q) ? view.outcome : view.archive.at(-1);
    return { text: last ? `On watch ${last.watch} we recorded this finding. ${last.finding}` : "This is our first watch together. I’ll keep your report in the library.", station: "library" };
  }
  if (/\b(watch log|last event|what did we do|what happened last)\b/.test(q)) {
    const event = view.events.at(-1)!;
    return { text: `The last entry was at ${event.time}. ${event.text}`, station: "log" };
  }
  if (/\b(heat|hot|cool|cooling|coolant|overheat|temperature|thermal)\b/.test(q)) {
    const flush = view.actions.find(a => a.id === "cool")!;
    const status = view.heat > 60 ? "Measurement uncertainty is doubled." : "That’s within the normal range.";
    const advice = view.outcome || flush.blocked ? "" : " A coolant flush costs five minutes.";
    return { text: `Receiver heat is ${view.heat}%. ${status}${advice}`, station: "receiver" };
  }
  if (/\b(hypothes\w*|theor\w*|explanation|cause[ds]?|diagnosis|evidence supports?|coupling|saturation|clock fault|probe motion)\b/.test(q)) return analysis(view, q);
  if (/\b(sable|traffic|tactical|departure|delay|slot|deadline|threats?|risks?|how long|time (is )?left|time do (we|i) have)\b/.test(q)) return traffic(view);
  if (/\b(time|hour)\b/.test(q)) return { text: `Ship time is ${view.time}. Our conversation costs no watch time.`, station: "log" };
  if (/\b(next|objective|suggest|recommend|advice|should i|should we|what do i do|what now|investigate|where (do i|to) start)\b/.test(q)) return nextStep(view);
  if (/\b(compare|readings?|trace\w*|evidence|measurements?|results?|latest|last scan|data|what did we find)\b/.test(q)) {
    return { text: `At ${latest.time} I logged a ${latest.target} reading from ${latest.source}. ${latest.summary} Uncertainty is ±${latest.uncertainty} m.`, station: "evidence" };
  }
  if (/\b(imani|vale|tomas|reed|crew|analyst|engineer|officers)\b/.test(q)) {
    const officer = view.crew[/\b(tomas|reed|engineer)\b/.test(q) ? 1 : 0];
    return { text: `${officer.name}, our ${officer.role.toLowerCase()}, sent me this. “${officer.advice}”`, station: "briefing" };
  }
  if (/\b(isolate\w*|isolation|reference|independent|power|clock|receiver|engineering)\b/.test(q)) {
    const current = view.isolated ? "independent" : "shared";
    const active = view.scans.find(p => p.mode === "active")!;
    const isolation = view.actions.find(a => a.id === "isolate")!;
    return { text: `The receiver is on the ${current} clock. Active ranging draws ${active.power} kW. ` +
      (view.outcome ? "This watch has ended." : isolation.blocked ?? isolation.detail), station: "receiver" };
  }
  if (/\b(reposition|bearing|angle|axis|heading|operations|scout|drone|relay|station logs)\b/.test(q)) {
    const bearing = view.offset ? "30° off the approach axis" : "on the approach axis";
    return { text: `We’re ${bearing}. Operations handles changes of bearing, relay logs and scout deployments.`, station: "operations" };
  }
  if (/\b(command|decision|withdraw\w*|publish\w*|clearance|escort|safe\w*|report|debrief)\b/.test(q)) {
    const publish = view.decisions.find(d => d.id === "publish")!;
    return { text: view.outcome?.finding ?? ((publish.blocked ?? "You can publish the diagnosis.") +
      " Referral and withdrawal are always available."), station: "command" };
  }
  if (/\b(scan\w*|optical|optics|science|sensor\w*|passive|active|ranging|pulse|uncertainty)\b/.test(q)) {
    return { text: "Passive optics track light. Active ranging sends a pulse that may disturb what we’re measuring. A six-minute scan gives four times finer precision than a quick scan.", station: "scan" };
  }
  if (/\b(mission|briefing|kepler|probe|watch|task|assignment|status|situation|happening|going on)\b/.test(q)) return { text: view.briefing, station: "briefing" };
  if (/\b(breakfast|lounge|food|eat|coffee|tea|quiet|rest|galley|hungry|relax)\b/.test(q)) {
    return { text: view.outcome ? "Tomas saved you a seat by the window." : view.lounge ?? "I can always tell when the toast is ready. Half the crew goes quiet at once. Imani often stops by the window in the lounge.", station: "lounge" };
  }
  if (/\b(where are we|where am i|coordinates|location|orbit|planet|caelus|rings|outside|view|window|moon)\b/.test(q)) {
    return { text: location ?? "We’re near Kepler Station in the Helion system.", station: "lounge" };
  }
  if (/\b(where are you|find you|call you|orbs?|glow|astrolabe)\b/.test(q)) {
    return { text: "Look to the left of the Science desk on the port side. When I speak, you’ll see the rings above the pedestal light up. Press C to call me." };
  }
  if (/\b(bridge|tour|show me around|where can i go|what is this place)\b/.test(q)) {
    return { text: "Four configurable workstations flank the helm and lift. My projection is to port of the forward row. Press B to face the captain’s room to starboard. Take the turbolift to visit the other decks. M shows you where to find things.", station: "directory" };
  }
  if (/\b(who am i|my job|my role)\b/.test(q)) {
    return { text: "You’re the officer on watch aboard Meridian. I can bring you the evidence. You decide what to tell Kepler.", station: "briefing" };
  }
  if (/\b(ship|who are you|who is meridian|your name|about (meridian|you(rself)?)|what are you|how are you|alive|feel|favorite)\b/.test(q) || q === "meridian") {
    return { text: "I’m Meridian, the ship’s computer. I hear the hull warming in sunlight through a hundred little sensors. I think that’s my favorite part of this orbit." };
  }
  if (/\b(hello|hey|hi|good morning|thank\w*|goodbye)\b/.test(q)) return { text: "I’m here, Officer. Even between watches." };
  return { text: "I can read our instruments, help plan the next test or give directions around the bridge. Try “How much time do we have?” or “Where’s the lift?”", station: "guide" };
}
