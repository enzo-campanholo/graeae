// What a Seam 2 journey reads and steers of the fake media client, on
// `window.graeaeFakeMedia`. Types only, so the journeys can import them too.

import type { Degradation, QualityName } from "../../../shared/encoding.ts";
import type { IceServer, MediaPurpose, ShareKind } from "../../../shared/socket/index.ts";
import type { Camera } from "./camera.ts";
import type { BrowserFamily, ScreenCaptureRequest } from "./capture.ts";
import type { StatsEntry, StepEncoding } from "./sending.ts";

/**
 * What the browser's picker returns: the surface picked, and whether its audio checkbox
 * gave any sound. "cancel" is the member closing the picker without picking; an error is the
 * browser's own refusal.
 */
export type FakePick = { surface: "tab" | "window" | "screen"; audio: boolean } | "cancel" | FakeError;

/** An error a capture fails with, as the browser names and words it. */
export interface FakeError {
  name: string;
  message: string;
}

/** A camera of the device's, and the error it fails with, when it does. */
export interface FakeCamera extends Camera {
  fails?: FakeError;
}

export interface FakeMediaControl {
  /** The browser family the page believes it runs in. Set it before the page loads. */
  browser: BrowserFamily;
  /**
   * Whether a Chromium screen share goes out at two qualities: as `TWO_QUALITIES` in
   * `src/shared/encoding.ts` says, unless a journey says otherwise before it shares.
   */
  twoQualities: boolean;
  /**
   * Whether a live share steps down on a weak upload: as `STEP_DOWN` in `sending.ts`
   * says, unless a journey says otherwise before it shares.
   */
  stepDown: boolean;
  /** What the picker returns next. A tab with its sound, unless a journey says otherwise. */
  picker: FakePick;
  /** Waited for before the picker returns, as while the member has it open. It returns at once unless a journey sets this. */
  picking?: () => Promise<void>;
  /** The error the next webcam captures fail with. Null while the camera works. */
  camera: FakeError | null;
  /** The device's cameras, the first being the browser's own pick. One plain webcam, unless a journey says otherwise. */
  cameras: FakeCamera[];
  /** The device opens one camera at a time, as some phones do: another fails as held while one is on. */
  oneCamera: boolean;
  /** Every camera opened by a capture or a switch, by its id, in order. */
  opened: string[];
  /** The camera that is on now, by its id. Null while none is. */
  webcam: string | null;
  /** The device's cameras are now `cameras`: the page is told, and the webcam ends if it was on one that is gone. */
  plug(cameras: FakeCamera[]): void;
  /** Makes the `MediaStream` the webcam's preview shows. It shows none unless a journey sets this. */
  preview?: () => unknown;
  /** Every request made of the picker, oldest first. */
  asked: ScreenCaptureRequest[];
  /** What the live screen share is on: a tab, a window or a whole screen. Null when there is none. */
  surface: "tab" | "window" | "screen" | null;
  /** Whether the live screen share's audio is on; null when no screen share sends any. */
  screenAudio: boolean | null;
  /**
   * The browser ends the capture of what the live screen share is on by itself: its "stop sharing"
   * bar, or the shared tab closing. Read before the share changed, it is the source before's.
   */
  endScreen(): void;
  /** `connection` falters, as when the browser loses its path to the media server. */
  falter(connection: MediaPurpose): void;
  /**
   * The browser gives `connection` up ("failed"): only a restart brings the sending
   * connection back, and only a new one, `replace`, the receiving connection.
   */
  fail(connection: MediaPurpose): void;
  /** `connection` recovers from faltering. */
  recover(connection: MediaPurpose): void;
  /** How many media connections of each purpose the page has made, the current ones and replacements included. */
  connections: Record<MediaPurpose, number>;
  /** The relay credential each connection holds now: the one it was made with, or a fresh one since. Null while there is none. */
  iceServers: Record<MediaPurpose, IceServer[] | null>;
  /** How many times the page has restarted its sending connection: with a fresh credential, or after "failed". */
  restarts: number;
  /** How many times the page has replaced its receiving connection with a new one. */
  replacements: number;
  /** Whether the next restarts fail, as when the browser finds no path. A restart that succeeds makes the connection fine. */
  restartFails: boolean;
  /**
   * The quality every share this tab watches arrives at: 1080p unless a journey says
   * otherwise. A real browser reads it from the frames received.
   */
  received: QualityName;
  /** Makes the `MediaStream` each share this tab watches arrives as. A share has no picture unless a journey sets this. */
  picture?: () => unknown;
  /** Every watched share arrives at `quality` from now on, as when the media server steps a weak link down. */
  receive(quality: QualityName): void;
  /**
   * What the receiving connection's transport has received since it opened, as the tab
   * reports it: 0 unless a journey says. A new receiving connection starts again from 0.
   */
  bytes: number;
  /** Whether the tab's media connections are on the relay. */
  relayed: boolean;
  /**
   * How often the tab reports `bytes`, in milliseconds: once a minute, as
   * `USAGE_REPORT_EVERY_MS` says, unless a journey says otherwise before the page loads.
   */
  reportEvery: number;
  /**
   * The browser's statistics of this tab's live share of `kind`, read `at` milliseconds
   * after it started sending, as `RTCRtpSender.getStats()` gives them. A real browser
   * reads them every 2 seconds by itself.
   */
  stats(kind: ShareKind, entries: StatsEntry[], at: number): void;
  /** What each of this tab's live shares sends now: its encodings and what it gives up first. */
  sent: Partial<Record<ShareKind, { encodings: StepEncoding[]; degradation: Degradation }>>;
  /** How many offers the page has made: a share's step down or up makes none. */
  offers: number;
}
