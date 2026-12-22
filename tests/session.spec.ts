import { test, expect, type Page } from "@playwright/test";
import type { Message, Reply } from "../src/session";

test.use({ serviceWorkers: "block" });

// Use the built worker URL so that these tests need neither a test-only game API
// nor a fixed asset name. Each instance acts like a tab sharing the same origin.
async function workerFactory(page: Page, disableStorage = false) {
  const launched = page.waitForEvent("worker");
  await page.goto("./");
  const url = (await launched).url();
  await page.goto("./credits.txt");
  if (disableStorage) {
    await page.route(url, async route => {
      const response = await route.fetch();
      const body = "Object.defineProperty(self, 'indexedDB', { value: undefined });\n" + await response.text();
      await route.fulfill({ response, body });
    });
  }
  return async () => {
    const worker = await page.evaluateHandle(url => new Worker(url, { type: "module" }), url);
    return (request: Message) => worker.evaluate((instance, request) =>
      new Promise<Reply>(resolve => {
        function receive(event: MessageEvent<Reply>) {
          if (event.data.id !== request.id) return;
          instance.removeEventListener("message", receive);
          resolve(event.data);
        }
        instance.addEventListener("message", receive);
        instance.postMessage(request);
      }), request);
  };
}

const start = { id: 1, kind: "start" } as const;
const note = (id: number, text: string): Message =>
  ({ id, kind: "send", command: { type: "note", text } });

test("serial commands survive a rejection and stale writers cannot replace a save", async ({ page }) => {
  const connect = await workerFactory(page);
  const first = await connect();
  const other = await connect();
  expect(await first(start)).toMatchObject({ snapshot: { revision: 0, savedAt: expect.any(Number) } });
  await other(start);
  const [accepted, invalid, saved] = await Promise.all([
    first(note(2, "Optical baseline")),
    first({ id: 3, kind: "send", command: { type: "scan", id: "unknown" } }),
    first({ id: 4, kind: "checkpoint" }),
  ]);
  expect(accepted).toMatchObject({ snapshot: { revision: 1 } });
  expect(invalid).toHaveProperty("error");
  expect(saved).toMatchObject({ snapshot: { revision: 1, view: { note: "Optical baseline" } } });
  expect(await first(note(2, "Replayed"))).toHaveProperty("error");
  expect(await other(note(2, "Stale"))).toMatchObject({ error: expect.stringContaining("another tab") });
  const reloaded = await connect();
  expect(await reloaded(start)).toMatchObject({ snapshot: { view: { note: "Optical baseline" } } });
});

async function damageHead(page: Page, change: "schema" | "state") {
  await page.evaluate(change => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open("common-reach");
    request.onsuccess = () => {
      const tx = request.result.transaction("checkpoints", "readwrite");
      const store = tx.objectStore("checkpoints");
      const head = store.get("head");
      head.onsuccess = () => store.put({ ...head.result, [change]: change === "schema" ? 999 : null }, "head");
      tx.oncomplete = () => {
        request.result.close();
        resolve();
      };
      tx.onabort = () => reject(tx.error);
    };
    request.onerror = () => reject(request.error);
  }), change);
}

test("recovers the prior watch on corruption but preserves an unsupported save", async ({ page }) => {
  const connect = await workerFactory(page);
  const first = await connect();
  await first(start);
  await first(note(2, "First observation"));
  await first(note(3, "Second observation"));
  await first({ id: 4, kind: "checkpoint" });
  await damageHead(page, "state");
  const recovery = await connect();
  expect(await recovery(start)).toMatchObject({
    snapshot: { view: { note: "First observation" }, warning: expect.stringContaining("Recovered") },
  });
  await damageHead(page, "schema");
  const olderBuild = await connect();
  expect(await olderBuild(start)).toMatchObject({ error: expect.stringContaining("version") });
  expect(await first(note(5, "Overwritten"))).toMatchObject({ error: expect.stringContaining("version") });
});

test("unavailable storage allows temporary play without a misleading save timestamp", async ({ page }) => {
  const connect = await workerFactory(page, true);
  const session = await connect();
  await session(start);
  await session(note(2, "Temporary"));
  expect(await session({ id: 3, kind: "checkpoint" })).toMatchObject({
    snapshot: { savedAt: null, warning: expect.stringContaining("temporary"), view: { note: "Temporary" } },
  });
});
