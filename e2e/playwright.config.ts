import { defineConfig, devices } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";

import { appPort, appURL, backendPort, backendURL } from "./addresses";

export default defineConfig({
  // playwright-bdd turns the scenarios into Playwright tests, in the folder .features-gen.
  testDir: defineBddConfig({
    features: "features/**/*.feature",
    steps: ["fixtures.ts", "steps/**/*.ts"],
  }),
  fullyParallel: true,
  // A test left with `.only` would hide all the others, so it fails the pipeline.
  forbidOnly: Boolean(process.env.CI),
  // An unstable test must fail, not pass at the second attempt.
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: appURL,
    locale: "it-IT",
    trace: "retain-on-failure",
  },
  // The app on three screen sizes, always in Chromium.
  projects: [
    { name: "desktop", use: devices["Desktop Chrome"] },
    { name: "phone", use: devices["Pixel 7"] },
    { name: "tablet", use: devices["Galaxy Tab S4"] },
  ],
  // If another program uses one of the ports, the run stops instead of testing that program.
  webServer: [
    {
      // Serves the web export of the app, which must already be in app/dist.
      command: `npx expo serve --port ${appPort}`,
      cwd: "../app",
      url: appURL,
      reuseExistingServer: false,
    },
    {
      // The real backend on an invented index, so that the tests know every value they look for.
      command: `uv run uvicorn hub_backend.main:app --port ${backendPort}`,
      cwd: "../backend",
      env: { HUB_INDEX_FOLDER: "../e2e/index" },
      url: `${backendURL}/health`,
      reuseExistingServer: false,
    },
  ],
});
