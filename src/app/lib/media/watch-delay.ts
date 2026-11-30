// How far behind a watched share plays. A watched screen share's picture plays
// `WATCH_DELAY_MS` behind, and its screen audio just after the picture; a webcam share
// plays as soon as it can.
//
// Why the delay: Chrome's D3D12 H.264 encoder has no per-frame size cap, so the first frame of a
// scene cut in a game comes out at 200–500 KB and arrives up to half a second late, and a
// watcher whose jitter buffer holds about 37 ms freezes behind it (share-reliability
// ticket 17, `.scratch/share-reliability/issues/17-a-watcher-freezes-on-a-real-game.md`,
// and `docs/research/large-frames-chrome-159.md`). Holding every frame this long lets a
// late one arrive before it is due. Build ticket 69 sets it
// (`.scratch/v1-build/issues/69-a-screen-share-plays-a-little-behind.md`): the smallest
// value under 500 ms that removed the freezes in a CS2 match, of 0, 250, 350, 450 and 500
// (`docs/evidence/windows-2026-11-29.md` on `evidence/windows-2026-11-29`). Take it out
// once Chrome fixes the drafted bug, which ticket 17 links.
//
// Why the sound is steered: with the same delay on both, and with none, the sound came
// 10–60 ms later than Chrome plays a video file's, through the media server and directly.
// Each receiver plays as soon as it can, and at the watcher the sound's path is the longer:
// a jitter buffer that holds more than the picture's, and the sound device's own delay after
// it. Chrome lines the two up only within one stream, and the media server gives each its
// own (`docs/media-server.md`). Grouping them by rewriting the offer brings in Chrome's own
// lip sync, which through the media server moved the picture's delay up against the tab's
// (`docs/research/av-sync-watched-share.md`). So the picture keeps its delay, and each
// second the tab sets the sound's (`soundDelay`) so the sound's whole delay at the watcher,
// its jitter buffer and its device, is `SOUND_AFTER_MS` over the picture's jitter buffer
// (`soundAfterPicture`).

import type { ShareKind } from "../../../shared/socket/index.ts";
import type { StatsEntry } from "./transport.ts";

/** Milliseconds a watched screen share's picture plays behind. */
export const WATCH_DELAY_MS = 250;

/**
 * Milliseconds the sound's delay at the watcher is kept over the picture's. What the
 * watcher's statistics cannot see (the picture's capture, encoding, decoding and drawing,
 * against the sound's capture) took 15–35 ms longer for the picture, measured on Linux
 * through the media server and directly. There the sound's median lands level with a video
 * file's or up to 26 ms after it; Windows is unmeasured. People notice a sound that comes early
 * sooner than one that comes late.
 */
export const SOUND_AFTER_MS = 35;

/**
 * The most ms the sound's delay goes under the picture's. On Linux it settles 24–41 under,
 * and with no steering, at the picture's own delay, it lands 45–58 ms after a video file's.
 * So a wrong reading that holds it here leaves it about level with a file, not early.
 */
export const SOUND_UNDER_MOST_MS = 50;

/** The most ms the sound's delay goes over the picture's, should a reading be wrong: later is the safer side. */
export const SOUND_OVER_MOST_MS = 150;

/** How often the sound's delay is set again. */
export const SOUND_EVERY_MS = 1000;

/**
 * The mean square level (0 to 1) under which a second of sound counts as silent: -60 dBFS.
 * Over silence, as when the sharer turns their screen audio off, the sound's buffer holds
 * more than it does once there is something to hear, so a silent second is no reading.
 * Chromium 158 also reads a received sound as silent while nothing plays it unmuted, so
 * the steering holds while a watcher has the share muted.
 */
export const SILENT_BELOW = 1e-6;

/**
 * The share of a second's sound above which the sound's receiver counts as still on its way to
 * its delay: what it added and took out by stretching and squeezing the sound, over what it
 * received. Chromium moves a buffer to a new target by up to 7.7% a second, and once there does
 * 0.5% now and then. While it is on its way the reading lags the target, and moving the
 * target again on it overshoots: the loopback's sound went to 400 at the start of a watch and
 * took 6 s to come back to 219.
 */
export const MOVING_ABOVE = 0.01;

/** The `jitterBufferTarget` each receiver of a watched share of `kind` starts with: null is the browser's own. */
export function watchDelay(kind: ShareKind): number | null {
  return kind === "screen" ? WATCH_DELAY_MS : null;
}

/**
 * What a receiver's statistics give, summed since it started, in seconds: its jitter
 * buffer's delay over what it emitted (inbound-rtp `jitterBufferDelay` and
 * `jitterBufferEmittedCount`), and for a sound, when the browser gives them, the device's
 * (media-playout `totalPlayoutDelay` over `totalSamplesCount`), its level (inbound-rtp
 * `totalAudioEnergy` over `totalSamplesDuration`), and what it stretched and squeezed
 * (inbound-rtp `insertedSamplesForDeceleration` and `removedSamplesForAcceleration`, over
 * `totalSamplesReceived`).
 */
export interface ReceiverTotals {
  delay: number;
  emitted: number;
  playout?: number;
  samples?: number;
  energy?: number;
  duration?: number;
  stretched?: number;
  received?: number;
}

/** What the statistics `entries` of a receiving connection give for the receiver on `mid`; null before it has any. */
export function totalsOf(entries: readonly StatsEntry[], mid: string): ReceiverTotals | null {
  const inbound = entries.find((entry) => entry.type === "inbound-rtp" && entry.mid === mid);
  if (typeof inbound?.jitterBufferDelay !== "number" || typeof inbound.jitterBufferEmittedCount !== "number") return null;
  const totals: ReceiverTotals = { delay: inbound.jitterBufferDelay, emitted: inbound.jitterBufferEmittedCount };
  if (inbound.kind !== "audio") return totals;
  if (typeof inbound.totalAudioEnergy === "number" && typeof inbound.totalSamplesDuration === "number") {
    totals.energy = inbound.totalAudioEnergy;
    totals.duration = inbound.totalSamplesDuration;
  }
  const { insertedSamplesForDeceleration: inserted, removedSamplesForAcceleration: removed, totalSamplesReceived: received } = inbound;
  if (typeof inserted === "number" && typeof removed === "number" && typeof received === "number") {
    totals.stretched = inserted + removed;
    totals.received = received;
  }
  const playout = entries.find((entry) => entry.type === "media-playout" && (inbound.playoutId === undefined || entry.id === inbound.playoutId));
  if (typeof playout?.totalPlayoutDelay === "number" && typeof playout.totalSamplesCount === "number") {
    totals.playout = playout.totalPlayoutDelay;
    totals.samples = playout.totalSamplesCount;
  }
  return totals;
}

/**
 * How many ms longer the sound took than the picture between two readings of each:
 * the sound's jitter buffer and device against the picture's jitter buffer, each a mean
 * over what it played between them. Null when either played nothing between them, or the
 * sound was silent (`SILENT_BELOW`), or the browser does not give its level, since then a
 * silent second cannot be told from a heard one, or the sound was still on its way to its
 * delay (`MOVING_ABOVE`), or the browser does not say what it stretched, since then it cannot
 * be told whether it was.
 */
export function soundAfterPicture(picture: readonly [ReceiverTotals, ReceiverTotals], sound: readonly [ReceiverTotals, ReceiverTotals]): number | null {
  const mean = ([then, now]: readonly [ReceiverTotals, ReceiverTotals]) => {
    const emitted = now.emitted - then.emitted;
    return emitted > 0 ? (now.delay - then.delay) / emitted : null;
  };
  const pictureHeld = mean(picture);
  const soundHeld = mean(sound);
  if (pictureHeld === null || soundHeld === null) return null;
  const [then, now] = sound;
  const since = (field: "playout" | "samples" | "energy" | "duration" | "stretched" | "received") => (now[field] ?? 0) - (then[field] ?? 0);
  if (!(since("duration") > 0) || since("energy") / since("duration") < SILENT_BELOW) return null;
  if (!(since("received") > 0) || since("stretched") / since("received") > MOVING_ABOVE) return null;
  const device = since("samples") > 0 ? since("playout") / since("samples") : 0;
  return (soundHeld + device - pictureHeld) * 1000;
}

/**
 * The sound's next `jitterBufferTarget`, from its `current` one, how many ms `after` the
 * picture's delay the sound's is (null when there is no reading), and the picture's own
 * `jitterBufferTarget` as it is now (`picture`). A sound sooner than `SOUND_AFTER_MS` goes
 * all the way there at once, and a later one half way, so a wrong reading errs late; it is
 * left alone within 5 ms; and it stays between `SOUND_UNDER_MOST_MS` under the picture's
 * target (never under 0, which the browser refuses) and `SOUND_OVER_MOST_MS` over it, with
 * a reading or without. With no reading the sound otherwise stays where it is, which starts
 * at the picture's delay, where it has always come after the picture.
 */
export function soundDelay(current: number, after: number | null, picture: number): number {
  const off = after === null || !Number.isFinite(after) ? 0 : after - SOUND_AFTER_MS;
  const next = Math.abs(off) < 5 ? current : current - (off < 0 ? off : off / 2);
  return Math.round(Math.min(picture + SOUND_OVER_MOST_MS, Math.max(0, picture - SOUND_UNDER_MOST_MS, next)));
}
