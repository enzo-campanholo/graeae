// What each loopback scenario (`page/scenarios.ts`) reports back to its check
// (`loopback.spec.ts`): plain data, so it crosses from the page to Node.

import type { StreamSummary } from "../../src/app/lib/media/stats.ts";

/** One share, from its offer to its stop. */
export interface ShareSeen {
  /** The mid the offer gave its video, or null when the browser gave none. */
  mid: string | null;
  /** The error the offer, the answer or the stop threw, if any. */
  error: string | null;
  /** Media sections of the offer not rejected (port 0): each is a transceiver the browser keeps. */
  liveSections: number;
  /** Whether the stand-in decoded the share's picture. */
  arrived: boolean;
}

/** A tab's run of shares and watches against the stand-in media server. */
export interface RunSeen {
  shares: ShareSeen[];
  /** Every ICE ufrag the tab's descriptions carried on each connection, offers and answers, in order, repeats kept. */
  ufrags: { sending: string[]; receiving: string[] };
}

/** One watch of another member's share. */
export interface Watched {
  /** The mid the stand-in put the watch's picture on. */
  mid: string;
  /** The mid it put the watch's sound on, when it has one. */
  audio?: string;
  /** The direction the tab answered for the picture's section. */
  answered: string | null;
  /** The quality the tab's client heard the watch arrive at, or null when nothing arrived. */
  quality: string | null;
  /** Each receiver's `jitterBufferTarget` once the tab answered: null is the browser's own. */
  targets: { video: number | null; audio?: number | null };
}

/** A run that ends in a watch. */
export interface WatchSeen extends RunSeen, Watched {}

/** A watch of a screen share with its sound, followed second by second. */
export interface SteeredSeen {
  /** Each second: how many ms longer the sound took than the picture over it (`soundAfterPicture`; null: no reading), and each receiver's delay. */
  seconds: Array<{ after: number | null; picture: number | null; sound: number | null; played: SoundPlayed | null }>;
}

/**
 * What the sound's receiver did to what it played over one second, in samples (inbound-rtp):
 * how many it received, how many it made up to fill a gap (`concealedSamples`), and how many
 * it added or took out by stretching or squeezing the sound to move its delay
 * (`insertedSamplesForDeceleration`, `removedSamplesForAcceleration`).
 */
export interface SoundPlayed {
  received: number;
  concealed: number;
  inserted: number;
  removed: number;
}

/** A run of watches, each kept, and what the tab's `stats` line says of what it received at the end. */
export interface WatchesSeen {
  watches: Watched[];
  received: StreamSummary[];
}

/** One `stats` line the tab logged, by its stream. */
export interface StatsLineSeen {
  direction: "out" | "in";
  kind: string;
  mid?: string;
  bitrate?: number;
}

/**
 * A share watched alongside a watch, both ended, then a second of each, on the same two
 * connections, with the `stats` lines the tab logged over a few of its ticks in each step.
 */
export interface StatsAcrossSeen {
  /** The mid each step's share went out on, and its watch arrived on. */
  mids: Array<{ share: string; watch: string }>;
  /** The lines of each step: both live, both ended, the second two live. */
  lines: { live: StatsLineSeen[]; ended: StatsLineSeen[]; again: StatsLineSeen[] };
}

/**
 * A watch, then a second on a replacement of the receiving connection, with the first
 * ended before the replacement is through, and the `stats` lines the tab logged after.
 */
export interface StatsReplacedSeen {
  /** The mid each watch arrived on: the first's on the replaced connection, the second's on its replacement. */
  mids: { before: string; after: string };
  lines: StatsLineSeen[];
}
