import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests",
  // Parallel software WebGL contexts compete for the same runner CPUs
  // while the lift, crew and touch controls advance in real time.
  workers: process.env.CI ? 1 : undefined,
  timeout: 90000,
  globalSetup: process.env.SITE_URL ? undefined : "./tests/preview.ts",
  use: {
    baseURL: process.env.SITE_URL || "http://127.0.0.1:4173",
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH,
      args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
    },
  },
});
