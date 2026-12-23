import { useEffect, useRef, useState } from "react";
import type { Snapshot } from "../session";
import { Icon } from "./Icon";
import { useGame } from "./navigation";

export function Sound({ enabled, active, onChange }: {
  enabled: boolean; active: boolean; onChange(value: boolean): void;
}) {
  const audio = useRef<AudioContext | null>(null);
  useEffect(() => () => { void audio.current?.close(); }, []);
  useEffect(() => {
    if (!audio.current) return;
    if (active && enabled) void audio.current.resume();
    else void audio.current.suspend();
  }, [enabled, active]);

  function toggle() {
    if (!audio.current) {
      const context = audio.current = new AudioContext();
      // Two quiet, slightly detuned machinery tones under a sustained fifth.
      for (const frequency of [65.4, 65.75, 98, 196.2]) {
        const osc = context.createOscillator();
        osc.frequency.value = frequency;
        const gain = context.createGain();
        gain.gain.value = frequency < 100 ? 0.035 : 0.007;
        osc.connect(gain).connect(context.destination);
        osc.start();
      }
    }
    onChange(!enabled);
  }
  if (!window.AudioContext) return null;
  return <button aria-label="Ship ambience" title="Ship ambience" aria-pressed={enabled} onClick={toggle}>
    <Icon name={enabled ? "sound" : "mute"} />
  </button>;
}

interface PauseProps {
  snapshot: Snapshot;
  graphics: boolean;
  toggleGraphics(): void;
  offline: boolean;
  error: string;
  save(): Promise<boolean>;
  resume(): void;
}

export function Pause({ snapshot, graphics, toggleGraphics, offline, error, save, resume }: PauseProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [saving, setSaving] = useState(false);
  const { view, openSurvey } = useGame();
  useEffect(() => { dialog.current?.showModal(); }, []);

  return <dialog ref={dialog} aria-label="Watch paused" onCancel={resume}>
    <div className="eyebrow">Meridian · {view.time}</div>
    <h2>Watch paused</h2>
    <p>{view.objective} Time advances only when you order an operation.</p>
    <div className="button-row">
      <button className="primary" onClick={resume}>Resume <Icon name="arrow" /></button>
      <button disabled={saving} onClick={async () => { setSaving(true); await save(); setSaving(false); }}>
        <Icon name="save" />{saving ? "Saving…" : "Save now"}</button>
    </div>
    <p role="status">{snapshot.savedAt
      ? "Saved on this device at " + new Date(snapshot.savedAt).toLocaleTimeString()
      : "No local save"} · {offline ? "Offline ready" : "Online build"}</p>
    {(error || snapshot.warning) && <p className="warning" role="alert">{error || snapshot.warning}</p>}
    <hr />
    <label className="switch"><input type="checkbox" checked={graphics} onChange={toggleGraphics} /> First-person bridge and ship</label>
    <p>{graphics
      ? "Walk with WASD or the touch pad. Hold Shift to run. Drag or use the arrows to look. Click to use equipment, sit or open storage. Aim the white dot and press E to examine, Enter to use or F to configure a console. The magnifier lists nearby objects. Use 1–8 or tap a slot for actions like placing a dish at a table while seated. B faces the captain’s door. R faces the windows."
      : "Use the station bar or keys 2–6 to change stations. C calls Meridian."}</p>
    {graphics && <p>On the bridge, press N to face Navigation or open the chart from the console or chair. Drag to pan and scroll or pinch to zoom. At the manual helm, release thrust to coast. Space brakes.</p>}
    <p>{graphics && "Press L to face the turbolift. Walk inside and tap a deck button or press 1–4. A crewmate can choose a destination too. "}M opens the directory. Esc closes a panel or pauses the watch.</p>
    {!graphics && <button className="link" onClick={openSurvey}><Icon name="survey" /> Orbital survey</button>}
  </dialog>;
}
