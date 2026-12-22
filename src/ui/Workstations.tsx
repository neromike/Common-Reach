import { useEffect, useRef, useState } from "react";
import { appList, applications, defaults, places, positions, type Assignments, type Place } from "../bridge/consoles";
import { Icon } from "./Icon";

const preference = "meridian.workstations";

function loadAssignments() {
  const result = { ...defaults };
  try {
    const saved = JSON.parse(localStorage.getItem(preference) ?? "null");
    for (const id of positions) if (appList.includes(saved?.[id])) result[id] = saved[id];
  } catch { /* Fall back to the ship layout if preferences can't be read. */ }
  return result;
}

export function useWorkstations() {
  const [assignments, setAssignments] = useState(loadAssignments);
  const [configuring, configure] = useState<Place | null>(null);
  function save(next: Assignments) {
    setAssignments(next);
    try { localStorage.setItem(preference, JSON.stringify(next)); }
    catch { /* Keep in memory for this session. */ }
    configure(null);
  }
  return { assignments, configuring, configure, save };
}

export function Workstations({ assignments, configuring, configure, save }: ReturnType<typeof useWorkstations>) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  if (!configuring) return null;
  return <dialog ref={dialog} className="configure" aria-label="Configure workstation" onCancel={() => configure(null)}>
    <div className="eyebrow">Bridge · Workstations
      <button aria-label="Close configuration" onClick={() => configure(null)}><Icon name="close" /></button>
    </div>
    <h2>Configure workstation</h2>
    <select aria-label="Workstation" value={configuring} onChange={e => configure(e.target.value as Place)}>
      {positions.map(id => <option key={id} value={id}>{places[id]} · {applications[assignments[id]]}</option>)}
    </select>
    <p>Choose what opens here. You can use the same application at several desks.</p>
    <div className="app-grid">
      {appList.map(app => <button key={app} aria-pressed={app === assignments[configuring]}
        onClick={() => save({ ...assignments, [configuring]: app })}>
        <Icon name={app} />{applications[app]}
      </button>)}
    </div>
    <button className="link" onClick={() => save(defaults)}><Icon name="reset" />Restore all defaults</button>
  </dialog>;
}
