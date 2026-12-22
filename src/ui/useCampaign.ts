import { useCallback, useEffect, useRef, useState } from "react";
import { createSession, type Snapshot } from "../session";
import type { Command } from "../game";

export function useCampaign() {
  const session = useRef<ReturnType<typeof createSession> | null>(null);
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [hidden, setHidden] = useState(document.hidden);

  const commit = useCallback(async (command?: Command) => {
    const current = session.current;
    if (!current) return false;
    if (command) setPending(true);
    try {
      const next = await (command ? current.send(command) : current.checkpoint());
      setSnapshot(next);
      setError("");
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      if (command) setPending(false);
    }
  }, []);

  useEffect(() => {
    const current = session.current = createSession();
    current.start().then(setSnapshot, e => setError(e.message));
    function visibility() {
      setHidden(document.hidden);
      if (document.hidden) void commit();
    }
    document.addEventListener("visibilitychange", visibility);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      session.current = null;
      current.dispose();
    };
  }, [commit]);

  return { snapshot, error, pending, hidden, commit, dismiss: () => setError("") };
}
