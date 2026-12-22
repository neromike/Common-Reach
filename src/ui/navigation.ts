import { createContext, useContext } from "react";
import type { Travel } from "./useTravel";
import type { Command, View } from "../game";

export const decks = {
  bridge: { label: "Bridge", tabs: { bridge: "Bridge" } },
  science: { label: "Science", tabs: { scan: "Sensors", evidence: "Evidence", hypotheses: "Hypotheses" } },
  engineering: { label: "Engineering", tabs: { receiver: "Receiver", operations: "Operations" } },
  terminal: { label: "Terminal", tabs: { briefing: "Briefing", log: "Watch log", library: "Library", guide: "Manual", lounge: "Lounge" } },
  command: { label: "Command", tabs: { command: "Decision" } },
  tactical: { label: "Tactical", tabs: { tactical: "Tactical" } },
} as const;

export type Deck = keyof typeof decks;
export type Page = { [K in Deck]: keyof (typeof decks)[K]["tabs"] }[Deck];
export const deckList = Object.keys(decks) as Deck[];
export const deckOf = (page: Page) => deckList.find(key => page in decks[key].tabs)!;
export const number = (n: number) => String(n).padStart(2, "0");

interface Console {
  view: View;
  travel: Travel;
  page: Page;
  go(page: Page): void;
  openSurvey(): void;
  send(command: Command): Promise<boolean>;
  pending: boolean;
}

const Game = createContext<Console | null>(null);
export const GameProvider = Game.Provider;
export function useGame() {
  const value = useContext(Game);
  if (!value) throw new Error("Missing game session");
  return value;
}
