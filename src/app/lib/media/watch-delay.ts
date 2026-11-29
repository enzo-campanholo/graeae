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
 * through the media server and directly. So the sound lands 0–20 ms after where a video
 * file's does, never before it. People notice a sound that comes early sooner than one
 * that comes late.
 */
export const SOUND_AFTER_MS = 35;

/** The most the sound's delay is moved from the picture's, either way, should a reading be wrong. */
export const SOUND_MOVED_MOST_MS = 150;

/** How often the sound's delay is set again. */
export const SOUND_EVERY_MS = 1000;

/** The `jitterBufferTarget` each receiver of a watched share of `kind` starts with: null is the browser's own. */
export function watchDelay(kind: ShareKind): number | null {
  return kind === "screen" ? WATCH_DELAY_MS : null;
}

/**
 * What a receiver's statistics give, summed since it started, in seconds: its jitter
 * buffer's delay over what it emitted (inbound-rtp `jitterBufferDelay` and
 * `jitterBufferEmittedCount`), and for a sound the device's (media-playout
 * `totalPlayoutDelay` over `totalSamplesCount`), when the browser gives it.
 */
export interface Held {
  delay: number;
  emitted: number;
  playout?: number;
  samples?: number;
}

/** What the statistics `entries` of a receiving connection give for the receiver on `mid`; null before it has any. */
export function heldOf(entries: readonly StatsEntry[], mid: string): Held | null {
  const inbound = entries.find((entry) => entry.type === "inbound-rtp" && entry.mid === mid);
  if (typeof inbound?.jitterBufferDelay !== "number" || typeof inbound.jitterBufferEmittedCount !== "number") return null;
  const held: Held = { delay: inbound.jitterBufferDelay, emitted: inbound.jitterBufferEmittedCount };
  if (inbound.kind !== "audio") return held;
  const playout = entries.find((entry) => entry.type === "media-playout" && (inbound.playoutId === undefined || entry.id === inbound.playoutId));
  if (typeof playout?.totalPlayoutDelay !== "number" || typeof playout.totalSamplesCount !== "number") return held;
  return { ...held, playout: playout.totalPlayoutDelay, samples: playout.totalSamplesCount };
}

/**
 * How many ms longer the sound took than the picture between two readings of each:
 * the sound's jitter buffer and device against the picture's jitter buffer, each a mean
 * over what it played between them. Null when either played nothing between them.
 */
export function soundAfterPicture(picture: readonly [Held, Held], sound: readonly [Held, Held]): number | null {
  const mean = ([then, now]: readonly [Held, Held]) => {
    const emitted = now.emitted - then.emitted;
    return emitted > 0 ? (now.delay - then.delay) / emitted : null;
  };
  const shown = mean(picture);
  const buffered = mean(sound);
  if (shown === null || buffered === null) return null;
  const [then, now] = sound;
  const samples = (now.samples ?? 0) - (then.samples ?? 0);
  const device = samples > 0 ? ((now.playout ?? 0) - (then.playout ?? 0)) / samples : 0;
  return (buffered + device - shown) * 1000;
}

/**
 * The sound's next `jitterBufferTarget`, from its `current` one and how many ms `after`
 * the picture's delay the sound's is (null when there is no reading): half way to
 * `SOUND_AFTER_MS`, left alone within 5 ms of it, and never more than
 * `SOUND_MOVED_MOST_MS` from the picture's delay. With no reading the sound stays where it
 * is, which starts at the picture's delay, where it has always come after the picture.
 */
export function soundDelay(current: number, after: number | null): number {
  if (after === null || !Number.isFinite(after) || Math.abs(after - SOUND_AFTER_MS) < 5) return current;
  const next = current - (after - SOUND_AFTER_MS) / 2;
  return Math.round(Math.min(WATCH_DELAY_MS + SOUND_MOVED_MOST_MS, Math.max(WATCH_DELAY_MS - SOUND_MOVED_MOST_MS, next)));
}
