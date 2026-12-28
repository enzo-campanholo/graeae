// The real media client's negotiations, in a real Chromium, against a stand-in for the
// media server in the same page (`page/media-server.ts`): what Chrome does with each
// share, stop and restart on the sending connection, and each watch on the receiving
// one, which the fake media client never exercises and which only a deployed instance
// showed before (tickets 57 and 60). Nothing here calls Cloudflare; what
// the stand-in cannot show is in `docs/media-server.md`. Run by `pnpm test`, in the
// "media client" project of `playwright.config.ts`.

import { fileURLToPath } from "node:url";
import { expect, test, type Page } from "@playwright/test";
import { createServer, type ViteDevServer } from "vite";
import { SOUND_OVER_MOST_MS, SOUND_UNDER_MOST_MS, WATCH_DELAY_MS } from "../../src/app/lib/media/watch-delay.ts";
import type { CameraScalesSeen, CameraSeen, ScreenCornersSeen, ScreenGoneSeen, ScreenSeen, SourceEdgesSeen, StatsAcrossSeen, StatsLineSeen, StatsReplacedSeen, WatchesSeen, RunSeen, SteeredSeen, WatchSeen } from "./observations.ts";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));

let server: ViteDevServer;

test.beforeAll(async () => {
  // The page and the client's own modules, as the app's build would bundle them.
  server = await createServer({
    configFile: false,
    root: ROOT,
    logLevel: "error",
    server: { host: "127.0.0.1", port: 0, strictPort: false, hmr: false },
    define: { __GRAEAE_FAKE_MEDIA__: "false", __GRAEAE_BUILD__: JSON.stringify("loopback") },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  await server.listen();
});

test.afterAll(async () => {
  await server?.close();
});

async function scenario<Seen>(page: Page, call: string): Promise<Seen> {
  const address = server.resolvedUrls?.local[0];
  if (!address) throw new Error("the loopback page's server has no address");
  await page.goto(new URL("test/loopback/page/index.html", address).href);
  await expect(page).toHaveTitle("ready");
  return page.evaluate<Seen>(`loopback.${call}`);
}

test.describe.configure({ timeout: 90_000 });

test("fourteen shares in turn each go out, on one transport, and leave no more than two sections", async ({ page }) => {
  const seen = await scenario<RunSeen>(page, "sharesInTurn(14)");

  expect(seen.shares.map((share) => share.error)).toEqual(Array(14).fill(null));
  expect(seen.shares.every((share) => share.mid !== null && share.arrived)).toBe(true);
  // A stopped share's transceiver is let go of, and its encoder with it (ticket 57).
  expect(seen.shares.at(-1)!.liveSections).toBeLessThanOrEqual(2);
  // A new ufrag is a new transport, which the media server never connects (410).
  expect(new Set(seen.ufrags.sending).size).toBe(1);
});

test("a share after a refused one gets a mid and goes out", async ({ page }) => {
  const seen = await scenario<RunSeen>(page, "afterARefusedShare()");

  expect(seen.shares.map(({ mid, error, arrived }) => ({ mid: mid !== null, error, arrived }))).toEqual(
    Array(4).fill({ mid: true, error: null, arrived: true }),
  );
  expect(new Set(seen.ufrags.sending).size).toBe(1);
});

test("a share after an abandoned restart gets a mid and goes out", async ({ page }) => {
  const seen = await scenario<RunSeen>(page, "afterAnAbandonedRestart()");

  expect(seen.shares.map(({ mid, error, arrived }) => ({ mid: mid !== null, error, arrived }))).toEqual(
    Array(4).fill({ mid: true, error: null, arrived: true }),
  );
});

test("a watch the media server puts on an ended watch's section arrives, each connection on one transport", async ({ page }) => {
  const seen = await scenario<WatchSeen>(page, "watchOnAnEndedWatchsSection()");

  expect(seen.mid).toBe("0");
  // With no step from inactive in the tab: the section was the media server's from the start.
  expect(seen.answered).toBe("recvonly");
  expect(seen.quality).toBe("720p");
  expect(seen.shares.map((share) => share.error)).toEqual([null, null, null]);
  // The sending connection's restart is an ICE restart, with a ufrag of its own; the
  // receiving connection, which it does not touch, keeps its one.
  expect(new Set(seen.ufrags.sending).size).toBe(2);
  expect(new Set(seen.ufrags.receiving).size).toBe(1);
  // The two connections are two transports.
  expect(seen.ufrags.receiving[0]).not.toBe(seen.ufrags.sending[0]);
});

test("ticket 60's order, a watch, two shares stopped and a second watch, arrives with no codec handling in the tab", async ({ page }) => {
  const seen = await scenario<WatchSeen>(page, "ticket60sOrder()");

  // A section of its own on the receiving connection, which no share's offer narrowed.
  expect(seen.mid).toBe("1");
  expect(seen.answered).toBe("recvonly");
  expect(seen.quality).toBe("720p");
  expect(seen.shares.map(({ error, arrived }) => ({ error, arrived }))).toEqual(Array(2).fill({ error: null, arrived: true }));
  expect(new Set(seen.ufrags.receiving).size).toBe(1);
});

// Ticket 69: a watched screen share plays WATCH_DELAY_MS behind, so a late frame of a
// game's scene cut arrives before it is due, its sound starting there too; a webcam share
// plays as soon as it can.

test("a watched screen share's picture and sound both start WATCH_DELAY_MS behind, and its stats line gives the sound's jitter buffer", async ({ page }) => {
  const seen = await scenario<WatchesSeen>(page, "screenShareWithSound()");

  expect(seen.watches[0]!.targets).toEqual({ video: WATCH_DELAY_MS, audio: WATCH_DELAY_MS });
  const sound = seen.received.find((stream) => stream.kind === "audio" && stream.mid === seen.watches[0]!.audio);
  expect(sound?.jitterBufferMs).toBeGreaterThan(0);
});

// With both at WATCH_DELAY_MS, the sound's jitter buffer and device held it longer than the
// picture's, and the media server gives each its own stream, so Chrome never lines them up
// (`watch-delay.ts`). Only a browser shows that its statistics reach the steering under the
// names it reads, and that the steering moves the sound: with no reading the sound stays where
// it is, which is inside its bounds. At WATCH_DELAY_MS it can already be as far after the
// picture as the steering wants, and is then rightly left there, so here it is first put 100 ms
// later. Where the sound then settles is checked in `test/watch-delay.test.ts`, with no
// browser: here it follows how busy the machine is, as late frames bend the picture's reading
// (`.scratch/flaky-sound-tests/diagnosis.md`).

const TOO_LATE_MS = WATCH_DELAY_MS + 100;

test("a watched screen share's sound put too late is steered by Chromium's own statistics, and its picture stays there", async ({ page }) => {
  const seen = await scenario<SteeredSeen>(page, `screenShareSteered(20, ${TOO_LATE_MS})`);

  expect(seen.seconds.map((second) => second.picture)).toEqual(Array(seen.seconds.length).fill(WATCH_DELAY_MS));
  // The scenario ends at the first move, so with none in the 20 s this is still TOO_LATE_MS.
  expect(seen.seconds.at(-1)!.sound).not.toBe(TOO_LATE_MS);
  for (const { sound } of seen.seconds) {
    expect(sound).toBeGreaterThanOrEqual(WATCH_DELAY_MS - SOUND_UNDER_MOST_MS);
    expect(sound).toBeLessThanOrEqual(WATCH_DELAY_MS + SOUND_OVER_MOST_MS);
  }
});

// Over silence the sound's buffer holds more than once there is something to hear, so
// steering on it would bring the next gunshot in early.

test("a watched screen share's sound stays at WATCH_DELAY_MS while its sharer's screen audio is off", async ({ page }) => {
  const seen = await scenario<SteeredSeen>(page, "screenShareSilent(10)");

  expect(seen.seconds.map((second) => second.after)).toEqual(Array(10).fill(null));
  expect(seen.seconds.map((second) => second.sound)).toEqual(Array(10).fill(WATCH_DELAY_MS));
});

test("a watched webcam share keeps the browser's own jitter buffer", async ({ page }) => {
  const seen = await scenario<WatchesSeen>(page, "webcamShare()");

  expect(seen.watches[0]!.targets).toEqual({ video: null });
});

test("a webcam share on a section a screen share's picture left gets the browser's own jitter buffer back", async ({ page }) => {
  const seen = await scenario<WatchesSeen>(page, "webcamOnAScreenSharesSection()");
  const [screen, webcam] = seen.watches;

  expect(webcam!.mid).toBe(screen!.mid);
  expect(screen!.targets.video).toBe(WATCH_DELAY_MS);
  expect(webcam!.targets).toEqual({ video: null });
});

// Ticket 71: the tab keeps its media connections across shares and watches, and the
// browser goes on reporting a stopped share's or ended watch's stream, its counters
// frozen. Only a live share's or watch's stream has `stats` lines.

test("a stopped share and an ended watch have no stats lines, and a later share and watch on the same connections have theirs", async ({ page }) => {
  const seen = await scenario<StatsAcrossSeen>(page, "statsAcross()");
  const [first, second] = seen.mids;
  const streams = (lines: StatsLineSeen[]) => [...new Set(lines.map(({ direction, mid }) => `${direction} ${mid}`))].sort();

  expect(streams(seen.lines.live)).toEqual([`in ${first!.watch}`, `out ${first!.share}`].sort());
  expect(seen.lines.ended).toEqual([]);
  // The stand-in puts the second watch on the first's section.
  expect(second!.watch).toBe(first!.watch);
  expect(streams(seen.lines.again)).toEqual([`in ${second!.watch}`, `out ${second!.share}`].sort());
  // Measured against its own counters, never the first share's or watch's: a moving
  // picture, so every bitrate after a stream's first reading is above 0.
  const measured = seen.lines.again.filter(({ bitrate }) => bitrate !== undefined);
  expect(streams(measured)).toEqual(streams(seen.lines.again));
  for (const { bitrate } of measured) expect(bitrate).toBeGreaterThan(0);
});

// While the receiving connection is replaced, the room client still holds the old one's
// pictures until each share is pulled again onto the new one, whose sections may have
// the same mids (the stand-in's do): a watch on the old connection that ends then is let
// go of there, never on the new one.

test("a watch that ends while the receiving connection is replaced leaves the stats lines of a watch on the new one with its mid", async ({ page }) => {
  const seen = await scenario<StatsReplacedSeen>(page, "statsAcrossAReplacement()");

  expect(seen.mids.after).toBe(seen.mids.before);
  expect([...new Set(seen.lines.map(({ direction, mid }) => `${direction} ${mid}`))]).toEqual([`in ${seen.mids.after}`]);
});

// Choosing the camera (road-to-1.0 ticket 12): a live webcam share goes from one camera to
// another on the transceiver it has, and everything read off its track goes with it.

test("a webcam share goes to another camera with no negotiation, its viewers' picture, stats, notes and ending following", async ({ page }) => {
  const seen = await scenario<CameraSeen>(page, "cameraSwitched()");

  expect(seen.cameras).toBe(3);
  expect(seen.ids.after).toBe(seen.ids.wanted);
  expect(seen.ids.before).not.toBe(seen.ids.wanted);
  expect(seen.sendsNew).toBe(true);
  expect(seen.released, "the camera before is let go of").toBe(true);
  expect(seen.negotiations).toEqual([]);
  const [before, then, later] = seen.decoded as [number, number, number];
  expect(before).toBeGreaterThan(0);
  expect(later).toBeGreaterThan(then + 10);
  expect(seen.statsFollow).toBe(true);
  expect(seen.notes).toBe(0);
  expect(seen.missing).toEqual({ error: "OverconstrainedError", kept: true });
  expect(seen.ended).toEqual({ before: false, now: true });
});

test("a webcam share is scaled for the camera it is on, and one switched between two connections, or before an offer's answer, goes out from the new one", async ({ page }) => {
  const seen = await scenario<CameraScalesSeen>(page, "cameraScales()");

  expect(seen).toEqual({ scales: [1, 1.5, 2, 1], arrived: true });
});

// Changing what a live screen share shows (road-to-1.0 ticket 13), on the camera's path: the
// picker's new pick takes the place of the one before on the senders there are.

test("a screen share goes to whatever is picked next with no negotiation, its sound, settings, stats, notes and ending following", async ({ page }) => {
  const seen = await scenario<ScreenSeen>(page, "screenChanged()");

  const as = (audio: string | null, heard: boolean, scale = 1) => ({
    changed: true,
    audio,
    packets: true,
    heard,
    goesOn: true,
    scale,
    hint: "motion",
    degradation: "maintain-resolution",
    liveUntilThen: true,
    released: true,
    unsentReleased: true,
  });
  expect(seen.changes).toEqual({
    window: as("on", true, 1.33),
    // Silence, but packets: the media server drops a track that gets none.
    screen: as(null, false),
    // The whole system's sound is never sent.
    system: as(null, false),
    tab: as("on", true),
    off: as("off", false),
    onAgain: as("on", true),
  });
  expect(seen.negotiations).toEqual([]);
  expect(seen.closed).toEqual({ changed: false, same: true });
  expect(seen.refused).toEqual({ error: "Permission denied by system", same: true });
  expect(seen.notes).toBe(0);
  expect(seen.statsFollow).toBe(true);
  expect(seen.ended).toEqual({ before: false, now: true });
});

test("a screen share that started without sound sends none later, one changed between two connections goes out whole, and a refused track changes nothing", async ({ page }) => {
  const seen = await scenario<ScreenCornersSeen>(page, "screenCorners()");

  expect(seen.silentStart).toEqual({ audio: "unsent", senders: 1, released: true, negotiations: [] });
  expect(seen.between).toEqual({ arrived: true, heard: true, scale: 1.33 });
  expect(seen.halfway).toEqual({ error: "InvalidModificationError", same: true, released: true });
});

test("a screen share whose window closes with the picker open goes on with a pick in time, and ends without one", async ({ page }) => {
  const seen = await scenario<ScreenGoneSeen>(page, "screenGone()");

  expect(seen.inTime).toEqual({ over: false, arrives: true, preview: "800x600", playing: true });
  expect(seen.closed).toEqual({ before: false, after: true });
  expect(seen.late).toEqual({ over: true, changed: false, released: true });
  expect(seen.stopped).toEqual({ changed: false, released: true });
  expect(seen.again).toEqual({ before: false, after: true });
});

test("sound turned off in the middle of a change stays off, a webcam unplugged while another is asked about ends, and stopping silence twice is no error", async ({ page }) => {
  const seen = await scenario<SourceEdgesSeen>(page, "sourceEdges()");

  expect(seen.offMidChange.audio).toBe("off");
  expect(seen.offMidChange.level).toBeLessThan(0.01);
  expect(seen.unplugged).toEqual({ before: false, after: true });
  expect(seen.stoppedTwice).toEqual([]);
});
