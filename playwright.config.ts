// Seam 2: a few journeys in a real Chromium against the whole app running locally, and
// beside them the media client's loopback and the deploy folder's script, which need no app.
// Two headless browsers at most and one app, so it stays light on the machine.

import { createServer } from "node:net";
import { defineConfig } from "@playwright/test";
import { SECRETS } from "./test/browser/app.ts";

// A free port, chosen once and handed down to Playwright's worker processes, so two
// runs on one machine never meet.
process.env.GRAEAE_SEAM_2_PORT ??= String(await freePort());
const baseURL = `http://localhost:${process.env.GRAEAE_SEAM_2_PORT}`;

export default defineConfig({
  testDir: "./test/browser",
  testMatch: "*.spec.ts",
  // The journeys in one worker, one at a time, and the rest in the other.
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
  // Journeys share one instance, so they run one at a time (each journey project's
  // `workers: 1`). A journey that gives the owner a second room changes where the root
  // address and setup take the owner, so those run last, in their own project, once every
  // other journey has run. The journeys of an instance with no owner run before them all.
  projects: [
    { name: "no owner yet", use: { browserName: "chromium" }, testMatch: "first-setup.spec.ts", workers: 1 },
    {
      name: "chromium",
      use: { browserName: "chromium" },
      testIgnore: ["first-setup.spec.ts", "rooms.spec.ts", "people.spec.ts"],
      dependencies: ["no owner yet"],
      workers: 1,
    },
    {
      name: "several rooms",
      use: { browserName: "chromium" },
      testMatch: "rooms.spec.ts",
      dependencies: ["chromium"],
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
  ],
  // The built app, as `pnpm test` leaves it, on an instance that starts empty each run.
  webServer: {
    command: `pnpm exec vite preview --port ${process.env.GRAEAE_SEAM_2_PORT} --strictPort`,
    // No address answers plainly to a browser the instance does not know, so readiness is the open port.
    port: Number(process.env.GRAEAE_SEAM_2_PORT),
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
