// Seam 2: a few journeys in a real Chromium against the whole app running locally. One
// headless browser and one app at a time, so it stays light on the machine.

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
  workers: 1,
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
  // Journeys share one instance. A journey that gives the owner a second room changes
  // where the root address and setup take the owner, so those run last, in their own
  // project, once every other journey has run.
  projects: [
    { name: "chromium", use: { browserName: "chromium" }, testIgnore: ["rooms.spec.ts", "rooms-persona4.spec.ts", "people.spec.ts"] },
    {
      name: "several rooms",
      use: { browserName: "chromium" },
      testMatch: "rooms.spec.ts",
      dependencies: ["chromium"],
    },
    // The People journey uses the second room the one before makes.
    {
      name: "people",
      use: { browserName: "chromium" },
      testMatch: "people.spec.ts",
      dependencies: ["several rooms"],
    },
    // The list of rooms under Persona 4 uses the two rooms rooms.spec.ts leaves, after
    // every baseline journey, so their order is as it was before Persona 4.
    {
      name: "several rooms, Persona 4",
      use: { browserName: "chromium" },
      testMatch: "rooms-persona4.spec.ts",
      dependencies: ["people"],
    },
    // The real media client against a stand-in media server, on no app (test/loopback).
    {
      name: "media client",
      testDir: "./test/loopback",
      use: {
        browserName: "chromium",
        launchOptions: {
          executablePath: process.env.GRAEAE_CHROMIUM || undefined,
          // Host candidates by address, so the stand-in in the same page reaches them; and a
          // watch played with its sound on and no click (test/loopback/page/scenarios.ts).
          args: ["--disable-features=WebRtcHideLocalIpsWithMdns", "--autoplay-policy=no-user-gesture-required"],
        },
      },
    },
  ],
  // The built app, as `pnpm test` leaves it, on an instance that starts empty each run.
  webServer: {
    command: `pnpm exec vite preview --port ${process.env.GRAEAE_SEAM_2_PORT} --strictPort`,
    // Every address answers 404 to a browser it does not know, so readiness is the open port.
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
