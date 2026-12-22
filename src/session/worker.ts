import { applyCommand, createCampaign, project } from "../game";
import type { Message, Reply, Snapshot } from "./index";
import { commit, load, openDatabase, record, type Checkpoint } from "./storage";

let database: IDBDatabase | null = null;
let current: Checkpoint | undefined;
let warning: string | undefined;
let lastId = 0;

async function handle(message: Message): Promise<Snapshot> {
  if (!Number.isSafeInteger(message.id) || message.id <= lastId) {
    throw new Error("Duplicate or out-of-order request.");
  }
  lastId = message.id;
  if (!current) {
    if (message.kind !== "start") throw new Error("Start the watch first.");
    database = await openDatabase();
    if (database) {
      const restored = await load(database);
      current = restored.checkpoint;
      warning = restored.warning;
    } else {
      current = record(createCampaign());
      warning = "Device storage unavailable. This watch is temporary and will be lost on reload.";
    }
  }

  let next = current;
  if (message.kind === "send") {
    next = record(applyCommand(current.state, message.command), current, message.command);
  } else if (message.kind === "checkpoint") {
    next = { ...current, savedAt: Date.now() };
  } else if (message.kind !== "start") {
    throw new Error("Unknown session request.");
  }

  const view = project(next.state);
  if (database && next !== current) {
    await commit(database, current, next);
    if (message.kind === "send") warning = undefined;
  }
  current = next;
  return { view, revision: next.revision, savedAt: database ? next.savedAt : null, warning };
}

// Worker message events can overlap at an IndexedDB await. Serialize the entire
// transition so a rejected command leaves the queue and prior watch usable.
let queue = Promise.resolve();
self.onmessage = ({ data }: MessageEvent<Message>) => {
  queue = queue.then(async () => {
    try {
      const snapshot = await handle(data);
      postMessage({ id: data.id, snapshot } satisfies Reply);
    } catch (error) {
      const reason = error instanceof Error ? error.message : "Unable to process this request.";
      postMessage({ id: data?.id, error: reason } satisfies Reply);
    }
  });
};
