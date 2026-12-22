import { useCallback, useEffect, useRef, useState } from "react";
import { locationReport } from "../flight/physics";
import { answerComputer, type Reply } from "../game/computer";
import { Icon } from "./Icon";
import { useGame } from "./navigation";
import "./computer.css";

const links = {
  directory: "Open deck directory", briefing: "View briefing", scan: "Open Science", evidence: "Open evidence",
  hypotheses: "Review hypotheses", receiver: "Open Engineering", operations: "Open Operations",
  tactical: "Open Tactical", command: "Open Command", guide: "Read manual",
  log: "Open watch log", library: "Visit library", lounge: "Visit lounge",
};

interface Listener {
  lang: string;
  start(): void;
  abort(): void;
  onend(): void;
  onerror(event: SpeechRecognitionErrorEvent): void;
  onresult(event: SpeechRecognitionEvent): void;
}
const speech = window as Window & {
  SpeechRecognition?: new () => Listener;
  webkitSpeechRecognition?: new () => Listener;
};
const Recognition = speech.SpeechRecognition ?? speech.webkitSpeechRecognition;
const canSpeak = !!window.speechSynthesis && !!window.SpeechSynthesisUtterance;

interface ComputerProps {
  onClose(): void;
  onSpeaking(active: boolean): void;
  suspended: boolean;
}

function useVoice({ suspended, onSpeaking }: ComputerProps) {
  const [voice, setVoice] = useState(false);
  const [notice, setNotice] = useState("");
  const [mic, setMic] = useState<"off" | "confirm" | "listening">("off");
  const input = useRef<Listener | null>(null);
  const output = useRef<SpeechSynthesisUtterance | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const signal = useRef(onSpeaking);
  useEffect(() => { signal.current = onSpeaking; }, [onSpeaking]);

  const stop = useCallback(() => {
    clearTimeout(timer.current);
    signal.current(false);
    if (output.current) {
      output.current = null;
      speechSynthesis.cancel();
    }
    const active = input.current;
    input.current = null;
    active?.abort();
    setMic("off");
    setNotice("");
  }, []);

  useEffect(() => {
    if (suspended) stop();
    // End capture immediately, even if the browser freezes the hidden page.
    function visibility() { if (document.hidden) stop(); }
    document.addEventListener("visibilitychange", visibility);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      stop();
    };
  }, [suspended, stop]);

  function respond(text: string, aloud = voice) {
    stop();
    if (suspended || document.hidden) return;
    signal.current(true);
    if (!aloud) {
      // The bridge focus still answers with a short light pulse in silent mode.
      timer.current = window.setTimeout(() => signal.current(false), 1300);
      return;
    }
    const failure = () => {
      stop();
      setVoice(false);
      setNotice("Voice playback unavailable. You can still read my replies.");
    };
    try {
      const line = new SpeechSynthesisUtterance(text.replaceAll(" · ", ", ").replaceAll("±", "plus or minus "));
      output.current = line;
      line.lang = "en-US";
      line.voice = speechSynthesis.getVoices?.().find(v => v.localService && v.lang === line.lang) ?? null;
      line.rate = 0.96;
      line.onend = () => {
        if (output.current !== line) return;
        output.current = null;
        signal.current(false);
      };
      line.onerror = () => { if (output.current === line) failure(); };
      speechSynthesis.speak(line);
    } catch { failure(); }
  }

  function listen(ask: (text: string) => void) {
    stop();
    if (!Recognition || suspended || document.hidden) return;
    const failure = () => {
      stop();
      setNotice("I couldn’t hear you. Check microphone access or type your question.");
    };
    try {
      const listener = input.current = new Recognition();
      listener.lang = "en-US";
      listener.onresult = event => {
        if (input.current !== listener) return;
        const text = event.results[0]?.[0]?.transcript.trim();
        if (text) ask(text);
        else failure();
      };
      listener.onerror = listener.onend = () => { if (input.current === listener) failure(); };
      setMic("listening");
      timer.current = window.setTimeout(failure, 20000);
      listener.start();
    } catch { failure(); }
  }

  return { mic, notice, voice, respond, stop, listen,
    confirm() { stop(); setMic("confirm"); },
    toggle(text: string) {
      setVoice(!voice);
      if (voice) stop();
      else respond(text, true);
    },
  };
}

type Exchange = { id: number; question?: string; answer: Reply };

export function Computer(props: ComputerProps) {
  const { view, go, travel } = useGame();
  const audio = useVoice(props);
  const [draft, setDraft] = useState("");
  const [history, setHistory] = useState<Exchange[]>([{
    id: 0, answer: { text: view.outcome
      ? "Welcome back, Officer. Your report is in the library. Shall I bring up the findings?"
      : "I’m here, Officer. I can check the instruments, brief you on the watch or help you find your way aboard." },
  }]);
  const log = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const latest = history.at(-1)!.answer;
  const prompts = [
    view.outcome ? "Debrief" : "What’s next?",
    "Latest reading", "Receiver heat", "Where’s the lift?", "Who are you?",
  ];

  useEffect(() => {
    if (matchMedia("(pointer: fine)").matches) field.current?.focus({ preventScroll: true });
    const transcript = log.current!;
    const observer = new ResizeObserver(() => { transcript.scrollTop = transcript.scrollHeight; });
    observer.observe(transcript);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const transcript = log.current!;
    transcript.scrollTop = transcript.scrollHeight;
  }, [history, audio.mic, audio.notice]);

  function ask(raw: string) {
    const question = raw.trim().slice(0, 240);
    if (!question || props.suspended || document.hidden) return;
    const answer = answerComputer(view, question, locationReport(travel.flight));
    setHistory(old => [...old.slice(-11), { id: old.at(-1)!.id + 1, question, answer }]);
    setDraft("");
    audio.respond(answer.text);
  }

  return <div className="ship-computer" onKeyDown={e => e.stopPropagation()}>
    <div className="computer-header">
      <div className="computer-id">
        <div className="eyebrow">Ship computer</div>
        <h2>Meridian</h2>
      </div>
      {canSpeak && <button aria-pressed={audio.voice} aria-label="Read replies aloud"
        title={audio.voice ? "Mute spoken replies" : "Read replies aloud"}
        disabled={props.suspended} onClick={() => audio.toggle(latest.text)}>
        <Icon name={audio.voice ? "sound" : "mute"} />
      </button>}
      <button aria-label="Close computer" title="Close computer" onClick={props.onClose}><Icon name="close" /></button>
    </div>

    <div className="computer-log" ref={log} role="log" aria-label="Conversation with Meridian" tabIndex={0}>
      {history.map(({ id, question, answer }) => {
        const target = answer.station;
        return <div key={id} className="computer-exchange">
          {question && <p className="question">{question}</p>}
          <div className="computer-answer">
            <Icon name="signal" />
            <div>
              <p>{answer.text}</p>
              {target && (!travel.graphics || target === "directory") && <button onClick={() => {
                props.onClose();
                if (target === "directory") travel.show("directory");
                else go(target);
              }}>
                {links[target]} <Icon name="arrow" />
              </button>}
            </div>
          </div>
        </div>;
      })}
    </div>

    {audio.notice && <p className="computer-note" role="status">{audio.notice}</p>}
    {audio.mic === "off" ? <div className="computer-questions" aria-label="Suggested questions">
      {prompts.map(prompt => <button key={prompt} onClick={() => ask(prompt)}>{prompt}</button>)}
    </div> : <div className="computer-mic">
      {audio.mic === "confirm" ? <>
        <p>Your browser may send audio to its speech service. I’ll listen for one question.</p>
        <button onClick={() => audio.listen(ask)}>Start microphone</button>
      </> : <p role="status">Listening for your question…</p>}
      <button onClick={audio.stop}>Cancel</button>
    </div>}
    <form className="computer-compose" onSubmit={event => { event.preventDefault(); ask(draft); }}>
      <input ref={field} aria-label="Ask Meridian" placeholder="Ask Meridian…" type="text"
        autoComplete="off" enterKeyHint="send" maxLength={240} value={draft}
        disabled={props.suspended} onChange={e => setDraft(e.target.value)} />
      {Recognition && <button type="button" title="Ask by voice" aria-label="Ask by voice"
        onClick={audio.confirm} disabled={props.suspended || audio.mic !== "off"}>
        <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="9" y="2" width="6" height="13" rx="3" />
          <path d="M5 10v1a7 7 0 0 0 14 0v-1m-7 8v4m-3 0h6" />
        </svg>
      </button>}
      <button className="send-question" type="submit" aria-label="Send question" disabled={!draft.trim() || props.suspended}>
        <Icon name="arrow" />
      </button>
    </form>
  </div>;
}
