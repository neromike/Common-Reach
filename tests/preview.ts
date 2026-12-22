import type { FullConfig } from "@playwright/test";
import { preview } from "vite";

// Own Vite in the test process so teardown also works on Windows hosts
// where Playwright cannot terminate a spawned npm process tree.
export default async function startPreview(config: FullConfig) {
  const url = new URL(config.projects[0].use.baseURL!);
  const server = await preview({
    preview: { host: url.hostname, port: Number(url.port), strictPort: true },
  });
  return () => server.close();
}
