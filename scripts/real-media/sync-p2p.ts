// The control for build ticket 69's sync check (`sync-69.ts`): the same flash and beep
// shared from one Chromium to another directly, one RTCPeerConnection on this machine, with
// no graeae and no media server. It shows what Chrome alone does to a shared tab's sound and
// picture, and checks the recording against a file whose flash and beep are together. Not
// a test, and it calls nothing outside this machine.
//
//   nix-shell --run 'FFMPEG=<ffmpeg with x11grab> XDO=<xdotool> node scripts/real-media/sync-p2p.ts \
//     [--out <dir>] [--seconds 30] [--variants file,grouped,split,split-250,grouped-250-none]'
//
// The desktops, the recording and the reading are `sync-rig.ts`'s, as `sync-69.ts` uses them.
// The sharer's Chromium (:95) shares content.html's sync tab with its sound, as graeae asks
// for it (no echo cancelling, noise suppression or gain control); the watcher's (:96) plays
// what it receives in one <video>, as graeae does. Each variant is a new connection, recorded
// from just before it opens for 10 s plus --seconds, and read twice: its first 10 s, and the
// rest.
//
//   file                  the watcher plays a WebM file with a flash and a beep together
//                         once a second (made with ffmpeg), not the share: the recording's
//                         own reading of sound and picture that are together
//   grouped|split[-<picture ms>[-<sound ms>|none|follow[<ms>]]]
//                         the share, with the sound in the picture's stream (as the sharer
//                         sends it: grouped) or in a stream of its own (as the media server
//                         offers it: split); and each receiver's `jitterBufferTarget` (none
//                         by default; the sound's is the picture's unless given). follow
//                         starts the sound's at the picture's and moves it each second so
//                         Chrome's own estimate puts the sound <ms> (default 15) behind
//                         the picture (grouped only: the estimate needs the group). That
//                         was graeae's first fix, dropped once Chrome's own lip sync moved
//                         the picture's delay against it through the media server; graeae
//                         steers from the receivers' statistics instead (`watch-delay.ts`)
//
// Each second of a share, the watcher also notes Chrome's estimate of how far the sound plays
// behind the picture (the inbound streams' estimatedPlayoutTimestamp, picture minus sound,
// which Chrome gives only when the two are grouped) and the sound's target.
//
// Everything it read goes into <out> (default .logs/sync-p2p-<UTC time>).

import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { chromium, type Browser, type Page } from "@playwright/test";
import { NoVerdict } from "./driver.ts";
import { type Desktop, read, record, type Spot, startDesktop, stopDesktop } from "./sync-rig.ts";

const { values: options } = parseArgs({
  options: {
    out: { type: "string", default: `.logs/sync-p2p-${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}` },
    seconds: { type: "string", default: "30" },
    variants: { type: "string", default: "file,grouped,split,split-250,grouped-250-none" },
  },
});
const HERE = dirname(fileURLToPath(import.meta.url));
const out = resolve(options.out!);
mkdirSync(out, { recursive: true });
const seconds = Number(options.seconds);
const ffmpeg = process.env.FFMPEG ?? "ffmpeg";
const xdotool = process.env.XDO ?? "xdotool";
const wait = (ms: number) => new Promise((wake) => setTimeout(wake, ms));
const utc = () => new Date().toISOString().slice(11, 19);
const TITLE = "Linux sync";
const STARTUP_S = 10;

type Variant = { name: string; file: boolean; group: boolean; video: number | null; audio: number | null; follow: number | null };
function variant(name: string): Variant {
  if (name === "file") return { name, file: true, group: false, video: null, audio: null, follow: null };
  const [shape, picture, sound] = name.split("-");
  if (shape !== "grouped" && shape !== "split") throw new Error(`no such variant: ${name}`);
  const ms = (value: string | undefined) => (value === undefined || value === "none" ? null : Number(value));
  const follow = sound?.startsWith("follow") ? Number(sound.slice("follow".length) || 15) : null;
  if (follow !== null && (shape !== "grouped" || ms(picture) === null)) throw new Error(`follow needs grouped and a picture target: ${name}`);
  return { name, file: false, group: shape === "grouped", video: ms(picture), audio: sound === undefined || follow !== null ? ms(picture) : ms(sound), follow };
}
const variants = options.variants!.split(",").filter(Boolean).map(variant);

// The file: black, with a white flash and a 1 kHz beep together for the first 80 ms of each
// second, and a quiet hum between, as content.html's sync has.
const file = join(out, "sync.webm");
execFileSync(ffmpeg, [
  "-hide_banner", "-loglevel", "error", "-y",
  "-f", "lavfi", "-i", "color=c=black:s=1280x720:r=60:d=600",
  "-f", "lavfi", "-i", "color=c=white:s=1280x720:r=60:d=600",
  "-f", "lavfi", "-i", "aevalsrc='if(lt(mod(t,1),0.08),0.5*sin(2*PI*1000*t),0.01*sin(2*PI*150*t))':s=48000:d=600",
  "-filter_complex", "[0:v][1:v]overlay=enable='lt(mod(t,1),0.08)'[v]",
  "-map", "[v]", "-map", "2:a", "-c:v", "libvpx", "-deadline", "realtime", "-b:v", "500k", "-c:a", "libopus", file,
]);

const PAGES: Record<string, string> = {
  "/sender": `<!doctype html><title>sender</title><button id="share">share</button><script>
    window.captured = null;
    document.querySelector("#share").onclick = async () => {
      window.captured = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 60, max: 60 } },
        audio: { channelCount: 2, echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        selfBrowserSurface: "exclude",
      });
    };
    const gathered = (pc) => new Promise((done) => { if (pc.iceGatheringState === "complete") done(); pc.onicegatheringstatechange = () => pc.iceGatheringState === "complete" && done(); });
    window.offer = async () => {
      window.pc?.close();
      const pc = (window.pc = new RTCPeerConnection());
      for (const track of window.captured.getTracks()) pc.addTransceiver(track, { direction: "sendonly", streams: [window.captured] });
      await pc.setLocalDescription(await pc.createOffer());
      await gathered(pc);
      return pc.localDescription.sdp;
    };
    window.accept = (sdp) => window.pc.setRemoteDescription({ type: "answer", sdp });
  </script>`,
  "/watcher": `<!doctype html><title>watcher</title><style>html,body{margin:0;height:100%;background:#000}video{width:100vw;height:100vh;object-fit:contain;display:block}</style><video autoplay playsinline></video><script>
    const video = document.querySelector("video");
    const gathered = (pc) => new Promise((done) => { if (pc.iceGatheringState === "complete") done(); pc.onicegatheringstatechange = () => pc.iceGatheringState === "complete" && done(); });
    window.playFile = () => { window.pc?.close(); window.pc = null; video.srcObject = null; video.src = "/sync.webm"; video.loop = true; return video.play(); };
    window.answer = async (sdp, group, videoTarget, audioTarget) => {
      window.pc?.close();
      video.removeAttribute("src");
      // Split: the sound gets a stream of its own, as the media server's offer gives it.
      if (!group) sdp = sdp.split(/(?=\\r?\\nm=)/).map((s) => (/^\\r?\\nm=audio/.test(s) ? s.replace(/msid:\\S+ /g, "msid:split-audio ") : s)).join("");
      const pc = (window.pc = new RTCPeerConnection());
      await pc.setRemoteDescription({ type: "offer", sdp });
      for (const t of pc.getTransceivers()) t.receiver.jitterBufferTarget = t.receiver.track.kind === "video" ? videoTarget : audioTarget;
      video.srcObject = new MediaStream(pc.getReceivers().map((r) => r.track));
      await pc.setLocalDescription(await pc.createAnswer());
      await gathered(pc);
      void video.play();
      window.trace = [];
      const sound = pc.getReceivers().find((r) => r.track.kind === "audio");
      const tick = setInterval(async () => {
        if (window.pc !== pc) return clearInterval(tick);
        const inbound = [...(await pc.getStats()).values()].filter((s) => s.type === "inbound-rtp");
        const playing = (kind) => inbound.find((s) => s.kind === kind)?.estimatedPlayoutTimestamp;
        const picture = playing("video"), heard = playing("audio");
        const behind = picture !== undefined && heard !== undefined ? picture - heard : null;
        if (window.following !== null && behind !== null && Math.abs(behind - window.following) >= 5)
          sound.jitterBufferTarget = Math.round(Math.max(0, Math.min(videoTarget, sound.jitterBufferTarget - (behind - window.following) / 2)));
        window.trace.push({ at: Date.now() / 1000, behind, target: sound.jitterBufferTarget });
      }, 1000);
      return pc.localDescription.sdp;
    };
    window.buffers = async () => {
      if (!window.pc) return [];
      const stats = [...(await window.pc.getStats()).values()];
      const playout = stats.find((s) => s.type === "media-playout");
      return stats.filter((s) => s.type === "inbound-rtp" && s.jitterBufferEmittedCount).map((s) => ({ kind: s.kind, target: window.pc.getTransceivers().find((t) => t.mid === s.mid)?.receiver.jitterBufferTarget ?? null, codec: stats.find((c) => c.id === s.codecId)?.mimeType, delay: s.jitterBufferDelay, emitted: s.jitterBufferEmittedCount, ...(s.kind === "audio" && playout ? { playoutDelay: playout.totalPlayoutDelay, playoutSamples: playout.totalSamplesCount } : {}) }));
    };
    window.spot = () => ({ x: Math.round(screenX + (outerWidth - innerWidth) / 2 + innerWidth / 2), y: Math.round(screenY + outerHeight - innerHeight + innerHeight / 2) });
  </script>`,
};
const server = createServer((request, response) => {
  const path = request.url?.split("?")[0] ?? "";
  if (path === "/content.html") return void response.writeHead(200, { "content-type": "text/html" }).end(readFileSync(join(HERE, "content.html")));
  if (path === "/sync.webm") return void response.writeHead(200, { "content-type": "video/webm" }).end(readFileSync(file));
  const page = PAGES[path];
  if (!page) return void response.writeHead(404).end();
  response.writeHead(200, { "content-type": "text/html" }).end(page);
});
await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
const base = `http://localhost:${(server.address() as { port: number }).port}`;

type Buffer = { kind: string; target: number | null; codec?: string; delay: number; emitted: number; playoutDelay?: number; playoutSamples?: number };
/** Over a stretch, each stream's mean jitter buffer delay, and the sound's playout delay after it. */
function held(before: Buffer[], after: Buffer[]) {
  return after.map((now) => {
    const then = before.find((b) => b.kind === now.kind);
    const emitted = now.emitted - (then?.emitted ?? 0);
    const playoutSamples = (now.playoutSamples ?? 0) - (then?.playoutSamples ?? 0);
    return {
      kind: now.kind,
      codec: now.codec,
      target: now.target,
      mean: emitted > 0 ? Math.round((1000 * (now.delay - (then?.delay ?? 0))) / emitted) : null,
      ...(playoutSamples > 0 ? { playout: Math.round((1000 * ((now.playoutDelay ?? 0) - (then?.playoutDelay ?? 0))) / playoutSamples) } : {}),
    };
  });
}

const desktops: Desktop[] = [];
const browsers: Browser[] = [];
try {
  desktops.push(startDesktop(":95"), startDesktop(":96"));
  const launch = async (desktop: Desktop, args: string[]) => {
    const browser = await chromium.launch({
      headless: false,
      executablePath: process.env.GRAEAE_CHROMIUM || undefined,
      ignoreDefaultArgs: ["--mute-audio"],
      // Host candidates as addresses, not mDNS names: nothing on a bare desktop resolves those.
      args: ["--window-position=0,0", "--window-size=1920,1080", "--autoplay-policy=no-user-gesture-required", "--disable-features=WebRtcHideLocalIpsWithMdns", ...args],
      env: { ...process.env, DISPLAY: desktop.display, PULSE_SERVER: desktop.pulse },
    });
    browsers.push(browser);
    return browser;
  };
  const sharerBrowser = await launch(desktops[0]!, [`--auto-select-tab-capture-source-by-title=${TITLE}`]);
  const watcherBrowser = await launch(desktops[1]!, []);
  const sharerContext = await sharerBrowser.newContext({ viewport: null });
  const sender = await sharerContext.newPage();
  await sender.goto(`${base}/sender`);
  // The tab to share, in a window of its own over the sender's, 1280x720 at the top left.
  const opening = sharerContext.waitForEvent("page");
  await sender.evaluate(`window.open(${JSON.stringify(`${base}/content.html?kind=sync&title=${encodeURIComponent(TITLE)}`)}, "_blank", "popup")`);
  const content: Page = await opening;
  await content.waitForLoadState();
  await content.mouse.click(10, 10);
  execFileSync(xdotool, ["search", "--sync", "--name", `^${TITLE} - Chromium$`, "windowsize", "%@", "1280", "720", "windowmove", "%@", "0", "0", "windowraise", "%@"], { env: { ...process.env, DISPLAY: desktops[0]!.display } });
  await sender.click("#share");
  await sender.waitForFunction("window.captured !== null", undefined, { timeout: 30_000 });
  execFileSync(xdotool, ["search", "--name", `^${TITLE} - Chromium$`, "windowraise", "%@"], { env: { ...process.env, DISPLAY: desktops[0]!.display } });
  const tracks = await sender.evaluate("window.captured.getTracks().map((t) => t.kind)");
  console.log(`${utc()} the sharer captures ${JSON.stringify(tracks)}`);

  const watcher = await (await watcherBrowser.newContext({ viewport: null })).newPage();
  await watcher.goto(`${base}/watcher`);
  const spots: [Spot, Spot] = [{ x: 640, y: 380 }, (await watcher.evaluate("window.spot()")) as Spot];

  const results: Record<string, unknown> = {};
  for (const v of variants) {
    let stop: () => void = () => undefined;
    const recording = record(ffmpeg, out, v.name, spots, [desktops[0]!, desktops[1]!], new Promise<void>((done) => (stop = done)));
    await wait(1000);
    const opened = Date.now() / 1000;
    if (v.file) await watcher.evaluate("window.playFile()");
    else {
      const offer = (await sender.evaluate("window.offer()")) as string;
      await watcher.evaluate(`window.following = ${v.follow}`);
      const answer = (await watcher.evaluate(`window.answer(${JSON.stringify(offer)}, ${v.group}, ${v.video}, ${v.audio})`)) as string;
      await sender.evaluate(`window.accept(${JSON.stringify(answer)})`);
    }
    await wait(STARTUP_S * 1000);
    console.log(`  connection: ${String(await watcher.evaluate("window.pc ? window.pc.connectionState : \"none\""))}`);
    const before = (await watcher.evaluate("window.buffers()")) as Buffer[];
    await wait(seconds * 1000);
    const after = (await watcher.evaluate("window.buffers()")) as Buffer[];
    stop();
    const files = await recording;
    const startup = read(files, opened, opened + STARTUP_S);
    const steady = read(files, opened + STARTUP_S, Infinity);
    const trace = (await watcher.evaluate("window.trace ?? []")) as Array<{ at: number; behind: number | null; target: number | null }>;
    results[v.name] = { variant: v, startup, steady, buffers: held(before, after), trace };
    console.log(`${utc()} ${v.name}: ${JSON.stringify({ video: v.video, audio: v.audio, group: v.group })}`);
    console.log(`  first ${STARTUP_S} s: sound after picture, the watcher's minus the sharer's ${startup.apart} ms; each flash ${JSON.stringify(startup.watcherEach.map((e) => e.ms))}`);
    console.log(`  after: sound after picture, ms: sharer ${JSON.stringify(steady.sharerSoundAfterPicture)}; watcher ${JSON.stringify(steady.watcherSoundAfterPicture)}; watcher minus sharer ${steady.apart}`);
    console.log(`  after: sharer to watcher, ms: picture ${JSON.stringify(steady.pictureLatency)}; sound ${JSON.stringify(steady.soundLatency)}`);
    console.log(`  the watcher's buffers, ms: ${JSON.stringify(held(before, after))}`);
    console.log(`  Chrome's estimate of the sound behind the picture, and the sound's target, each second: ${JSON.stringify(trace.map((s) => [s.behind, s.target]))}`);
  }
  writeFileSync(join(out, "results.json"), `${JSON.stringify(results, null, 2)}\n`);
  console.log(`everything it read is in ${out}`);
} catch (error) {
  if (!(error instanceof NoVerdict)) throw error;
  console.log(`no verdict: ${error.message}`);
  process.exitCode = 2;
} finally {
  for (const browser of browsers) await browser.close().catch(() => undefined);
  server.close();
  for (const desktop of desktops) stopDesktop(desktop.display);
}
