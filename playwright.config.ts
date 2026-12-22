import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests",
  timeout: 90000,
  webServer: process.env.SITE_URL
    ? undefined
    : {
        command: "npm run preview -- --host 127.0.0.1 --strictPort",
        url: "http://127.0.0.1:4173",
      },
  use: {
    baseURL: process.env.SITE_URL || "http://127.0.0.1:4173",
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH,
      args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
    },
  },
});
