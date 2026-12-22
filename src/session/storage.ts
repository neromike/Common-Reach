import { createCampaign, isCampaign, type Campaign, type Command } from "../game";

const format = { schema: 1, simulation: 1, content: "reference-disagreement@1" };
const journalLimit = 32;

export interface Checkpoint {
  schema: number;
  simulation: number;
  content: string;
  id: string;
  parent: string | null;
  revision: number;
  savedAt: number;
  state: Campaign;
  journal: Command[];
}

export function record(state: Campaign, previous?: Checkpoint, command?: Command): Checkpoint {
  if (!isCampaign(state)) throw new Error("Could not validate this checkpoint. No changes saved.");
  return {
    ...format,
    // A revision number alone can repeat across backup recovery or cleared storage.
    id: crypto.getRandomValues(new Uint32Array(4)).join("-"),
    parent: previous?.id ?? null,
    revision: previous ? previous.revision + 1 : 0,
    savedAt: Date.now(),
    state,
    journal: previous && command ? [...previous.journal, command].slice(-journalLimit) : [],
  };
}

function valid(value: unknown): value is Checkpoint {
  if (!value || typeof value !== "object") return false;
  const item = value as Checkpoint;
  for (const key of ["schema", "simulation", "content"] as const) {
    if (item[key] === undefined) return false;
    if (item[key] !== format[key]) {
      throw new Error("This save requires a different version of Common Reach. It has been preserved.");
    }
  }
  return typeof item.id === "string" &&
    (item.parent === null || typeof item.parent === "string") && Number.isSafeInteger(item.revision) &&
    item.revision >= 0 && Number.isFinite(item.savedAt) && Array.isArray(item.journal) &&
    item.journal.length <= journalLimit && isCampaign(item.state);
}

export function openDatabase() {
  return new Promise<IDBDatabase | null>((resolve, reject) => {
    let request: IDBOpenDBRequest;
    try {
      request = indexedDB.open("common-reach", 1);
    } catch {
      resolve(null);
      return;
    }
    request.onupgradeneeded = () => request.result.createObjectStore("checkpoints");
    request.onblocked = () => reject(new Error("Close other Common Reach tabs and reload."));
    request.onerror = () => {
      if (request.error?.name === "VersionError") {
        reject(new Error("A newer version created this save. Update Common Reach to resume."));
      } else resolve(null);
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
}

// The head check and both writes share one transaction, even across worker instances.
// A command is acknowledged only on transaction completion, never on put success.
function transact<T>(
  db: IDBDatabase,
  change: (store: IDBObjectStore, head: unknown, previous: unknown) => T,
) {
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction("checkpoints", "readwrite");
    const store = tx.objectStore("checkpoints");
    const head = store.get("head");
    const previous = store.get("previous");
    let result: T;
    previous.onsuccess = () => {
      try {
        result = change(store, head.result, previous.result);
      } catch (error) {
        tx.abort();
        reject(error);
      }
    };
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(new Error("Checkpoint failed. Check device storage and retry."));
  });
}

export function load(db: IDBDatabase) {
  return transact(db, (store, head, previous) => {
    if (head === undefined && previous === undefined) {
      const initial = record(createCampaign());
      store.put(initial, "head");
      return { checkpoint: initial };
    }
    if (valid(head)) return { checkpoint: head };
    if (!valid(previous)) {
      throw new Error("The saved watch and its backup are unreadable. Both have been preserved.");
    }
    store.put(previous, "head");
    return { checkpoint: previous, warning: "Recovered the previous checkpoint after a damaged save." };
  });
}

export function commit(db: IDBDatabase, current: Checkpoint, next: Checkpoint) {
  return transact(db, (store, head) => {
    if (!valid(head) || head.id !== current.id) {
      throw new Error("The saved watch changed in another tab. Reload to resume the latest checkpoint.");
    }
    // A manual save of an unchanged watch must not displace the recovery copy.
    if (head.id !== next.id) store.put(head, "previous");
    store.put(next, "head");
  });
}
