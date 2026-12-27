import { defineConfig, devices } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";

// 8081 is the development server of Expo: another port keeps the tests away from it.
const port = 8082;
const baseURL = `http://localhost:${port}`;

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
    baseURL,
    locale: "it-IT",
    trace: "retain-on-failure",
  },
  // The app on three screen sizes, always in Chromium.
  projects: [
    { name: "desktop", use: devices["Desktop Chrome"] },
    { name: "phone", use: devices["Pixel 7"] },
    { name: "tablet", use: devices["Galaxy Tab S4"] },
  ],
  // Serves the web export of the app, which must already be in app/dist.
  webServer: {
    command: `npx expo serve --port ${port}`,
    cwd: "../app",
    url: baseURL,
    // If another program uses the port, the run stops instead of testing that program.
    reuseExistingServer: false,
  },
});
