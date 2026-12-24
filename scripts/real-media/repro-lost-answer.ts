// The road to 1.0, ticket 05's check on a deployed instance: a tab whose socket goes dead
// just as an answer is on its way shares and watches again with no reload. Not a test: it
// calls Cloudflare's media server, which `pnpm test` never does.
//
//   nix-shell --run 'node scripts/real-media/repro-lost-answer.ts --steady <invite file> --second <invite file> \
//     --watcher <invite file> --sharer <invite file>'
//
// Four members (`member.ts`, fake webcams) in one room, in two halves that run at once:
//
// - **The watcher** watches Steady's webcam, then Second's, and its socket goes dead as the
//   offer reaches it (`pulled`), then, after a reload, as its answer leaves (`answer`). With
//   no other press, both pictures must decode frames again: the page replaces its receiving
//   connection once it is back on a socket.
// - **The sharer** presses Share webcam, and its socket goes dead as the instance's
//   `published` arrives, then, after a reload, as `connected` does. Steady must be offered no
//   webcam that nobody sends, and the sharer's next press must go live and decode at Steady.
//
// The page's own code runs untouched. Its sockets are wrapped (`WRAP`), so one can stop
// passing anything either way from a named message on, as a dropped network does.
//
// It prints a line a case, with how long each took, and exits 0 when all four are green, 1
// when one is RED, and 2 when the rig itself failed, so there is no verdict.
//
// Needs a display: start scripts/real-media/desktop.sh and pass its DISPLAY and
// PULSE_SERVER in the environment.

import { parseArgs } from "node:util";
import { has, Member, NoVerdict, READ, type Reading } from "./driver.ts";

const { values: options } = parseArgs({
  options: {
    steady: { type: "string" },
    second: { type: "string" },
    watcher: { type: "string" },
    sharer: { type: "string" },
  },
});
const { steady: steadyFile, second: secondFile, watcher: watcherFile, sharer: sharerFile } = options;
if (!steadyFile || !secondFile || !watcherFile || !sharerFile) {
  console.error(
    "usage: node scripts/real-media/repro-lost-answer.ts --steady <invite file> --second <invite file> --watcher <invite file> --sharer <invite file>",
  );
  process.exit(2);
}

const wait = (ms: number) => new Promise((wake) => setTimeout(wake, ms));
const sharing = has("Stop sharing your webcam");
const watch = (name: string) => has(`Watch ${name}’s webcam`);

/**
 * Wraps the page's next sockets, then ends the one it has so it opens such a one.
 * `__cut.in` or `__cut.out` names the media message, from the instance or from the page,
 * that is lost with everything after it on that socket.
 */
const WRAP = `(() => {
  if (window.__cut) return true;
  const cut = (window.__cut = { in: null, out: null, hits: 0, wrapped: 0 });
  const dead = new WeakSet();
  const wrapped = new WeakSet();
  const add = window.EventTarget.prototype.addEventListener;
  const send = window.WebSocket.prototype.send;
  window.WebSocket.prototype.addEventListener = function (type, heard, ...rest) {
    if (type !== "message") return add.call(this, type, heard, ...rest);
    wrapped.add(this);
    cut.wrapped += 1;
    return add.call(this, type, (event) => {
      if (dead.has(this)) return;
      const message = JSON.parse(event.data);
      if (cut.in && message.type === "media" && message.change?.type === cut.in) { cut.in = null; cut.hits += 1; dead.add(this); return; }
      heard(event);
    }, ...rest);
  };
  window.WebSocket.prototype.send = function (data, ...rest) {
    if (dead.has(this)) return;
    if (!wrapped.has(this)) { this.close(); return; }
    const message = cut.out ? JSON.parse(data) : null;
    if (message?.type === "media" && message.request?.type === cut.out) { cut.out = null; cut.hits += 1; dead.add(this); return; }
    return send.call(this, data, ...rest);
  };
  return true;
})()`;

/** Has `member`'s page on a wrapped socket, with the room brought by it. */
async function wrap(member: Member) {
  await member.eval(WRAP);
  await member.until("window.__cut.wrapped > 0", 15_000, "opened a socket the script can cut");
  await wait(1500);
}

/** How many of `member`'s incoming pictures decode frames over the next `ms`. */
async function pictures(member: Member, ms = 1500): Promise<number> {
  const before = await member.eval<Reading[]>(READ);
  await wait(ms);
  const after = await member.eval<Reading[]>(READ);
  return after.flatMap((reading, index) =>
    reading.inbound.filter((stream) => {
      const was = before[index]?.inbound.find((other) => other.ssrc === stream.ssrc);
      return stream.frames > (was?.frames ?? 0);
    }),
  ).length;
}

/** Waits up to `ms` until `member` decodes `count` pictures; the seconds it took, or null. */
async function decodes(member: Member, count: number, ms: number): Promise<number | null> {
  const from = Date.now();
  while (Date.now() - from < ms) if ((await pictures(member)) >= count) return (Date.now() - from) / 1000;
  return null;
}

let verdict = 0;
function say(name: string, green: boolean, detail: string) {
  if (!green) verdict = Math.max(verdict, 1);
  console.log(`${green ? "green" : "RED  "} ${name}: ${detail}`);
}

const steady = new Member("Steady05", steadyFile, "0,0");
const second = new Member("Second05", secondFile, "640,0");
const watcher = new Member("Watcher05", watcherFile, "1280,0");
const sharer = new Member("Sharer05", sharerFile, "0,500");
const members = [steady, second, watcher, sharer];

/** The watcher's half: the offer lost on its way in, then the answer on its way out. */
async function watching() {
  for (const [lost, way] of [["pulled", "in"], ["answer", "out"]] as const) {
    await wrap(watcher);
    await watcher.until(watch("Steady05"), 20_000, "saw Steady's webcam");
    await watcher.run(`watch "Steady05" webcam`);
    if ((await decodes(watcher, 1, 15_000)) === null) throw new NoVerdict("the first watch decoded nothing");
    await watcher.eval(`(window.__cut.${way} = "${lost}", true)`);
    await watcher.run(`watch "Second05" webcam`);
    await watcher.until("window.__cut.hits > 0", 15_000, `lost its ${lost}`);
    const took = await decodes(watcher, 2, 30_000);
    say(`a watch whose \`${lost}\` was lost`, took !== null, took === null ? "both pictures not back in 30 s" : `both pictures decode ${took.toFixed(1)} s after the cut`);
    if (lost === "pulled") await watcher.run("reload", 60_000);
  }
}

/** The sharer's half: `published` lost, then `connected`. */
async function sharingAgain() {
  for (const lost of ["published", "connected"]) {
    await wrap(sharer);
    await sharer.eval(`(window.__cut.in = "${lost}", true)`);
    await sharer.run("share webcam");
    await sharer.until("window.__cut.hits > 0", 15_000, `lost its ${lost}`);
    // Back on a socket: the page says it is reconnecting until then.
    await sharer.until(`document.body.innerText.includes("didn’t start") && !document.body.innerText.includes("Reconnecting")`, 30_000, "came back");
    await wait(2000);
    const left = await steady.eval<boolean>(watch("Sharer05"));
    const from = Date.now();
    await sharer.run("share webcam");
    const live = await sharer.until(sharing, 15_000, "went live").then(
      () => true,
      () => false,
    );
    let took: number | null = null;
    if (live) {
      await steady.until(watch("Sharer05"), 10_000, "saw the sharer's webcam");
      await steady.run(`watch "Sharer05" webcam`);
      if ((await decodes(steady, 1, 15_000)) !== null) took = (Date.now() - from) / 1000;
      await steady.run(`unwatch "Sharer05" webcam`);
    }
    const detail = left
      ? "still offered to the others with nothing sent"
      : !live
        ? "the next press did not go live"
        : took === null
          ? "live again, but nothing decoded"
          : `gone for the others, and live and decoded ${took.toFixed(1)} s after the next press`;
    say(`a share whose \`${lost}\` was lost`, !left && took !== null, detail);
    if (lost === "published") await sharer.run("reload", 60_000);
  }
}

const from = Date.now();
try {
  await Promise.all(members.map((member) => member.line(/ in the room at /, 60_000)));
  await Promise.all([steady, second].map((member) => member.run("share webcam")));
  await Promise.all([steady, second].map((member) => member.until(sharing, 30_000, "went live")));
  // Each half says its own verdict, so one that fails leaves the other's standing.
  for (const half of await Promise.allSettled([watching(), sharingAgain()])) if (half.status === "rejected") throw half.reason;
} catch (error) {
  if (!(error instanceof NoVerdict)) throw error;
  console.log(`no verdict: ${error.message}`);
  verdict = 2;
} finally {
  for (const member of members) member.quit();
}
console.log(`${((Date.now() - from) / 1000).toFixed(0)} s in all`);
process.exitCode = verdict;
