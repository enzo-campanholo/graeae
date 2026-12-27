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

/** A live webcam share taken to another camera, and what each step left. */
export interface CameraSeen {
  /** The cameras the client lists. */
  cameras: number;
  /** What the tab's sending connection did of its own over the switch: a negotiation asked for or begun. */
  negotiations: string[];
  /** The frames the stand-in decoded: before the switch, just after it, and a second later. */
  decoded: number[];
  /** The camera the share was on, the one asked for, and the one it is on then. */
  ids: { before: string | null; wanted: string; after: string | null };
  /** Whether the camera before is let go of, and the sender sends the new one's track. */
  released: boolean;
  sendsNew: boolean;
  /** How many times the sharer's notes changed over the switch, one on software encoding showing. */
  notes: number;
  /** Whether the `stats` lines after it give the new track's size, with a bitrate going on. */
  statsFollow: boolean;
  /** The error of a switch to a camera that is not there, and whether the share kept its camera. */
  missing: { error: string | null; kept: boolean };
  /** Whether the capture ended when the browser ended the camera before, and then the one it is on. */
  ended: { before: boolean; now: boolean };
}

/** The scale a webcam share's picture is sent at, from camera to camera. */
export interface CameraScalesSeen {
  /** On a camera of 720 lines, on one of 1080, on a new sending connection after a third of 1440, chosen between the two, and on another after one of 720, chosen between its offer and the answer. */
  scales: number[];
  /** Whether the share arrived on the first new connection. */
  arrived: boolean;
}

/** A live screen share after one change of what it shares. */
export interface ScreenChange {
  changed: boolean;
  /** Its sound, as its sharer is told of it, and what arrives of it: any packets, and anything to hear. */
  audio: string | null;
  packets: boolean;
  heard: boolean;
  /** Whether the picture goes on arriving. */
  goesOn: boolean;
  /** How the new picture is sent. */
  scale: number;
  hint: string;
  degradation: string | undefined;
  /** Whether the tracks before were live when the new ones began to be sent, and are let go of since. */
  liveUntilThen: boolean;
  released: boolean;
  /** Whether a sound picked that is not sent is let go of too. */
  unsentReleased: boolean;
}

/** A live screen share, changed from one source to another. */
export interface ScreenSeen {
  changes: Record<string, ScreenChange>;
  /** What the tab's sending connection did of its own meanwhile. */
  negotiations: string[];
  /** After a picker closed, and one the system refused: whether the share is on what it was. */
  closed: { changed: boolean; same: boolean };
  refused: { error: string; same: boolean };
  /** How many times the sharer's notes changed over a change, and whether the `stats` lines go on. */
  notes: number;
  statsFollow: boolean;
  /** Whether the capture ended when the browser ended the source before, and then the one it is on. */
  ended: { before: boolean; now: boolean };
}

/** A screen share that started without sound, or changed where something fails. */
export interface ScreenCornersSeen {
  /** Its sound told, how many senders it has, and whether the sound picked is let go of. */
  silentStart: { audio: string | null; senders: number; released: boolean; negotiations: string[] };
  /** Changed between two sending connections: whether its picture and sound go out on the new one, and its scale there. */
  between: { arrived: boolean; heard: boolean; scale: number };
  /** The browser refusing the new sound's track: its error, and whether the share sends what it did. */
  halfway: { error: string; same: boolean; released: boolean };
}

/** A screen share whose source goes, or that is stopped, while the picker is open. */
export interface ScreenGoneSeen {
  /** Picked in time: whether the share is over, the new picture arrives, and its own preview plays it. */
  inTime: { over: boolean; arrives: boolean; preview: string; playing: boolean };
  /** The picker then closed: whether it was over before, and after. */
  closed: { before: boolean; after: boolean };
  /** Picked too late, or after Stop: whether the change was made, and what was picked is let go of. */
  late: { over: boolean; changed: boolean; released: boolean };
  stopped: { changed: boolean; released: boolean };
  /** Closed during one change and again during the next: whether it is over once the first one's time is up, and once the second's is. */
  again: { before: boolean; after: boolean };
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
  seconds: Array<{ after: number | null; picture: number | null; sound: number | null }>;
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
  /** Whether the line gives the captured picture's size. */
  sized?: boolean;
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

export interface SourceEdgesSeen {
  /** Sound turned off just as the new source's took the old one's place: what the sharer is told, and how loud it arrives. */
  offMidChange: { audio: string | null; level: number };
  /** A webcam unplugged while the browser asks about another: whether the share is over before its time is up, and after. */
  unplugged: { before: boolean; after: boolean };
  /** A share on a source with no sound, stopped twice: the errors nobody caught. */
  stoppedTwice: string[];
}
