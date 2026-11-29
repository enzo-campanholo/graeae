// Build ticket 69's sync check on a deployed instance: how far apart a watched screen
// share plays its sound and its picture, measured on the screen and the speakers rather
// than read from the browser. Not a test: it calls Cloudflare's media server, which
// `pnpm test` never does.
//
//   nix-shell --run 'FFMPEG=<ffmpeg with x11grab> XDO=<xdotool> node scripts/real-media/sync-69.ts \
//     --sharer <invite file> --watcher <invite file> [--sharer-name Sharer69] [--out <dir>] \
//     [--seconds 45] [--delays 0,400] [--sound <ms>|none] [--group]'
//
// FFMPEG needs x11grab and pulse (nixpkgs' ffmpeg-full; its plain ffmpeg has no x11grab):
// `nix-shell -p ffmpeg-full xdotool --run 'command -v ffmpeg xdotool'` prints both paths.
//
// It starts two virtual desktops (desktop.sh, :95 and :96), each with its own sound server,
// so the watcher's speakers hear only the share. The sharer opens content.html's sync (black,
// a white flash and a beep together once a second) in a tab titled "Linux sync", shares it
// with its sound on, and plays it on its own speakers as anyone sharing a tab does; the
// watcher ("Linux A", as the invite names it) watches it. One ffmpeg records both desktops at
// once on one clock: 64x64 pixels at 120 fps from the middle of the sharer's tab and of the
// watcher's picture of it, and each sound server's output, a millisecond at a time. A flash
// starts where the picture's brightness crosses half way; a beep where the sound rises past
// -30 dBFS.
//
// Phases of --seconds each on the watcher: graeae's own delay, then each of --delays (the
// real-media `delay` command, set live; `own` is graeae's own again). For each, on each
// desktop, the sound's start minus its flash's (positive: the sound comes after the
// picture), and the watcher's minus the sharer's, which takes out what the recording itself
// adds; how long a flash and a beep take to go from the sharer to the watcher; and the
// watcher's jitter buffers over the phase (mean, target and minimum delay, and the sound's
// playout delay after its buffer). Everything it read goes into <out> (default
// .logs/sync-69-<UTC time>).
//
// Two changes to try, on the watcher only:
//   --sound <ms>|none  the sound's `jitterBufferTarget` once watching, in place of graeae's
//                      (none: the browser's own); the picture keeps graeae's
//   --group            puts every sound the media server offers in its first picture's
//                      stream (`a=msid`), so Chrome's own A/V sync pairs them
//
// Exit 0: in graeae's own phase the watcher's sound sits within 20 ms of where the
// sharer's does. Exit 1: it does not. Exit 2: the rig itself failed, so no verdict.

import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { has, Member, NoVerdict } from "./driver.ts";

const { values: options } = parseArgs({
  options: {
    sharer: { type: "string" },
    watcher: { type: "string" },
    "sharer-name": { type: "string", default: "Sharer69" },
    out: { type: "string", default: `.logs/sync-69-${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}` },
    seconds: { type: "string", default: "45" },
    delays: { type: "string", default: "0,400" },
    group: { type: "boolean", default: false },
    sound: { type: "string" },
  },
});
if (!options.sharer || !options.watcher) {
  console.error("usage: node scripts/real-media/sync-69.ts --sharer <invite file> --watcher <invite file> [--sharer-name N] [--out <dir>] [--seconds 45] [--delays 0,400] [--sound <ms>|none] [--group]");
  process.exit(2);
}
const sharerName = options["sharer-name"]!;
const seconds = Number(options.seconds);
const delays = options.delays!.split(",").filter(Boolean);
const out = resolve(options.out!);
mkdirSync(out, { recursive: true });
const ffmpeg = process.env.FFMPEG ?? "ffmpeg";
const wait = (ms: number) => new Promise((wake) => setTimeout(wake, ms));
const utc = () => new Date().toISOString().slice(11, 19);
const TITLE = "Linux sync";
/** Within this, the watcher's sound counts as with its picture, as the sharer's is. */
const IN_SYNC_MS = 20;

/** A button by its accessible label or its text, as `linux-partner.sh` finds them. */
const button = (name: string) => `[...document.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") ?? b.textContent.trim()) === ${JSON.stringify(name)})`;

type Desktop = { display: string; pulse: string };
function startDesktop(display: string): Desktop {
  const printed = execFileSync("scripts/real-media/desktop.sh", ["start", display, "1920x1080"], { encoding: "utf8" });
  const pulse = /PULSE_SERVER=(\S+)/.exec(printed)?.[1];
  if (!pulse) throw new NoVerdict(`desktop ${display} printed no PULSE_SERVER: ${printed}`);
  return { display, pulse };
}
const stopDesktop = (display: string) => execFileSync("scripts/real-media/desktop.sh", ["stop", display]);

/** Where on its desktop a 64x64 square is read: around a point, kept on the screen. */
type Spot = { x: number; y: number };
const SQUARE = 64;
const corner = ({ x, y }: Spot) => `${Math.max(0, Math.min(1920 - SQUARE, x - SQUARE / 2))},${Math.max(0, Math.min(1080 - SQUARE, y - SQUARE / 2))}`;

/** One recording of both desktops on one clock, for `ms`: four files of ffmpeg's metadata lines. */
async function record(name: string, spots: [Spot, Spot], desktops: [Desktop, Desktop], ms: number) {
  const files = { sharerPicture: "", sharerSound: "", watcherPicture: "", watcherSound: "" };
  const inputs: string[] = [];
  const graph: string[] = [];
  desktops.forEach((desktop, i) => {
    const who = i === 0 ? "sharer" : "watcher";
    const picture = join(out, `${name}-${who}-picture.txt`);
    const sound = join(out, `${name}-${who}-sound.txt`);
    files[`${who}Picture`] = picture;
    files[`${who}Sound`] = sound;
    inputs.push("-thread_queue_size", "4096", "-f", "x11grab", "-framerate", "120", "-video_size", `${SQUARE}x${SQUARE}`, "-draw_mouse", "0", "-i", `${desktop.display}.0+${corner(spots[i]!)}`);
    inputs.push("-thread_queue_size", "4096", "-f", "pulse", "-server", desktop.pulse, "-sample_rate", "48000", "-channels", "1", "-fragment_size", "960", "-i", "graeae.monitor");
    graph.push(`[${2 * i}:v]signalstats,metadata=mode=print:key=lavfi.signalstats.YAVG:file=${picture}[v${i}]`);
    graph.push(
      `[${2 * i + 1}:a]asetnsamples=n=48:p=0,astats=metadata=1:reset=1:measure_perchannel=none:measure_overall=Peak_level,ametadata=mode=print:key=lavfi.astats.Overall.Peak_level:file=${sound}[a${i}]`,
    );
  });
  // -copyts keeps every input's own timestamps, which x11grab and pulse both take from the
  // wall clock, so the four streams line up.
  const args = ["-hide_banner", "-nostats", "-loglevel", "warning", "-copyts", ...inputs, "-filter_complex", graph.join(";"), "-map", "[v0]", "-map", "[a0]", "-map", "[v1]", "-map", "[a1]", "-f", "null", "-"];
  const process_ = spawn(ffmpeg, args, { stdio: ["pipe", "inherit", "pipe"] });
  let errors = "";
  process_.stderr.on("data", (chunk) => (errors += String(chunk)));
  const exited = new Promise<number | null>((done) => process_.on("exit", done));
  await wait(ms);
  process_.stdin.end("q");
  const code = await exited;
  writeFileSync(join(out, `${name}-ffmpeg.log`), errors);
  if (code !== 0) throw new NoVerdict(`ffmpeg exited ${code}: ${errors.slice(-500)}`);
  return files;
}

/** ffmpeg's metadata lines: each frame's time, in seconds, and its value of `key`. */
function points(file: string, key: string): Array<{ t: number; v: number }> {
  const found: Array<{ t: number; v: number }> = [];
  let t: number | null = null;
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const time = /pts_time:(\S+)/.exec(line);
    if (time) t = Number(time[1]);
    else if (t !== null && line.startsWith(`${key}=`)) {
      const value = line.slice(key.length + 1);
      found.push({ t, v: value === "-inf" ? -Infinity : Number(value) });
    }
  }
  return found;
}

/** The times something starts: the value goes past `above` after at least 300 ms under it. */
function onsets(series: Array<{ t: number; v: number }>, above: number): number[] {
  const starts: number[] = [];
  let lastOn = -Infinity;
  for (const { t, v } of series) {
    if (v <= above) continue;
    if (t - lastOn >= 0.3) starts.push(t);
    lastOn = t;
  }
  return starts;
}

const quantile = (sorted: number[], q: number) => sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(q * (sorted.length - 1))))]!;
function summary(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  if (sorted.length === 0) return { n: 0 };
  const round = (ms: number) => Math.round(ms * 10) / 10;
  return { n: sorted.length, median: round(quantile(sorted, 0.5)), p10: round(quantile(sorted, 0.1)), p90: round(quantile(sorted, 0.9)), min: round(sorted[0]!), max: round(sorted.at(-1)!) };
}

/** Each flash's beep: the nearest start of sound within 400 ms; its start minus the flash's, in ms. */
function offsets(flashes: number[], beeps: number[]): number[] {
  return flashes.flatMap((flash) => {
    const beep = beeps.reduce<number | null>((best, b) => (best === null || Math.abs(b - flash) < Math.abs(best - flash) ? b : best), null);
    return beep !== null && Math.abs(beep - flash) < 0.4 ? [(beep - flash) * 1000] : [];
  });
}

/** For each of the watcher's flashes, how long after the sharer's last one before it, in ms (a flash a second). */
function latencies(sharer: number[], watcher: number[]): number[] {
  return watcher.flatMap((w) => {
    const s = sharer.filter((t) => t < w).at(-1);
    return s !== undefined && w - s < 1 ? [(w - s) * 1000] : [];
  });
}

function read(files: Awaited<ReturnType<typeof record>>) {
  const flashes = (file: string) => onsets(points(file, "lavfi.signalstats.YAVG"), 128);
  const beeps = (file: string) => onsets(points(file, "lavfi.astats.Overall.Peak_level"), -30);
  const sharer = { flashes: flashes(files.sharerPicture), beeps: beeps(files.sharerSound) };
  const watcher = { flashes: flashes(files.watcherPicture), beeps: beeps(files.watcherSound) };
  const sharerOffsets = offsets(sharer.flashes, sharer.beeps);
  const watcherOffsets = offsets(watcher.flashes, watcher.beeps);
  return {
    counts: { sharerFlashes: sharer.flashes.length, sharerBeeps: sharer.beeps.length, watcherFlashes: watcher.flashes.length, watcherBeeps: watcher.beeps.length },
    sharerSoundAfterPicture: summary(sharerOffsets),
    watcherSoundAfterPicture: summary(watcherOffsets),
    pictureLatency: summary(latencies(sharer.flashes, watcher.flashes)),
    soundLatency: summary(latencies(sharer.beeps, watcher.beeps)),
  };
}

/** Each stream the watcher receives: its jitter buffer's running totals, and its receiver's target. */
type Buffer = { kind: string; target: number | null; delay: number; targetDelay: number; minimumDelay: number; emitted: number; playoutDelay?: number; playoutSamples?: number };
const BUFFERS =
  "(async () => { const c = window.__realMedia.connections.filter((c) => c.connectionState !== 'closed' && c.currentRemoteDescription?.type === 'offer').at(-1); if (!c) return []; const stats = [...(await c.getStats()).values()]; const playout = stats.find((s) => s.type === 'media-playout'); return stats.filter((s) => s.type === 'inbound-rtp' && s.jitterBufferEmittedCount).map((s) => ({ kind: s.kind, target: c.getTransceivers().find((t) => t.mid === s.mid)?.receiver.jitterBufferTarget ?? null, delay: s.jitterBufferDelay, targetDelay: s.jitterBufferTargetDelay, minimumDelay: s.jitterBufferMinimumDelay, emitted: s.jitterBufferEmittedCount, ...(s.kind === 'audio' && playout ? { playoutDelay: playout.totalPlayoutDelay, playoutSamples: playout.totalSamplesCount } : {}) })); })()";
/** Over a phase, each stream's mean, target and minimum jitter buffer delay, and the sound's playout delay after it. */
function held(before: Buffer[], after: Buffer[]) {
  return after.map((now) => {
    const then = before.find((b) => b.kind === now.kind);
    const emitted = now.emitted - (then?.emitted ?? 0);
    const per = (key: "delay" | "targetDelay" | "minimumDelay") => Math.round((1000 * (now[key] - (then?.[key] ?? 0))) / emitted);
    const playoutSamples = (now.playoutSamples ?? 0) - (then?.playoutSamples ?? 0);
    return {
      kind: now.kind,
      target: now.target,
      mean: per("delay"),
      targetDelay: per("targetDelay"),
      minimum: per("minimumDelay"),
      ...(playoutSamples > 0 ? { playout: Math.round((1000 * ((now.playoutDelay ?? 0) - (then?.playoutDelay ?? 0))) / playoutSamples) } : {}),
    };
  });
}

const desktops: Desktop[] = [];
const members: Member[] = [];
let verdict = 0;
try {
  desktops.push(startDesktop(":95"), startDesktop(":96"));
  const env = (desktop: Desktop) => ({ DISPLAY: desktop.display, PULSE_SERVER: desktop.pulse });
  const sharer = new Member(sharerName, options.sharer, "0,0", ["--pick", `tab:${TITLE}`, "--shots", out], env(desktops[0]!));
  const watcher = new Member("LinuxA", options.watcher, "0,0", ["--shots", out], env(desktops[1]!));
  members.push(sharer, watcher);
  await Promise.all(members.map((member) => member.line(/ in the room at /, 90_000)));
  // The tab sits over the sharer's own window, 1280x720 at the top left.
  await sharer.run(`content sync "${TITLE}" 1280x720 0,0`, 60_000);
  await wait(3000);
  await sharer.run("share screen", 60_000);
  await sharer.until(has("Stop sharing your screen"), 30_000, "went live");
  await sharer.eval(`(() => { const off = ${button("Turn your screen audio on")}; if (off) off.click(); return !!off; })()`);
  await sharer.run("raise");

  await watcher.until(`!!${button(`Watch ${sharerName}'s screen`)}`, 30_000, "saw the screen to watch");
  if (options.group) {
    // Every sound the media server offers joins the first picture's stream, so Chrome's own
    // A/V sync pairs them (each has a stream of its own otherwise).
    await watcher.eval(
      "(() => { const set = RTCPeerConnection.prototype.setRemoteDescription; RTCPeerConnection.prototype.setRemoteDescription = function (d) { if (d && d.type === 'offer' && d.sdp) { const stream = /m=video[\\s\\S]*?a=msid:(\\S+) /.exec(d.sdp)?.[1]; if (stream) d = { type: 'offer', sdp: d.sdp.split(/(?=\\r?\\nm=)/).map((s) => /^\\r?\\nm=audio/.test(s) ? s.replace(/msid:\\S+ /g, 'msid:' + stream + ' ') : s).join('') }; } return set.call(this, d); }; return true; })()",
    );
  }
  await watcher.run(`watch "${sharerName}" screen`);
  await watcher.until(has(`Stop watching ${sharerName}'s screen`), 30_000, "watched the screen");
  if (options.sound !== undefined) {
    // After graeae has set its own, on the pull that follows the watch.
    await wait(3000);
    // The sound gets its own target (none: as soon as it can), the picture keeps graeae's.
    await watcher.eval(
      `(() => { for (const c of window.__realMedia.connections) for (const t of c.getTransceivers()) if (t.receiver.track.kind === 'audio') t.receiver.jitterBufferTarget = ${options.sound === "none" ? "null" : Number(options.sound)}; return true; })()`,
    );
  }
  await wait(8000);
  // The middle of the largest picture the watcher plays, on its desktop.
  const spot = await watcher.eval<Spot | null>(
    "(() => { const v = [...document.querySelectorAll('video')].filter((v) => v.srcObject && v.videoWidth > 0).sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight)[0]; if (!v) return null; const r = v.getBoundingClientRect(); return { x: Math.round(screenX + (outerWidth - innerWidth) / 2 + r.x + r.width / 2), y: Math.round(screenY + outerHeight - innerHeight + r.y + r.height / 2) }; })()",
  );
  if (!spot) throw new NoVerdict("the watcher plays no picture");
  const spots: [Spot, Spot] = [{ x: 640, y: 380 }, spot];
  console.log(`${utc()} reading the sharer at ${corner(spots[0])} and the watcher at ${corner(spot)}, ${SQUARE}x${SQUARE}`);
  await sharer.run("shot sharer");
  await watcher.run("shot watcher");

  const results: Record<string, ReturnType<typeof read>> = {};
  // "own" in --delays is graeae's own again (`delay` with no value).
  const phases: Array<{ name: string; command: string | null }> = [{ name: "own", command: null }, ...delays.map((ms, i) => (ms === "own" ? { name: `own-${i + 2}`, command: "delay" } : { name: `delay-${ms}`, command: `delay ${ms}` }))];
  for (const { name, command } of phases) {
    if (command) {
      await watcher.run(command);
      // The jitter buffer takes a few seconds to move to a new target.
      await wait(8000);
    }
    console.log(`${utc()} ${name}: recording ${seconds} s`);
    const before = await watcher.eval<Buffer[]>(BUFFERS);
    const files = await record(name, spots, [desktops[0]!, desktops[1]!], seconds * 1000);
    const after = await watcher.eval<Buffer[]>(BUFFERS);
    console.log(`  the watcher's jitter buffers, ms: ${JSON.stringify(held(before, after))}`);
    const result = read(files);
    results[name] = result;
    const { sharerSoundAfterPicture: s, watcherSoundAfterPicture: w } = result;
    const apart = "median" in s && "median" in w ? Math.round((w.median! - s.median!) * 10) / 10 : null;
    console.log(`  counts ${JSON.stringify(result.counts)}`);
    console.log(`  sound after picture, ms: sharer ${JSON.stringify(s)}; watcher ${JSON.stringify(w)}; watcher minus sharer ${apart}`);
    console.log(`  sharer to watcher, ms: picture ${JSON.stringify(result.pictureLatency)}; sound ${JSON.stringify(result.soundLatency)}`);
    if (name === "own") {
      if (apart === null || s.n < seconds / 2 || w.n < seconds / 2) throw new NoVerdict(`too few flashes with their beeps: ${JSON.stringify(result.counts)}`);
      verdict = Math.abs(apart) <= IN_SYNC_MS ? 0 : 1;
      console.log(`  → the watcher's sound is ${verdict === 0 ? "within" : "NOT within"} ${IN_SYNC_MS} ms of where the sharer's is`);
    }
  }
  writeFileSync(join(out, "results.json"), `${JSON.stringify(results, null, 2)}\n`);
  console.log(`everything it read is in ${out}`);
} catch (error) {
  if (!(error instanceof NoVerdict)) throw error;
  console.log(`no verdict: ${error.message}`);
  verdict = 2;
} finally {
  for (const member of members) member.quit();
  await wait(5000);
  for (const desktop of desktops) stopDesktop(desktop.display);
}
process.exitCode = verdict;
