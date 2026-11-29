// Build ticket 69's check on a deployed instance: a watched screen share plays
// WATCH_DELAY_MS behind, picture and sound together. Not a test: it calls Cloudflare's
// media server, which `pnpm test` never does.
//
//   nix-shell --run 'node scripts/real-media/repro-69.ts --sharer <invite file> --watcher <invite file> \
//     [--sharer-name Sharer69] [--out <dir>] [--try 250] [--firefox]'
//
// Two members (`member.ts`) in one room. The sharer opens scripts/real-media/content.html's
// tone in a tab titled "Linux tone" and shares that tab with its audio on; the watcher
// ("Linux A", as the invite names it) watches it, in Firefox with `--firefox` (GRAEAE_FIREFOX
// set, as `member.ts` says), and samples its connections every second.
// Three phases of 40 s each on the watcher, each read from its samples: graeae's own delay,
// then `delay <try>` (the real-media command, set live), then `delay` back to graeae's own.
// For each phase and each received stream it prints the jitter buffer's mean delay, target
// delay (which `jitterBufferTarget` raises) and minimum delay (what the network alone
// needs) over what it emitted, and each receiver's `jitterBufferTarget` as the page
// reads it back. Then the media server's offer's `m=`, `a=mid` and `a=msid` lines: whether
// the picture and the sound share a stream id, which decides whether Chrome's own A/V sync
// is in play, and the watcher's own `stats` lines for the pictures and sounds it received.
// It writes the samples and stats lines into <out> (default .logs/repro-69-<UTC time>).
//
// Exit 0: both receivers sat at the delay in graeae's own phases. Exit 1: one did not.
// Exit 2: the rig itself failed, so no verdict.
//
// Needs a display: start scripts/real-media/desktop.sh and pass its DISPLAY and
// PULSE_SERVER in the environment.

import { mkdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { WATCH_DELAY_MS } from "../../src/app/lib/media/watch-delay.ts";
import { has, Member, NoVerdict } from "./driver.ts";

const { values: options } = parseArgs({
  options: {
    sharer: { type: "string" },
    watcher: { type: "string" },
    "sharer-name": { type: "string", default: "Sharer69" },
    out: { type: "string", default: `.logs/repro-69-${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}` },
    try: { type: "string", default: "250" },
    firefox: { type: "boolean", default: false },
  },
});
if (!options.sharer || !options.watcher) {
  console.error("usage: node scripts/real-media/repro-69.ts --sharer <invite file> --watcher <invite file> [--sharer-name N] [--out <dir>] [--try <ms>] [--firefox]");
  process.exit(2);
}
const sharerName = options["sharer-name"]!;
const tryMs = Number(options.try);
const out = resolve(options.out!);
mkdirSync(out, { recursive: true });
const PHASE_MS = 40_000;
const wait = (ms: number) => new Promise((wake) => setTimeout(wake, ms));
const utc = () => new Date().toISOString().slice(11, 19);

/** A button by its accessible label or its text, as `linux-partner.sh` finds them. */
const button = (name: string) => `[...document.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") ?? b.textContent.trim()) === ${JSON.stringify(name)})`;

type Received = { mid: string; kind: string; jitterBufferDelay?: number; jitterBufferTargetDelay?: number; jitterBufferMinimumDelay?: number; jitterBufferEmitted?: number };
type Sample = { at: number; in: Received[] };
type Target = { mid: string | null; kind: string; target: number | null };

/** Each received stream's jitter buffer over [from, to], in ms a frame or sample: its mean, target and minimum delay. */
function buffers(samples: Sample[], from: number, to: number) {
  const inside = samples.filter((sample) => sample.at >= from && sample.at <= to && sample.in.length > 0);
  const first = inside[0];
  const last = inside.at(-1);
  if (!first || !last || first === last) return [];
  return last.in.flatMap((now) => {
    const then = first.in.find((stream) => stream.mid === now.mid && stream.kind === now.kind);
    const emitted = (now.jitterBufferEmitted ?? 0) - (then?.jitterBufferEmitted ?? 0);
    if (!then || emitted <= 0) return [];
    const per = (key: "jitterBufferDelay" | "jitterBufferTargetDelay" | "jitterBufferMinimumDelay") =>
      now[key] === undefined ? null : Math.round((1000 * (now[key] - (then[key] ?? 0))) / emitted);
    return [{ mid: now.mid, kind: now.kind, meanMs: per("jitterBufferDelay"), targetMs: per("jitterBufferTargetDelay"), minimumMs: per("jitterBufferMinimumDelay") }];
  });
}

const sharer = new Member(sharerName, options.sharer, "0,0", ["--pick", "tab:Linux tone"]);
const watcher = new Member("LinuxA", options.watcher, "960,0", options.firefox ? ["--browser", "firefox"] : []);
let verdict = 0;
try {
  await Promise.all([sharer, watcher].map((member) => member.line(/ in the room at /, 90_000)));
  await sharer.run('content tone "Linux tone"', 60_000);
  await wait(3000);
  await sharer.run("share screen", 60_000);
  await sharer.until(has("Stop sharing your screen"), 30_000, "went live");
  await sharer.eval(`(() => { const off = ${button("Turn your screen audio on")}; if (off) off.click(); return !!off; })()`);

  await watcher.until(`!!${button(`Watch ${sharerName}'s screen`)}`, 30_000, "saw the screen to watch");
  await watcher.run("sample 1000");
  await watcher.run(`watch "${sharerName}" screen`);
  await watcher.until(has(`Stop watching ${sharerName}'s screen`), 30_000, "watched the screen");
  // The receivers have their target from the pull's offer; the buffers take a few seconds to fill.
  await wait(5000);

  const phases: Array<{ name: string; from: number; to: number; targets: Target[]; expected: number }> = [];
  const phase = async (name: string, command: string | null, expected: number) => {
    if (command) await watcher.run(command);
    // The receiving connection is the one the media server offers on.
    const targets = await watcher.eval<Target[]>(
      "(() => { const c = window.__realMedia.connections.filter((c) => c.connectionState !== 'closed' && c.currentRemoteDescription?.type === 'offer').at(-1); return c ? c.getTransceivers().map(({ mid, receiver }) => ({ mid, kind: receiver.track.kind, target: receiver.jitterBufferTarget })) : []; })()",
    );
    const from = Date.now() + 10_000;
    console.log(`${utc()} ${name}: targets ${JSON.stringify(targets)}`);
    await wait(PHASE_MS);
    phases.push({ name, from, to: Date.now(), targets, expected });
  };
  await phase("graeae's own", null, WATCH_DELAY_MS);
  await phase(`delay ${tryMs}`, `delay ${tryMs}`, tryMs);
  await phase("delay (back to graeae's own)", "delay", WATCH_DELAY_MS);

  const offer = await watcher.eval<string[][]>(
    "window.__realMedia.connections.filter((c) => c.connectionState !== 'closed' && c.currentRemoteDescription?.type === 'offer').map((c) => c.currentRemoteDescription.sdp.split(/\\r?\\n/).filter((l) => /^(m=|a=mid:|a=msid:|a=ssrc:\\d+ msid:)/.test(l)))",
  );
  const samplesFile = join(out, "samples.jsonl");
  const statsFile = join(out, "statslines.jsonl");
  await watcher.run(`unsample "${samplesFile}"`);
  await watcher.run(`statslines "${statsFile}"`);
  await wait(1000);
  const samples = readFileSync(samplesFile, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line) as Sample);

  for (const { name, from, to, targets, expected } of phases) {
    const read = buffers(samples, from, to);
    console.log(`${name}, ${Math.round((to - from) / 1000)} s: ${JSON.stringify(read)}`);
    const live = read.filter((stream) => targets.some((target) => target.mid === stream.mid && target.target !== null));
    // A browser that gives no target delay is read by its mean delay instead.
    const atDelay = (stream: (typeof read)[number]) => {
      const held = stream.targetMs ?? stream.meanMs;
      return held !== null && Math.abs(held - expected) <= 0.1 * expected;
    };
    const kinds = new Set(live.filter(atDelay).map((stream) => stream.kind));
    const ok = targets.filter((target) => target.target === expected).length >= 2 && kinds.has("video") && kinds.has("audio");
    console.log(`  → ${ok ? "both receivers at" : "NOT both at"} ${expected} ms`);
    if (!ok && expected === WATCH_DELAY_MS) verdict = 1;
  }
  console.log(`the media server's offer: ${JSON.stringify(offer)}`);
  const lines = readFileSync(statsFile, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line) as Record<string, unknown>);
  const received = lines.map((line) => (line.fields ?? line) as Record<string, unknown>).filter((fields) => fields.direction === "in");
  for (const fields of received) console.log(`stats in ${String(fields.kind)} mid ${String(fields.mid)}: jitterBufferMs ${String(fields.jitterBufferMs)}`);
  console.log(`samples and stats lines in ${out}`);
} catch (error) {
  if (!(error instanceof NoVerdict)) throw error;
  console.log(`no verdict: ${error.message}`);
  verdict = 2;
} finally {
  for (const member of [sharer, watcher]) member.quit();
}
process.exitCode = verdict;
