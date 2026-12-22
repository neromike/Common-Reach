/** A registration alone does not guarantee the current build is cached. */
export async function prepareOffline(): Promise<boolean> {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return false;
  try {
    const workers = navigator.serviceWorker;
    const registration = await workers.register(new URL("sw.js", document.baseURI), {
      updateViaCache: "none",
    });
    const installing = registration.installing;
    if (installing && !registration.active) {
      await new Promise<void>(resolve => {
        const check = () => {
          if (installing.state === "activated" || installing.state === "redundant") resolve();
        };
        installing.addEventListener("statechange", check);
        check();
      });
      if (installing.state === "redundant") return false;
    }
    if (!registration.active || registration.waiting || registration.installing) return false;
    const { active } = await workers.ready;
    if (!active || active !== registration.active) return false;
    return await new Promise<boolean>(resolve => {
      const channel = new MessageChannel();
      const timer = window.setTimeout(() => {
        channel.port1.close();
        resolve(false);
      }, 5000);
      channel.port1.onmessage = event => {
        clearTimeout(timer);
        channel.port1.close();
        resolve(event.data === true);
      };
      active.postMessage({ type: "verify-pack", entry: import.meta.url }, [channel.port2]);
    });
  } catch {
    return false;
  }
}
