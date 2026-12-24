import { defineConfig, devices } from "@playwright/test";

/*
 * End-to-end tests run against the production build (vite preview), so they also
 * check that nothing is loaded from the network at runtime.
 * First time on a new machine: `npx playwright install chromium`.
 */
const PORT = 4173;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 1280, height: 860 },
    trace: "retain-on-failure",
    // The offline service worker would answer requests the tests intercept; e2e/offline.spec.ts turns it on.
    serviceWorkers: "block",
    // No internet during tests: anything not on this machine goes to a dead proxy and fails
    // (the Jelajah map's tiles and public maps; tests that need them answer with page.route).
    proxy: { server: "http://127.0.0.1:9", bypass: "localhost,127.0.0.1" },
  },
  projects: [
    {
      name: "chromium",
      testIgnore: [/(blox|peta3d|nyata)\.spec\.ts/, /cloud\//],
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 860 } },
    },
    {
      // The 3D page needs WebGL; software rendering lets it run without a GPU (containers, CI).
      // Kept separate because these flags slow down the 2D pages.
      name: "blox",
      testMatch: /(blox|peta3d|nyata)\.spec\.ts/,
      testIgnore: /cloud\//,
      fullyParallel: false,
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 860 },
        launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] },
      },
    },
  ],
  webServer: {
    command: `npm run build && npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
