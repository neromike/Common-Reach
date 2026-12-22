import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests",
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
