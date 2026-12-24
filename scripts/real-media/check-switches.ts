// The road to 1.0, tickets 12 and 13 on a deployed instance: a live webcam goes to another
// camera, and a live screen share to another source, inside the share, while someone watches.
// Not a test: it calls Cloudflare's media server, which `pnpm test` never does.
//
//   nix-shell --run 'XDO=<xdotool> node scripts/real-media/check-switches.ts --sharer <invite file> --viewer <invite file>'
//
// Two members (`member.ts`): the sharer, with three of Chromium's test cameras and a picker
// that takes a tab of its own content, and the viewer, who watches both shares with the
// screen in focus. What the viewer decodes is read each time, picture and tone:
//
// 1. A game with a 440 Hz tone becomes a larger one with 660 Hz, on the same stream.
// 2. Closing the game's window then ends nothing.
// 3. A source with no sound: the viewer hears nothing for 40 seconds, over the 30 after which
//    the media server drops a track that receives no packets. Meanwhile the webcam goes to its
//    third camera (Chromium's second sends no frames) and back.
// 4. A game with a tone of 880 Hz: heard, so the silence kept the track.
// 5. The sharer leaves with both shares live: neither is offered to the viewer any more.
//
// It prints a line a step, and exits 0 when all are green, 1 when one is RED, and 2 when the
// rig itself failed. Needs a display: see repro-lost-answer.ts.

import { parseArgs } from "node:util";
import { has, Member, NoVerdict } from "./driver.ts";

const { values: options } = parseArgs({ options: { sharer: { type: "string" }, viewer: { type: "string" } } });
if (!options.sharer || !options.viewer) {
  console.error("usage: node scripts/real-media/check-switches.ts --sharer <invite file> --viewer <invite file>");
  process.exit(2);
}

const wait = (ms: number) => new Promise((wake) => setTimeout(wake, ms));
const TITLE = "graeae-switches";
const SHARER = "Sharer13";

interface Picture {
  ssrc: number;
  frames: number;
  size: string;
}
/** What the page receives now: its pictures, and the loudest tone of each sound over a moment, in Hz (0 for none). */
interface Received {
  pictures: Picture[];
  sounds: { ssrc: number; packets: number }[];
  tones: number[];
}
const RECEIVED = `(async () => {
  const pictures = [], sounds = [], tones = [];
  for (const c of window.__realMedia.connections) {
    if (c.connectionState === "closed") continue;
    for (const s of (await c.getStats()).values()) {
      if (s.type !== "inbound-rtp") continue;
      if (s.kind === "video") pictures.push({ ssrc: s.ssrc, frames: s.framesDecoded ?? 0, size: s.frameWidth + "x" + s.frameHeight });
      else sounds.push({ ssrc: s.ssrc, packets: s.packetsReceived ?? 0 });
    }
    for (const t of c.getTransceivers()) {
      if (t.currentDirection !== "recvonly" || t.receiver.track.kind !== "audio") continue;
      const context = new AudioContext({ sampleRate: 48000 });
      const heard = context.createAnalyser();
      heard.fftSize = 16384;
      heard.smoothingTimeConstant = 0;
      context.createMediaStreamSource(new MediaStream([t.receiver.track])).connect(heard);
      await new Promise((wake) => setTimeout(wake, 600));
      const levels = new Float32Array(heard.frequencyBinCount);
      heard.getFloatFrequencyData(levels);
      const top = levels.indexOf(Math.max(...levels));
      tones.push(levels[top] > -70 ? Math.round((top * 48000) / 16384) : 0);
      await context.close();
    }
  }
  return { pictures, sounds, tones };
})()`;
/** The labels of the pictures the page sends. */
const SENT = `window.__realMedia.connections.filter((c) => c.connectionState !== "closed").flatMap((c) => c.getSenders()).filter((s) => s.track?.kind === "video").map((s) => s.track.label)`;

let verdict = 0;
function say(name: string, green: boolean, detail: string) {
  if (!green) verdict = Math.max(verdict, 1);
  console.log(`${green ? "green" : "RED  "} ${name}: ${detail}`);
}

const sharer = new Member(SHARER, options.sharer, "0,0", ["--webcam", "3", "--pick", `tab:${TITLE}`]);
const viewer = new Member("Viewer13", options.viewer, "900,0");
const members = [sharer, viewer];

/** The viewer's streams that decode frames over the next moment, and the tones it hears. */
async function sees() {
  const before = await viewer.eval<Received>(RECEIVED);
  await wait(1000);
  const after = await viewer.eval<Received>(RECEIVED);
  const live = after.pictures.filter((picture) => picture.frames > (before.pictures.find(({ ssrc }) => ssrc === picture.ssrc)?.frames ?? picture.frames));
  const packets = after.sounds.reduce((sum, { ssrc, packets }) => sum + packets - (before.sounds.find((sound) => sound.ssrc === ssrc)?.packets ?? packets), 0);
  return { live, tones: after.tones, packets };
}
const told = ({ live, tones, packets }: Awaited<ReturnType<typeof sees>>) =>
  `${live.map(({ ssrc, size, frames }) => `${size} (stream ${ssrc}, ${frames} frames)`).join(" and ") || "no picture"}, tone ${tones.join(", ") || "none"} Hz, ${packets} sound packets`;
const isTone = (tones: number[], hz: number) => tones.length === 1 && Math.abs(tones[0]! - hz) < 12;
const inFocus = () => viewer.eval<boolean>(has("Show watched shares"));

const from = Date.now();
try {
  await Promise.all(members.map((member) => member.line(/ in the room at /, 60_000)));
  await sharer.run(`content game ${TITLE} 1280x720 0,0 30 440`);
  await sharer.run("share screen");
  await sharer.until(has("Stop sharing your screen"), 30_000, "shared its screen");
  await sharer.run("share webcam");
  await sharer.until(has("Stop sharing your webcam"), 30_000, "shared its webcam");
  await viewer.until(has(`Watch ${SHARER}’s screen`), 15_000, "saw the screen share");
  await viewer.run(`watch "${SHARER}" screen`);
  await viewer.run(`watch "${SHARER}" webcam`);
  await wait(4000);
  await viewer.run(`focus "${SHARER}" screen`);
  const first = await sees();
  const streams = first.live.map(({ ssrc }) => ssrc).sort().join();
  const same = ({ live }: typeof first) => live.map(({ ssrc }) => ssrc).sort().join() === streams;
  if (first.live.length !== 2 || !isTone(first.tones, 440)) throw new NoVerdict(`the first pictures and tone did not come: ${told(first)}`);
  console.log(`      at first: ${told(first)}`);

  await sharer.run("change game 1600x900 0,0 30 660");
  await wait(3000);
  const larger = await sees();
  say("another screen, with its sound", same(larger) && isTone(larger.tones, 660) && (await inFocus()), told(larger));

  await sharer.run("closebefore");
  await wait(1500);
  const after = await sees();
  say("the first window closed", same(after) && isTone(after.tones, 660), told(after));

  await sharer.run("picksound off");
  await sharer.run("change game 1280x720 0,0 30 0");
  const silentFrom = Date.now();
  await wait(2500);
  const silent = await sees();
  const videoOnly = await sharer.eval<boolean>(`document.body.innerText.includes("Video only")`);
  say("a source with no sound", same(silent) && silent.tones.every((hz) => hz === 0) && silent.packets > 20 && videoOnly, `${told(silent)}; the sharer is told: ${videoOnly}`);

  const cameras = [];
  for (const camera of ["fake_device_2", "fake_device_0"]) {
    await sharer.run(`camera ${camera}`);
    await wait(2500);
    const now = await sees();
    const sent = await sharer.eval<string[]>(SENT);
    cameras.push({ camera, green: same(now) && sent.includes(camera), told: `${told(now)}; sent: ${sent.join(", ")}` });
  }
  for (const { camera, green, told } of cameras) say(`the webcam on ${camera}`, green, told);

  await wait(Math.max(0, 40_000 - (Date.now() - silentFrom)));
  await sharer.run("picksound on");
  await sharer.run("change game 1280x720 0,0 30 880");
  await wait(3000);
  const heard = await sees();
  say(`a sound again after ${Math.round((Date.now() - silentFrom) / 1000)} s of silence`, same(heard) && isTone(heard.tones, 880) && (await inFocus()), told(heard));

  members.splice(0, 1)[0]!.quit();
  const gone = await viewer
    .until(`!(${has(`Stop watching ${SHARER}’s screen`)}) && !(${has(`Stop watching ${SHARER}’s webcam`)}) && !(${has(`Watch ${SHARER}’s screen`)})`, 45_000, "saw both shares end")
    .then(() => true, () => false);
  say("leaving with both shares live", gone, gone ? "both ended for the viewer" : "still offered after 45 s");
} catch (error) {
  if (!(error instanceof NoVerdict)) throw error;
  console.log(`no verdict: ${error.message}`);
  verdict = 2;
} finally {
  for (const member of members) member.quit();
}
console.log(`${((Date.now() - from) / 1000).toFixed(0)} s in all`);
process.exitCode = verdict;
