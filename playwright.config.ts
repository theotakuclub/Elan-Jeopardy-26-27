/**
 * Browser checks. Vitest covers the engine, which is pure and needs no DOM;
 * these cover the two things only a real browser can answer — what a layout
 * measures, and where a thing is in the middle of an animation.
 *
 * They are NOT part of `npm test`: the suite is the engine's, it runs in
 * under a second, and nothing on game night depends on a browser being
 * installed. Run them with `npm run test:e2e`.
 *
 * The dev server is started for us and shut down afterwards, on a port of
 * its own so a server already running on 5173 or 5176 is left alone. Vite
 * also refuses a second dev process for the same project whatever port it
 * asks for, which would make these checks unrunnable with the app open in
 * front of you — hence `--bypass-lock`. The port is still ours alone.
 */
import { defineConfig, devices } from '@playwright/test';

const PORT = 5178;

export default defineConfig({
  testDir: './tests/e2e',
  // A design check that fails intermittently is worse than no check.
  retries: 0,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    ...devices['Desktop Chrome'],
    // The whole theme is scaled from --step, which is derived from the
    // viewport. Every check and every screenshot is taken at the size the
    // design was drawn at.
    viewport: { width: 1920, height: 1080 },
  },
  webServer: {
    command: `npm run dev -- --port ${PORT} --strictPort --bypass-lock`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
