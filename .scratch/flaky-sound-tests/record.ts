// Drives the loopback as it was at 0379bcd1, before ticket 01 cut its steered scenario short: run it
// in a checkout of that commit with this folder copied in.
//
// Records the loopback's steered-sound scenarios from outside, with nothing in src/ or
// test/ changed: the same page, server, Chromium flags and tracing as `loopback.spec.ts`
// under `playwright.config.ts`, plus a script that runs before the page and notes every
// `getStats()` of the receiving connection (who asked, when, and the counters it gave)
// and every set of a `jitterBufferTarget`. Each run is judged by the spec's own limits.
//
//   bash scripts/shell.sh 'bash scripts/heavy.sh "node .scratch/flaky-sound-tests/record.ts <out folder> <runs> <case,…>"'
//
// A case is a picture delay (`250` is the first steered test: 20 s and no move; any other
// is `screenShareSteered(25, <ms>)`), or a held run with the steering's own sets ignored
// and the sound's target set on a timetable instead: `hold:<picture>:<at s>=<ms>;<at s>=<ms>…`.
// Cases take turns, so a change in the machine's load falls on all of them.
// Cases joined by `+` run side by side, a page each, in the one browser. That is quicker, but
// is itself a load: compare such runs only with each other.
// GRAEAE_RECORD_LOAD=<n> keeps n processes spinning for the whole recording, and ends them.
// GRAEAE_RECORD_STEADY_PICTURE=1 gives every reader a picture held 20 ms under its target, as
// on an idle machine, whatever it was really held; the sound's statistics are left as they are.
// GRAEAE_RECORD_SHOWN=1 also notes when each frame of the picture arrived and was shown
// (`requestVideoFrameCallback`), with the video put on the page so its frames are drawn.
// GRAEAE_RECORD_SECONDS changes how long each run is followed.

import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { loadavg } from "node:os";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { createServer } from "vite";
import { SOUND_AFTER_MS, SOUND_OVER_MOST_MS, SOUND_UNDER_MOST_MS, WATCH_DELAY_MS } from "../../src/app/lib/media/watch-delay.ts";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const [out, runs, cases] = process.argv.slice(2);
if (!out || !runs || !cases) throw new Error("usage: record.ts <out folder> <runs> <case,…>");
mkdirSync(out, { recursive: true });

/** Runs in the page before its own scripts. `timetable` null: the product steers. */
function spy({ timetable, steady, shown }: { timetable: Array<[number, number]> | null; steady: boolean; shown: boolean }) {
  let pictureTarget = 0;
  const held = { delay: 0, emitted: 0 };
  const log = { reads: [] as unknown[], sets: [] as unknown[], frames: [] as unknown[] };
  (window as unknown as { spied: typeof log }).spied = log;
  const pick = (entry: Record<string, unknown> | undefined, fields: string[]) =>
    entry ? Object.fromEntries(fields.map((field) => [field, entry[field]])) : null;
  const getStats = RTCPeerConnection.prototype.getStats;
  RTCPeerConnection.prototype.getStats = async function (this: RTCPeerConnection, ...args: []) {
    const stack = new Error().stack ?? "";
    const asked = performance.now();
    const stats = await getStats.apply(this, args);
    const given = [...(stats as unknown as Map<string, Record<string, unknown>>).values()];
    const entries = !steady ? given : given.map((entry) => {
      if (entry.type !== "inbound-rtp" || entry.kind !== "video" || typeof entry.jitterBufferEmittedCount !== "number") return entry;
      held.delay += ((entry.jitterBufferEmittedCount - held.emitted) * (pictureTarget - 20)) / 1000;
      held.emitted = entry.jitterBufferEmittedCount;
      return { ...entry, jitterBufferDelay: held.delay };
    });
    const of = (kind: string) => entries.find((entry) => entry.type === "inbound-rtp" && entry.kind === kind);
    if (of("audio")) {
      log.reads.push({
        by: stack.includes("scenarios.ts") ? "test" : stack.includes("browser.ts") ? "client" : "other",
        // Which line asked: the steering's second and the client's 15-second `stats` line both ask from browser.ts.
        frame: stack.match(/(?:scenarios|browser)\.ts[^:]*:\d+/)?.[0].replace(/\?[^:]*/, ""),
        asked,
        got: performance.now(),
        audio: pick(of("audio"), [
          "timestamp", "jitterBufferDelay", "jitterBufferEmittedCount", "jitterBufferTargetDelay", "jitterBufferMinimumDelay",
          "totalSamplesReceived", "concealedSamples", "concealmentEvents", "insertedSamplesForDeceleration", "removedSamplesForAcceleration",
          "totalAudioEnergy", "totalSamplesDuration", "packetsReceived", "packetsDiscarded", "jitter",
        ]),
        reallyHeld: given.find((entry) => entry.type === "inbound-rtp" && entry.kind === "video")?.jitterBufferDelay,
        video: pick(of("video"), [
          "jitterBufferDelay", "jitterBufferEmittedCount", "jitterBufferTargetDelay", "jitterBufferMinimumDelay", "framesDecoded",
          "framesDropped", "framesReceived", "freezeCount", "jitter", "totalDecodeTime",
        ]),
        playout: pick(entries.find((entry) => entry.type === "media-playout"), [
          "totalPlayoutDelay", "totalSamplesCount", "synthesizedSamplesDuration", "synthesizedSamplesEvents", "totalSamplesDuration",
        ]),
      });
    }
    return steady ? new Map(entries.map((entry) => [entry.id, entry])) : stats;
  } as unknown as typeof getStats;
  if (shown) {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (this: HTMLVideoElement) {
      document.body.append(this);
      const next = () =>
        this.requestVideoFrameCallback((_, { receiveTime, presentationTime, expectedDisplayTime, rtpTimestamp }) => {
          log.frames.push({ receiveTime, presentationTime, expectedDisplayTime, rtpTimestamp });
          next();
        });
      next();
      return play.call(this);
    };
  }
  const target = Object.getOwnPropertyDescriptor(RTCRtpReceiver.prototype, "jitterBufferTarget")!;
  const started = new Set<RTCRtpReceiver>();
  Object.defineProperty(RTCRtpReceiver.prototype, "jitterBufferTarget", {
    ...target,
    set(this: RTCRtpReceiver, ms: number | null) {
      const kind = this.track.kind;
      if (kind === "video") pictureTarget = ms ?? 0;
      // The client sets each receiver once as the watch starts; its later sets are the steering's.
      const steering = kind === "audio" && started.has(this);
      if (timetable && steering) return;
      log.sets.push({ at: performance.now(), kind, ms });
      target.set!.call(this, ms);
      if (kind === "audio" && !started.has(this)) {
        started.add(this);
        for (const [at, to] of timetable ?? []) {
          setTimeout(() => {
            log.sets.push({ at: performance.now(), kind, ms: to });
            target.set!.call(this, to);
          }, at * 1000);
        }
      }
    },
  });
}

interface Second {
  after: number | null;
  picture: number | null;
  sound: number | null;
  played: { concealed: number } | null;
}

/** What `expectSteered` would have failed on, each named. */
function judge(seconds: Second[], pictureMs: number): string[] {
  const failed: string[] = [];
  const moved = seconds.findIndex(({ sound }) => sound !== WATCH_DELAY_MS);
  if (moved < 0) failed.push("never moved");
  if (seconds.some(({ picture }) => picture !== pictureMs)) failed.push("picture moved");
  const top = Math.max(...seconds.map(({ sound }) => sound!));
  if (seconds.slice(moved).some(({ sound }) => sound! < Math.max(0, pictureMs - SOUND_UNDER_MOST_MS) || sound! > pictureMs + SOUND_OVER_MOST_MS)) failed.push("out of bounds");
  if (top > Math.max(WATCH_DELAY_MS, pictureMs)) failed.push(`ceiling ${top}`);
  const concealed = seconds.reduce((sum, { played }) => sum + (played?.concealed ?? NaN), 0);
  if (concealed !== 0) failed.push(`concealed ${concealed}`);
  // `after!` in the spec: a null reads as 0, 35 from its aim, so a second with no reading fails too.
  const off = seconds.slice(-5).map(({ after }) => Math.abs(after! - SOUND_AFTER_MS));
  if (seconds.slice(-5).some(({ after }) => after === null)) failed.push("no reading at the end");
  else if (Math.max(...off) > 10) failed.push(`settled ${Math.max(...off).toFixed(1)}`);
  return failed;
}

const server = await createServer({
  configFile: false,
  root: ROOT,
  logLevel: "error",
  server: { host: "127.0.0.1", port: 0, strictPort: false, hmr: false },
  define: { __GRAEAE_FAKE_MEDIA__: "false", __GRAEAE_BUILD__: JSON.stringify("loopback") },
  optimizeDeps: { noDiscovery: true, include: [] },
});
await server.listen();
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.GRAEAE_CHROMIUM || undefined,
  args: ["--disable-features=WebRtcHideLocalIpsWithMdns", "--autoplay-policy=no-user-gesture-required"],
});
const cpu = () => readFileSync("/proc/stat", "utf8").split("\n")[0]!.trim().split(/\s+/).slice(1).map(Number);
const pressure = () => readFileSync("/proc/pressure/cpu", "utf8").match(/some avg10=(\S+)/)?.[1];

async function record(name: string, run: number) {
  const [, heldPicture, table] = name.match(/^hold:(\d+):(.+)$/) ?? [];
  const pictureMs = Number(heldPicture ?? name);
  const timetable = table ? table.split(";").map((step) => step.split("=").map(Number) as [number, number]) : null;
  const seconds = Number(process.env.GRAEAE_RECORD_SECONDS ?? (name === "250" ? 20 : 25));
  const context = await browser.newContext({ locale: "en-US" });
  // The spec's project keeps a trace on failure, so every run of it is traced.
  await context.tracing.start({ screenshots: true, snapshots: true, sources: true });
  const page = await context.newPage();
  await page.addInitScript(spy, { timetable, steady: !!process.env.GRAEAE_RECORD_STEADY_PICTURE, shown: !!process.env.GRAEAE_RECORD_SHOWN });
  await page.goto(new URL("test/loopback/page/index.html", server.resolvedUrls!.local[0]).href);
  await page.waitForFunction(() => document.title === "ready");
  const before = { load: loadavg(), cpu: cpu(), pressure: pressure() };
  const seen = await page.evaluate<{ seconds: Second[] }>(
    `loopback.screenShareSteered(${seconds}${pictureMs === WATCH_DELAY_MS ? "" : `, ${pictureMs}`})`,
  );
  const after = { load: loadavg(), cpu: cpu(), pressure: pressure() };
  const spied = await page.evaluate(() => (window as unknown as { spied: unknown }).spied);
  await context.tracing.stop();
  await context.close();
  const spent = after.cpu.map((ticks, at) => ticks - before.cpu[at]!);
  const busy = 1 - (spent[3]! + spent[4]!) / spent.slice(0, 8).reduce((a, b) => a + b, 0);
  const failed = timetable ? [] : judge(seen.seconds, pictureMs);
  const file = `${out}/${name.replace(/[^\w=]+/g, "_").slice(0, 60)}-${String(run).padStart(2, "0")}.json`;
  writeFileSync(file, JSON.stringify({ name, pictureMs, failed, busy, before, after, chromium: browser.version(), seconds: seen.seconds, spied }));
  console.log(
    `${new Date().toISOString().slice(11, 19)} ${name.slice(0, 24)} #${run} load ${before.load[0]!.toFixed(1)}→${after.load[0]!.toFixed(1)} busy ${(busy * 100).toFixed(0)}% psi ${after.pressure}` +
      ` ${timetable ? "held" : failed.length ? "FAIL " + failed.join(", ") : "pass"} | sound ${seen.seconds.map(({ sound }) => sound).join(" ")} | after ${seen.seconds.map(({ after: ms }) => (ms === null ? "-" : ms.toFixed(0))).join(" ")}`,
  );
}

const burners = Array.from({ length: Number(process.env.GRAEAE_RECORD_LOAD ?? 0) }, () => spawn(process.execPath, ["-e", "for (;;);"], { stdio: "ignore" }));
const stop = () => burners.forEach((burner) => burner.kill("SIGKILL"));
process.on("exit", stop);
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => process.exit(1));
for (let run = 1; run <= Number(runs); run++) {
  for (const group of cases.split(",")) await Promise.all(group.split("+").map((name) => record(name, run)));
}
stop();
await browser.close();
await server.close();
