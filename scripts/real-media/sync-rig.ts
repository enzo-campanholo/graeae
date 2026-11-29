// The recording and reading behind `sync-69.ts` and `sync-p2p.ts`: two virtual desktops,
// each with its own sound server, one ffmpeg recording a small square of each screen and
// each desktop's sound on one clock, and where each flash and each beep starts in them.
// Not a test.

import { execFileSync, spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { NoVerdict } from "./driver.ts";

const wait = (ms: number) => new Promise((wake) => setTimeout(wake, ms));

export type Desktop = { display: string; pulse: string };
export function startDesktop(display: string): Desktop {
  const printed = execFileSync("scripts/real-media/desktop.sh", ["start", display, "1920x1080"], { encoding: "utf8" });
  const pulse = /PULSE_SERVER=(\S+)/.exec(printed)?.[1];
  if (!pulse) throw new NoVerdict(`desktop ${display} printed no PULSE_SERVER: ${printed}`);
  return { display, pulse };
}
export const stopDesktop = (display: string) => execFileSync("scripts/real-media/desktop.sh", ["stop", display]);

/** Where on its desktop a 64x64 square is read: around a point, kept on the screen. */
export type Spot = { x: number; y: number };
export const SQUARE = 64;
export const corner = ({ x, y }: Spot) => `${Math.max(0, Math.min(1920 - SQUARE, x - SQUARE / 2))},${Math.max(0, Math.min(1080 - SQUARE, y - SQUARE / 2))}`;

export type Recording = { sharerPicture: string; sharerSound: string; watcherPicture: string; watcherSound: string };

/**
 * One recording of both desktops on one clock, into `out`: four files of ffmpeg's metadata
 * lines. It runs until `stop` resolves.
 */
export async function record(ffmpeg: string, out: string, name: string, spots: [Spot, Spot], desktops: [Desktop, Desktop], stop: Promise<unknown>): Promise<Recording> {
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
  await stop;
  process_.stdin.end("q");
  const code = await exited;
  writeFileSync(join(out, `${name}-ffmpeg.log`), errors);
  if (code !== 0) throw new NoVerdict(`ffmpeg exited ${code}: ${errors.slice(-500)}`);
  return files;
}

/** A recording that runs for `ms`. */
export const recordFor = (ffmpeg: string, out: string, name: string, spots: [Spot, Spot], desktops: [Desktop, Desktop], ms: number) => record(ffmpeg, out, name, spots, desktops, wait(ms));

/** ffmpeg's metadata lines: each frame's time, in seconds, and its value of `key`. */
export function points(file: string, key: string): Array<{ t: number; v: number }> {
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
export function onsets(series: Array<{ t: number; v: number }>, above: number): number[] {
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
const median = (values: number[]) => quantile([...values].sort((a, b) => a - b), 0.5);
export function summary(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  if (sorted.length === 0) return { n: 0 };
  const round = (ms: number) => Math.round(ms * 10) / 10;
  return { n: sorted.length, median: round(quantile(sorted, 0.5)), p10: round(quantile(sorted, 0.1)), p90: round(quantile(sorted, 0.9)), min: round(sorted[0]!), max: round(sorted.at(-1)!) };
}

/** Each flash's beep: the nearest start of sound within 400 ms; its start minus the flash's, in ms. */
export function offsets(flashes: number[], beeps: number[]): number[] {
  return flashes.flatMap((flash) => {
    const beep = beeps.reduce<number | null>((best, b) => (best === null || Math.abs(b - flash) < Math.abs(best - flash) ? b : best), null);
    return beep !== null && Math.abs(beep - flash) < 0.4 ? [(beep - flash) * 1000] : [];
  });
}

/** For each of the watcher's flashes, how long after the sharer's last one before it, in ms (a flash a second). */
export function latencies(sharer: number[], watcher: number[]): number[] {
  return watcher.flatMap((w) => {
    const s = sharer.filter((t) => t < w).at(-1);
    return s !== undefined && w - s < 1 ? [(w - s) * 1000] : [];
  });
}

/**
 * What a recording shows, over the flashes from `from` to `to` (seconds of the wall clock;
 * all of it by default): on each desktop, each beep's start minus its flash's, in ms; and
 * how long a flash and a beep take from the sharer's desktop to the watcher's.
 */
export function read(files: Recording, from = -Infinity, to = Infinity) {
  const inside = (times: number[]) => times.filter((t) => t >= from && t <= to);
  const flashes = (file: string) => onsets(points(file, "lavfi.signalstats.YAVG"), 128);
  const beeps = (file: string) => onsets(points(file, "lavfi.astats.Overall.Peak_level"), -30);
  const sharer = { flashes: flashes(files.sharerPicture), beeps: beeps(files.sharerSound) };
  const watcher = { flashes: flashes(files.watcherPicture), beeps: beeps(files.watcherSound) };
  const sharerOffsets = offsets(inside(sharer.flashes), sharer.beeps);
  const watcherOffsets = offsets(inside(watcher.flashes), watcher.beeps);
  return {
    counts: { sharerFlashes: inside(sharer.flashes).length, sharerBeeps: inside(sharer.beeps).length, watcherFlashes: inside(watcher.flashes).length, watcherBeeps: inside(watcher.beeps).length },
    sharerSoundAfterPicture: summary(sharerOffsets),
    watcherSoundAfterPicture: summary(watcherOffsets),
    /** The watcher's figure minus the sharer's, by their medians: what the share itself adds. */
    apart: sharerOffsets.length && watcherOffsets.length ? Math.round((median(watcherOffsets) - median(sharerOffsets)) * 10) / 10 : null,
    pictureLatency: summary(latencies(sharer.flashes, inside(watcher.flashes))),
    soundLatency: summary(latencies(sharer.beeps, inside(watcher.beeps))),
    /** Each of the watcher's flashes: when (s, wall clock) and its beep's start minus its own (ms). */
    watcherEach: inside(watcher.flashes).flatMap((flash) => offsets([flash], watcher.beeps).map((ms) => ({ at: flash, ms: Math.round(ms) }))),
  };
}
