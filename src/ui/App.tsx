import { useCallback, useEffect, useRef, useState } from "react";
import type { Snapshot } from "../session";
import { prepareOffline } from "../session/offline";
import { rooms } from "../bridge/room";
import { Directory } from "./Directory";
import { useTravel } from "./useTravel";
import { Bridge } from "./Bridge";
import { Icon } from "./Icon";
import { GameProvider, deckOf, decks, deckList, number, type Page } from "./navigation";
import { useCampaign } from "./useCampaign";
import { Science } from "./Science";
import { Engineering } from "./Engineering";
import { Terminal } from "./Terminal";
import { Command } from "./Command";
import { Tactical } from "./Tactical";
import { ComputerDialog } from "./ComputerDialog";
import { Pause, Sound } from "./Controls";

function graphicsPreference() {
  try { return localStorage.getItem("meridian.graphics") !== "off"; }
  catch { return true; }
}

export function App() {
  const session = useCampaign();
  const { snapshot, error } = session;
  if (!snapshot) return <div className="startup" role="status">
    <img src="./meridian.svg" alt="" />{error || "Connecting to Meridian…"}
    {error && <button onClick={() => location.reload()}>Reload</button>}
  </div>;
  return <Ship session={session} snapshot={snapshot} />;
}

function Ship({ session, snapshot }: { session: ReturnType<typeof useCampaign>; snapshot: Snapshot }) {
  const { view } = snapshot;
  const { commit, pending, hidden, error } = session;
  const [graphics, setGraphics] = useState(graphicsPreference);
  const [unavailable, setUnavailable] = useState(false);
  const [page, go] = useState<Page>(graphics ? "bridge" : "briefing");
  const [paused, pause] = useState(false);
  const [computer, setComputer] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [offline, setOffline] = useState(false);
  const [sound, setSound] = useState(false);
  const pane = useRef<HTMLElement>(null);
  const deck = deckOf(page);
  const walking = page === "bridge";
  const travel = useTravel(go, graphics);
  const current = rooms[travel.home.room];

  useEffect(() => {
    prepareOffline().then(setOffline).catch(() => setOffline(false));
  }, []);
  useEffect(() => {
    if (pane.current) {
      pane.current.scrollTop = 0;
      if (!walking) pane.current.focus({ preventScroll: true });
    }
  }, [page, view.watch, view.outcome?.watch]);

  const fallback = useCallback(() => {
    setUnavailable(true);
    setGraphics(false);
    go(current => current === "bridge" ? "briefing" : current);
  }, []);
  function toggleGraphics() {
    try { localStorage.setItem("meridian.graphics", graphics ? "off" : "on"); }
    catch { /* Session-only preference when storage is unavailable. */ }
    setGraphics(!graphics);
    setUnavailable(false);
    if (!graphics || walking) go(graphics ? "briefing" : "bridge");
  }
  function openSurvey() {
    // Keep a temporary campaign alive if browser storage is disabled.
    if (snapshot.savedAt === null) window.open("./survey.html", "_blank", "noopener");
    else location.assign("./survey.html");
  }

  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || paused || computer || document.querySelector("dialog[open]")) return;
      if (e.key === "Escape") {
        if (walking || !graphics) pause(true);
        else go("bridge");
        return;
      }
      if (e.target instanceof HTMLElement && e.target.closest("textarea, input, select")) return;
      if (e.code === "KeyM") {
        e.preventDefault();
        travel.show("directory");
        return;
      }
      if (e.code === "KeyC") {
        e.preventDefault();
        setComputer(true);
        return;
      }
      const destination = deckList[Number(e.key) - 1];
      if (destination && (graphics || destination !== "bridge")) {
        if (destination === "bridge") travel.visit("bridge");
        else go(Object.keys(decks[destination].tabs)[0] as Page);
      }
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, [walking, graphics, paused, computer, travel]);

  return <GameProvider value={{ view, page, go, travel, send: commit, pending, openSurvey }}>
    <div className={walking ? "ship walking" : "ship working"}>
      {graphics && <div hidden={!walking && !computer}>
        <Bridge active={(walking || computer) && !paused && !hidden && !travel.panel} onUnavailable={fallback}
          focused={computer} speaking={speaking} onComputer={() => setComputer(true)} />
      </div>}
      <header className="topbar" hidden={computer}>
        <div className="brand"><img src="./meridian.svg" alt="" />Common Reach</div>
        <button className="map-control" aria-label="Deck directory" title="Deck directory (M)" onClick={() => travel.show("directory")}>
          <Icon name="directory" /><span>Decks</span><span>{current.deck} · {current.name}</span>
        </button>
        <div className="ship-clock"><span>Watch {number(view.watch)}</span><Icon name="clock" />{view.time}</div>
        <button className="call-computer" aria-label="Ship computer" title="Talk to Meridian (C)" onClick={() => setComputer(true)}>
          <Icon name="computer" />
        </button>
        <Sound enabled={sound} onChange={setSound} active={!paused && !hidden} />
        <button className="pause" title="Pause and save" aria-label="Pause" onClick={() => pause(true)}>
          <Icon name="pause" />
        </button>
      </header>
      {(error || snapshot.warning || unavailable) && <div className="notice" role="alert">
        {error || snapshot.warning || "WebGL 2 is unavailable. All stations work in terminal mode."}
        {!snapshot.warning && <button aria-label="Dismiss" onClick={() => error ? session.dismiss() : setUnavailable(false)}><Icon name="close" /></button>}
      </div>}
      <main hidden={walking || computer} ref={pane} tabIndex={-1} aria-label={decks[deck].label}>
        <div className="workspace" key={view.watch}>
          <div className="heading">
            <h1><Icon name={deck} />{decks[deck].label}</h1>
            <div className="tabs">
              {Object.entries(decks[deck].tabs).length > 1 &&
                Object.entries(decks[deck].tabs).map(([id, label]) =>
                  <button key={id} aria-pressed={id === page} onClick={() => go(id as Page)}>
                    {label}{id === "evidence" && <small>{view.evidence.length}</small>}
                  </button>)}
            </div>
            {graphics && <button className="exit" onClick={() => go("bridge")} aria-label={"Back to " + current.name.toLowerCase()} title={"Back to " + current.name.toLowerCase() + " (Esc)"}><Icon name="close" /></button>}
          </div>
          <div hidden={deck !== "science"}><Science /></div>
          {deck === "engineering" && <Engineering />}
          {deck === "terminal" && <Terminal />}
          {deck === "tactical" && <Tactical />}
          {deck === "command" && <Command />}
        </div>
      </main>
      <nav hidden={computer} className="dock" aria-label="Stations">
        {deckList.map((key, i) => (key !== "bridge" || graphics) &&
          <button key={key} aria-current={deck === key && (!walking || travel.home.room === "bridge") ? "page" : undefined}
            title={decks[key].label + " (" + (i + 1) + ")"}
            onClick={() => key === "bridge" ? travel.visit("bridge") : go(Object.keys(decks[key].tabs)[0] as Page)}>
            <Icon name={key} /><span>{decks[key].label}</span>
          </button>)}
      </nav>
      {travel.panel && <Directory key={travel.panel} />}
      {computer && <ComputerDialog graphics={graphics} suspended={paused || hidden} speaking={speaking}
        onSpeaking={setSpeaking} onClose={() => { setComputer(false); setSpeaking(false); }} />}
      {paused && <Pause snapshot={snapshot} graphics={graphics} toggleGraphics={toggleGraphics}
        error={error} offline={offline} resume={() => pause(false)} save={() => commit()} />}
    </div>
  </GameProvider>;
}
