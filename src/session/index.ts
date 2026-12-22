import type { Command, View } from "../game";

export interface Snapshot {
  view: View;
  revision: number;
  savedAt: number | null;
  warning?: string;
}

type Request = { kind: "start" | "checkpoint" } | { kind: "send"; command: Command };
export type Message = Request & { id: number };
export type Reply = { id: number } & ({ snapshot: Snapshot } | { error: string });

/** The page receives only the officer's view. Campaign state stays in the worker. */
export function createSession() {
  const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
  const pending = new Map<number, {
    resolve: (snapshot: Snapshot) => void;
    reject: (error: Error) => void;
  }>();
  let sequence = 0;
  let closed = false;

  function dispose() {
    closed = true;
    worker.terminate();
    for (const { reject } of pending.values()) {
      reject(new Error("Simulation stopped. Reload to resume the last checkpoint."));
    }
    pending.clear();
  }

  worker.onerror = worker.onmessageerror = dispose;
  worker.onmessage = ({ data }: MessageEvent<Reply>) => {
    const request = pending.get(data.id);
    if (!request) return;
    pending.delete(data.id);
    if ("error" in data) request.reject(new Error(data.error));
    else request.resolve(data.snapshot);
  };

  function request(message: Request) {
    return new Promise<Snapshot>((resolve, reject) => {
      if (closed) throw new Error("Reload to restart the simulation.");
      const id = ++sequence;
      worker.postMessage({ ...message, id } satisfies Message);
      pending.set(id, { resolve, reject });
    });
  }

  return {
    start: () => request({ kind: "start" }),
    send: (command: Command) => request({ kind: "send", command }),
    checkpoint: () => request({ kind: "checkpoint" }),
    dispose,
  };
}
