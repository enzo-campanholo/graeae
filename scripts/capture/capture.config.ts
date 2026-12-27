// `pnpm capture`: screenshots of every surface and state a design pass looks at, taken the
// same way each time, so a pass can compare before and after. Not a test: it checks only
// what it needs to reach each state, and `pnpm test` never runs it. Everything runs on the
// fakes: the fake-media build under `vite preview`, as Seam 2 runs it, on an instance that
// starts empty. Four projects share it, in this order:
//
// - "samples": the pages with `?sample`, whose made-up shares draw pictures, for the room
//   as it looks with colour in it (see `src/app/sample/`). A sample asks the instance
//   nothing, from a browser it does not know, so the journeys find it empty.
// - "setup": the setup page, on the instance while it has no owner, then with media
//   values to fix.
// - "journeys": real journeys for the states the samples do not have: the owner page's
//   sections and confirms, the sharer's notes, the hand-over, the reconnecting states
//   and the usage budget. Fake media has no pictures, so these tiles are empty.
// - "news": what the room says of a share that did not start, ended or did not open, and the
//   room once the budget is used up, in both languages and on a phone.
//
// Shots land in `.review/captures/<label>/` (never committed), with an
// `index.html` contact sheet. `GRAEAE_CAPTURE=<label>` names the set (default
// "current"); `GRAEAE_CAPTURE_AGAINST=<label>` puts an earlier set beside it in the sheet.

import { createServer } from "node:net";
import { fileURLToPath } from "node:url";
import { defineConfig } from "@playwright/test";
import { SECRETS } from "../../test/browser/app.ts";

process.env.GRAEAE_CAPTURE_PORT ??= String(await freePort());
const port = Number(process.env.GRAEAE_CAPTURE_PORT);
// The server runs from the repo root, not from this folder, which is Playwright's default.
const ROOT_DIR = fileURLToPath(new URL("../..", import.meta.url));

export default defineConfig({
  testDir: ".",
  testMatch: "*.capture.ts",
  workers: 1,
  fullyParallel: false,
  reporter: "list",
  outputDir: "../../test-results/capture",
  globalTeardown: "./contact-sheet.ts",
  timeout: 300_000,
  use: {
    baseURL: `http://localhost:${port}`,
    headless: true,
    locale: "en-US",
    launchOptions: { executablePath: process.env.GRAEAE_CHROMIUM || undefined },
    trace: "retain-on-failure",
  },
  projects: [
    { name: "samples", testMatch: "samples.capture.ts", use: { browserName: "chromium" } },
    { name: "setup", testMatch: "setup.capture.ts", use: { browserName: "chromium" } },
    { name: "journeys", testMatch: "journeys.capture.ts", use: { browserName: "chromium" } },
    { name: "news", testMatch: "news.capture.ts", use: { browserName: "chromium" } },
  ],
  webServer: {
    command: `pnpm exec vite preview --port ${port} --strictPort`,
    port,
    cwd: ROOT_DIR,
    reuseExistingServer: false,
    env: { ...SECRETS, GRAEAE_EMPTY_INSTANCE: "1" },
    stdout: "ignore",
    stderr: "pipe",
  },
});

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.unref();
    server.on("error", reject);
    server.listen(0, () => {
      const { port } = server.address() as { port: number };
      server.close(() => resolve(port));
    });
  });
}
