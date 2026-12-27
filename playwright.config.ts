// Seam 2: a few journeys in a real Chromium against the whole app running locally, and
// beside them the media client's loopback and the deploy folder's script, which need no app.
// Two headless browsers at most, on two copies of the app, to stay inside the 3.5 GB
// scripts/heavy.sh gives a run.

import { createServer } from "node:net";
import { defineConfig } from "@playwright/test";
import { SECRETS } from "./test/browser/app.ts";

// A free port for each copy, chosen once and handed down to Playwright's worker processes, so two
// runs on one machine never meet.
process.env.GRAEAE_SEAM_2_PORT ??= String(await freePort());
process.env.GRAEAE_SEAM_2_PORT_2 ??= String(await freePort());
const at = (port: string | undefined) => `http://localhost:${port}`;
const baseURL = at(process.env.GRAEAE_SEAM_2_PORT);

// The second instance's journeys: with the loopback, about the time of all the others. A file
// not named here runs on the first, so a new one always runs. No journey may need another
// file's, but for rooms.spec.ts and people.spec.ts, which run last, on the first, and
// leaderboard.spec.ts, whose board is as full as it should be only after dino.spec.ts's runs.
const onSecond = ["dino.spec.ts", "dropped.spec.ts", "leaderboard.spec.ts", "phone.spec.ts"];

export default defineConfig({
  testDir: "./test/browser",
  testMatch: "*.spec.ts",
  // The first instance's journeys in one worker. In the other the loopback, then the second
  // instance's journeys. No more than two: the loopback times real sound to 10 ms, and with two
  // journeys beside it, it once missed by half a millisecond.
  workers: 2,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  reporter: "list",
  use: {
    baseURL,
    headless: true,
    // Existing journeys assert English copy; language-specific tests override this per context.
    locale: "en-US",
    // shell.nix provides a Chromium; elsewhere, `pnpm exec playwright install chromium`.
    launchOptions: { executablePath: process.env.GRAEAE_CHROMIUM || undefined },
    trace: "retain-on-failure",
  },
  // Journeys on the same instance run one at a time (each journey project's `workers: 1`), and
  // the two instances' beside each other. A journey that gives the owner a second room changes
  // where the root address and setup take the owner, so those run last, in their own project,
  // once every other journey has run. The journeys of an instance with no owner run before them all.
  projects: [
    { name: "no owner yet", use: { browserName: "chromium" }, testMatch: "first-setup.spec.ts", workers: 1 },
    {
      name: "chromium",
      use: { browserName: "chromium" },
      testIgnore: ["first-setup.spec.ts", "rooms.spec.ts", "people.spec.ts", ...onSecond],
      dependencies: ["no owner yet"],
      workers: 1,
    },
    {
      name: "several rooms",
      use: { browserName: "chromium" },
      testMatch: "rooms.spec.ts",
      dependencies: ["chromium", "chromium, second instance"],
      workers: 1,
    },
    // The People journey uses the second room the one before makes.
    {
      name: "people",
      use: { browserName: "chromium" },
      testMatch: "people.spec.ts",
      dependencies: ["several rooms"],
      workers: 1,
    },
    // The real media client against a stand-in media server, on no app (test/loopback),
    // beside the journeys. Playwright starts a project only once every project of the phase
    // before has ended, so this waits for the ownerless journeys (seconds) to share a phase
    // with the rest; without it, the rest would wait for this (minutes).
    {
      name: "media client",
      testDir: "./test/loopback",
      dependencies: ["no owner yet"],
      workers: 1,
      use: {
        browserName: "chromium",
        launchOptions: {
          executablePath: process.env.GRAEAE_CHROMIUM || undefined,
          // Host candidates by address, so the stand-in in the same page reaches them; and a
          // watch played with its sound on and no click (test/loopback/page/scenarios.ts).
          // Three cameras of Chromium's own, which it asks nobody about.
          args: [
            "--disable-features=WebRtcHideLocalIpsWithMdns",
            "--autoplay-policy=no-user-gesture-required",
            "--use-fake-ui-for-media-stream",
            "--use-fake-device-for-media-stream=device-count=3",
          ],
        },
      },
    },
    // The script the "Deploy to Cloudflare" button copies, in no browser (test/deploy).
    { name: "deploy folder", testDir: "./test/deploy", dependencies: ["no owner yet"], workers: 1 },
    // Listed after the loopback, so it starts once the loopback is done.
    {
      name: "chromium, second instance",
      use: { browserName: "chromium", baseURL: at(process.env.GRAEAE_SEAM_2_PORT_2) },
      testMatch: onSecond,
      dependencies: ["no owner yet"],
      workers: 1,
    },
  ],
  // The built app, as `pnpm test` leaves it, on two instances that each start empty each run.
  webServer: [process.env.GRAEAE_SEAM_2_PORT, process.env.GRAEAE_SEAM_2_PORT_2].map((port, index) => ({
    // Vite stops a second preview of a project as a likely mistake; here it is meant.
    command: `pnpm exec vite preview --port ${port} --strictPort${index === 0 ? "" : " --bypass-lock"}`,
    // No address answers plainly to a browser the instance does not know, so readiness is the open port.
    port: Number(port),
    reuseExistingServer: false,
    env: { ...SECRETS, GRAEAE_EMPTY_INSTANCE: "1" },
    stdout: "ignore" as const,
    stderr: "pipe" as const,
  })),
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
