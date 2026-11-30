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
// adds; how long a flash and a beep take to go from the sharer to the watcher; the
// watcher's jitter buffers over the phase (mean, target and minimum delay, and the sound's
// playout delay after its buffer); and, each second from the watch, both targets and how much
// of the sound the watcher stretched, squeezed or filled in (steering.json). Everything it
// read goes into <out> (default
// .logs/sync-69-<UTC time>).
//
// Two changes to try, on the watcher only, from before graeae steered the sound itself
// (`watch-delay.ts`), which now moves the sound's target again within a second:
//   --sound <ms>|none  the sound's `jitterBufferTarget` once watching, in place of graeae's
//                      (none: the browser's own); the picture keeps graeae's
//   --group            puts every sound the media server offers in its first picture's
//                      stream (`a=msid`), which brings in Chrome's own lip sync; graeae leaves them apart
//
// Exit 0: in graeae's own phase the watcher's sound sits with its picture: never before
// where a video file's does on this rig, and no more than 30 ms after (`IN_SYNC_MS`).
// Exit 1: it does not. Exit 2: the rig itself failed, so no verdict.

import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { has, Member, NoVerdict } from "./driver.ts";
import { corner, type Desktop, read, recordFor, type Spot, SQUARE, startDesktop, stopDesktop } from "./sync-rig.ts";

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
/**
 * Where the watcher's sound counts as with its picture, in the watcher's minus the
 * sharer's: a video file whose flash and beep are together, which Chrome plays on the
 * watcher's desktop, reads +41..+49 here (`sync-p2p.ts`'s `file`), since the sharer's tab
 * shows its flash a little after its beep. So not under that (the sound early), and no
 * more than 30 ms over it.
 */
const IN_SYNC_MS = { from: 40, to: 80 };

/** A button by its accessible label or its text, as `linux-partner.sh` finds them. */
const button = (name: string) => `[...document.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") ?? b.textContent.trim()) === ${JSON.stringify(name)})`;

/** Each stream the watcher receives: its jitter buffer's running totals, and its receiver's target. */
type Buffer = { kind: string; target: number | null; delay: number; targetDelay: number; minimumDelay: number; emitted: number; playoutDelay?: number; playoutSamples?: number };
const BUFFERS =
  "(async () => { const c = window.__realMedia.connections.filter((c) => c.connectionState !== 'closed' && c.currentRemoteDescription?.type === 'offer').at(-1); if (!c) return []; const stats = [...(await c.getStats()).values()]; const playout = stats.find((s) => s.type === 'media-playout'); return stats.filter((s) => s.type === 'inbound-rtp' && s.jitterBufferEmittedCount).map((s) => ({ kind: s.kind, target: c.getTransceivers().find((t) => t.mid === s.mid)?.receiver.jitterBufferTarget ?? null, delay: s.jitterBufferDelay, targetDelay: s.jitterBufferTargetDelay, minimumDelay: s.jitterBufferMinimumDelay, emitted: s.jitterBufferEmittedCount, ...(s.kind === 'audio' && playout ? { playoutDelay: playout.totalPlayoutDelay, playoutSamples: playout.totalSamplesCount } : {}) })); })()";
/**
 * One second of the watched sound: when it ended (the watcher's clock), both receivers'
 * targets, and of the second's sound, how many ms the receiver added and took out by
 * stretching and squeezing it, and how many it filled in for packets that were missing.
 */
type Second = { at: number; sound: number | null; picture: number | null; stretched: number; concealed: number };
const STEERING =
  "(() => { const seconds = []; window.__steering = seconds; let then = null; setInterval(async () => { const c = window.__realMedia.connections.filter((c) => c.connectionState !== 'closed' && c.currentRemoteDescription?.type === 'offer').at(-1); if (!c) return; const stats = [...(await c.getStats()).values()]; const sound = stats.find((s) => s.type === 'inbound-rtp' && s.kind === 'audio'); if (!sound) return; const target = (kind) => c.getTransceivers().find((t) => t.receiver.track.kind === kind && t.currentDirection !== 'inactive')?.receiver.jitterBufferTarget ?? null; const now = { received: sound.totalSamplesReceived, stretched: sound.insertedSamplesForDeceleration + sound.removedSamplesForAcceleration, concealed: sound.concealedSamples }; if (then && now.received > then.received) { const ms = (field) => Math.round(((now[field] - then[field]) / (now.received - then.received)) * 1000); seconds.push({ at: Date.now(), sound: target('audio'), picture: target('video'), stretched: ms('stretched'), concealed: ms('concealed') }); } then = now; }, 1000); return true; })()";
const SECONDS = "window.__steering";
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
  // From here on, each second: both targets, and what the sound's receiver stretched,
  // squeezed and filled in since the second before (SECONDS reads them back).
  await watcher.eval(STEERING);
  const marks: Array<{ at: number; phase: string }> = [];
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
      marks.push({ at: await watcher.eval<number>("Date.now()"), phase: name });
      await watcher.run(command);
      // The jitter buffer takes a few seconds to move to a new target.
      await wait(8000);
    }
    console.log(`${utc()} ${name}: recording ${seconds} s`);
    const before = await watcher.eval<Buffer[]>(BUFFERS);
    const files = await recordFor(ffmpeg, out, name, spots, [desktops[0]!, desktops[1]!], seconds * 1000);
    const after = await watcher.eval<Buffer[]>(BUFFERS);
    console.log(`  the watcher's jitter buffers, ms: ${JSON.stringify(held(before, after))}`);
    const result = read(files);
    results[name] = result;
    const { sharerSoundAfterPicture: s, watcherSoundAfterPicture: w } = result;
    const { apart } = result;
    console.log(`  counts ${JSON.stringify(result.counts)}`);
    console.log(`  sound after picture, ms: sharer ${JSON.stringify(s)}; watcher ${JSON.stringify(w)}; watcher minus sharer ${apart}`);
    console.log(`  sharer to watcher, ms: picture ${JSON.stringify(result.pictureLatency)}; sound ${JSON.stringify(result.soundLatency)}`);
    if (name === "own") {
      if (apart === null || s.n < seconds / 2 || w.n < seconds / 2) throw new NoVerdict(`too few flashes with their beeps: ${JSON.stringify(result.counts)}`);
      verdict = apart >= IN_SYNC_MS.from && apart <= IN_SYNC_MS.to ? 0 : 1;
      console.log(`  → the watcher's sound is ${verdict === 0 ? "" : "NOT "}with its picture: ${apart} ms, of ${IN_SYNC_MS.from}..${IN_SYNC_MS.to}`);
    }
  }
  const steering = await watcher.eval<Second[]>(SECONDS);
  writeFileSync(join(out, "steering.json"), `${JSON.stringify({ marks, seconds: steering }, null, 2)}\n`);
  console.log("the watcher's sound, each second from the watch (sound target, picture target, ms of it stretched + squeezed, ms filled in):");
  console.log(`  ${steering.map((s) => `${s.sound}/${s.picture} ${s.stretched}${s.concealed ? ` FILLED ${s.concealed}` : ""}`).join(" | ")}`);
  for (const { at, phase } of marks) console.log(`  ${phase} from second ${steering.findIndex((s) => s.at >= at)}`);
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
