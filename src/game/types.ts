export type Command =
  | { type: "scan" | "action" | "decide"; id: string }
  | { type: "hypothesis"; id: string | null }
  | { type: "note"; text: string }
  | { type: "next" };

export interface Option {
  id: string;
  label: string;
  detail: string;
  cost: string;
  /** null when available, otherwise the reason this option is unavailable. */
  blocked: string | null;
}

export interface Action extends Option {
  category: "engineering" | "operations";
}

export interface ScanPlan extends Option {
  mode: "passive" | "active";
  target: "probe" | "relay";
  duration: 2 | 6;
  power: number; // kW
  heat: number; // net change in reservoir percentage points
}

export interface Setup {
  mode: ScanPlan["mode"];
  target: ScanPlan["target"];
  isolated: boolean;
  offset: boolean;
}

export interface Evidence extends Setup {
  id: number;
  time: string;
  origin: "station" | "ship" | "logs" | "drone";
  duration: ScanPlan["duration"];
  source: string;
  title: string;
  summary: string;
  trace: number[]; // position residuals in metres relative to the chart
  uncertainty: number; // ± metres
}

export interface Hypothesis {
  id: Cause | "motion";
  label: string;
  prediction: string;
  status: "Tentative" | "Supported" | "Contradicted";
  evidence: number[]; // IDs of relevant observations
}

export interface Report {
  watch: number;
  title: string;
  summary: string;
  finding: string;
  conversation: string;
  evidence: Evidence[];
  note: string;
}

export interface View {
  watch: number;
  time: string;
  departure: { slot: string; remaining: number }; // Sable’s slot and whole minutes left
  title: string;
  briefing: string;
  objective: string;
  heat: number; // 0–100
  isolated: boolean;
  offset: boolean;
  scans: ScanPlan[];
  actions: Action[];
  decisions: Option[];
  evidence: Evidence[]; // oldest first
  hypotheses: Hypothesis[];
  hypothesis: string | null;
  note: string;
  crew: { name: string; role: string; advice: string }[];
  lounge: string | null;
  events: { time: string; text: string }[]; // oldest first
  outcome: Report | null;
  archive: Report[]; // prior watches
}

export type Cause = "coupling" | "clock" | "saturation";

/** One local watch. Elapsed time is in whole minutes from 08:00. */
export interface Campaign {
  watch: number;
  cause: Cause;
  elapsed: number;
  heat: number;
  isolated: boolean;
  offset: boolean;
  extended: boolean;
  breakfast: boolean;
  evidence: Evidence[];
  hypothesis: string | null;
  note: string;
  events: View["events"];
  outcome: Report | null;
  archive: Report[];
}
