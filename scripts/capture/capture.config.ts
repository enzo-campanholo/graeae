// `pnpm capture`: screenshots of every surface and state a design pass looks at, taken the
// same way each time, so a pass can compare before and after. Not a test: it checks only
// what it needs to reach each state, and `pnpm test` never runs it. Everything runs on the
// fakes, on two local servers that start empty:
//
// - "samples": `vite dev --mode fake-media` with `?sample`, whose made-up shares draw
//   pictures, for the room as it looks with colour in it (see `src/app/sample/`).
// - "journeys": the fake-media build under `vite preview`, as Seam 2 runs it, driven
//   through real journeys for the states the samples do not have: the owner page's
//   sections and confirms, the sharer's notes, the hand-over, the reconnecting states
//   and the usage budget. Fake media has no pictures, so these tiles are empty.
// - "primitives": on the samples' server, every shared primitive in every variant, size
//   and state, and the Appearance controls, in English and Portuguese.
// - "marks": on the samples' server, Persona 4's icons in every state, the TV mark and
//   loading screen, the tab icon and the party badges.
//
// Shots land in `.impeccable/review/captures/<label>/` (never committed), with an
// `index.html` contact sheet. `GRAEAE_CAPTURE=<label>` names the set (default
// "current"); `GRAEAE_CAPTURE_AGAINST=<label>` puts an earlier set beside it in the sheet.
// `GRAEAE_CAPTURE_THEMES` lists the themes to shoot (default "dark,light"; add
// "persona4"), and `GRAEAE_CAPTURE_DIR` puts the set in another folder. Any list works,
// `persona4` alone included. A shot painted in Persona 4 has Persona 4's copy as well (see
// `applyTheme` in shoot.ts), so the journeys go back to Dark after each shot, whose words
// their locators name (journeys.capture.ts), and `pnpm lint` flags a capture locator that
// names baseline copy Persona 4 rewords (scripts/check-locators.ts).
//
// Two checks fail the capture loudly instead of leaving a bad set to be found later:
//
// - After the contact sheet is written, this run's shots of different states that are
//   byte-identical (a state that was not reached when it was shot) are listed and fail
//   it; `scripts/capture/dupes.ts` holds the allowlist of pairs that match on purpose,
//   and `pnpm pixels dupes <folder>` runs the same check on a whole folder.
// - Before each shot, shoot.ts waits at most 10 seconds for the fonts and 10 for the page's
//   own animations (`settled` in test/browser/app.ts), and throws naming the shot and what
//   is still loading or running, where it used to be a test timeout of up to 5 minutes.
//
// `pnpm capture` runs in two passes (run.sh), the samples' dev server for the first three
// projects and the journeys' preview server for the last, so the idle dev server is not
// held through the journey; given arguments, such as `--project journeys`, it is one run
// of them, with only the servers those projects use.

import { createServer } from "node:net";
import { fileURLToPath } from "node:url";
import { defineConfig } from "@playwright/test";
import { SECRETS } from "../../test/browser/app.ts";

process.env.GRAEAE_CAPTURE_SAMPLES_PORT ??= String(await freePort());
process.env.GRAEAE_CAPTURE_JOURNEYS_PORT ??= String(await freePort());
const samples = Number(process.env.GRAEAE_CAPTURE_SAMPLES_PORT);
const journeys = Number(process.env.GRAEAE_CAPTURE_JOURNEYS_PORT);
// The servers run from the repo root, not from this folder, which is Playwright's default.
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
  // A busy room of six browsers runs close to an agent's memory cap on this machine, where
  // every load is slow: a longer wait than a test's, and no trace (its snapshots of every
  // page stay in memory the whole journey) unless `GRAEAE_CAPTURE_TRACE` asks for one.
  expect: { timeout: 15_000 },
  use: {
    headless: true,
    locale: "en-US",
    launchOptions: { executablePath: process.env.GRAEAE_CHROMIUM || undefined },
    trace: process.env.GRAEAE_CAPTURE_TRACE ? "retain-on-failure" : "off",
  },
  projects: [
    {
      name: "samples",
      testMatch: "samples.capture.ts",
      use: { browserName: "chromium", baseURL: `http://localhost:${samples}` },
    },
    {
      name: "primitives",
      testMatch: "primitives.capture.ts",
      use: { browserName: "chromium", baseURL: `http://localhost:${samples}` },
    },
    {
      name: "marks",
      testMatch: "marks.capture.ts",
      use: { browserName: "chromium", baseURL: `http://localhost:${samples}` },
    },
    {
      name: "journeys",
      // overlays.capture.ts: Persona 4's overlays with Persona 4 stored, on the same server.
      testMatch: ["journeys.capture.ts", "overlays.capture.ts"],
      use: { browserName: "chromium", baseURL: `http://localhost:${journeys}` },
    },
    // The room's bar and rail: with the samples' pictures, then through real journeys.
    {
      name: "bar",
      testMatch: "bar.capture.ts",
      use: { browserName: "chromium", baseURL: `http://localhost:${samples}` },
    },
    {
      name: "bar-journeys",
      testMatch: "bar-journeys.capture.ts",
      use: { browserName: "chromium", baseURL: `http://localhost:${journeys}` },
    },
  ],
  webServer: [
    ...(needs("samples", "primitives", "marks", "bar") ? [{
      command: `pnpm exec vite dev --mode fake-media --port ${samples} --strictPort`,
      port: samples,
      cwd: ROOT_DIR,
      reuseExistingServer: false,
      env: { ...SECRETS, GRAEAE_EMPTY_INSTANCE: "1" },
      stdout: "ignore" as const,
      stderr: "pipe" as const,
    }] : []),
    ...(needs("journeys", "bar-journeys") ? [{
      command: `pnpm exec vite preview --port ${journeys} --strictPort`,
      port: journeys,
      cwd: ROOT_DIR,
      reuseExistingServer: false,
      env: { ...SECRETS, GRAEAE_EMPTY_INSTANCE: "1" },
      stdout: "ignore" as const,
      stderr: "pipe" as const,
    }] : []),
  ],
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

/** Whether any of `names` is among the projects this run was asked for (all, when none was). */
function needs(...names: string[]): boolean {
  const asked = process.argv.flatMap((arg, i, all) => (arg === "--project" ? [all[i + 1]!] : arg.startsWith("--project=") ? [arg.slice(10)] : []));
  return asked.length === 0 || names.some((name) => asked.includes(name));
}
