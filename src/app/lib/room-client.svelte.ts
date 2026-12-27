// The room client: the browser's side of the signaling connection. One per tab showing a
// room. It holds the whole room as the instance last sent it and applies each change as
// it arrives; the protocol is in `src/shared/socket/`. Its connection beats and
// reconnects by itself (`connection.svelte.ts`), and a reconnect brings the whole room.
//
// It also carries the side of the conversation about the tab's two media connections
// (ADR 0005): it asks the instance for the sending connection the first time the tab
// shares, and for the receiving connection the first time it watches, passes offers and
// answers between the media client and the instance, one negotiation at a time on each,
// and keeps this tab's own shares and the pictures of what it watches. The media client
// never talks to the instance itself.
//
// A lost signaling connection does not touch the media connections: what the tab sends
// and watches keeps flowing while the socket reconnects. A reconnect within the grace
// period finds the same tab, and lets go of whatever ended meanwhile. A tab that comes
// back after its grace period ran out has lost its media connections with everything on
// them: it makes new ones, starts its shares again with the captures it still holds, and
// watches again what it watched, where those shares are still live.
//
// Once the tab has its receiving connection it reports, once a minute, what that
// connection's transport has received since it opened, for the usage count
// (`usage-reports.ts`); the sending connection reports nothing. A receiving connection
// the instance dropped, or that is replaced, sends its final total first. One lost with
// the grace period sends none: the instance has already charged it, and the tab is a new
// one there.
//
// A run of the dino game that ends goes to the instance when it may be the member's best in
// the room, and is held while the socket is lost (`leaderboard-runs.ts`).
//
// The browser giving up a connection is answered per connection: the sending one is
// restarted in place, keeping every share, again 2 seconds after each restart that finds
// no path; the receiving one is replaced by a new one, onto which the instance pulls
// every watch again before closing the old pulls. A replacement the media server or the
// relay failed is asked for again after a wait that doubles from 2 seconds up to 30; one
// with nothing to replace, or not allowed, is never asked for again: the tab lets go of
// its receiving connection as on `dropped`, and its next watch makes a new one. So does a
// replacement that carried nothing, which the instance ends `dropped` in place of
// `replaced`; a watch asked for meanwhile waits its turn, then makes the new one. A watch
// refused because the receiving connection is blocked (an offer that never reached the
// tab, so the media server takes no other pull) replaces it first, then asks again; when
// the replacement cannot be made, the watch fails, and the next click tries again. One whose
// last offer will have no answer (it or the answer was lost with a socket, or the media
// server failed the answer) is replaced at once, since a share on the stage has no picture,
// and again after the same waits if that fails. Every
// step's offer is answered, even one for a share that left the stage meanwhile, whose
// picture the tab then lets go of: the media server pulls nothing more until it is.
//
// 11 hours after a connection's relay credential was minted, the instance hands it a
// fresh one. On a direct path the tab takes it silently. On the relay a sending
// connection restarts with it, and if that fails, reconnects the ordinary way on the
// same socket: the instance ends its shares, and the tab makes a new one and starts its
// shares again; a receiving connection on the relay is replaced.

import type { QualityName } from "../../shared/encoding.ts";
import {
  applyMessage,
  roomSocketPath,
  type ClientMessage,
  type IceServer,
  type LiveShare,
  type MediaChange,
  type MediaPurpose,
  type MediaState,
  type QualityChoice,
  type RoomView,
  type ServerMessage,
  type ShareKind,
  type SharesRequest,
} from "../../shared/socket/index.ts";
import { qualityOf, sameShare } from "../../shared/socket/watching.ts";
import { getJson } from "./api.ts";
import { Connection } from "./connection.svelte.ts";
import { LeaderboardRuns } from "./leaderboard-runs.ts";
import { tabLog } from "./log.ts";
import {
  createMediaClient,
  blockedBy,
  keptCamera,
  wantedCamera,
  type Blocked,
  type BrowserFamily,
  type Camera,
  type CameraWanted,
  type Capture,
  type LiveCamera,
  type ScreenSound,
  type MediaClient,
  type MediaHealth,
  type Offer,
  type Pulled,
} from "./media/index.ts";
import { renewal } from "./media/renewal.ts";
import type { SharerNotes } from "./media/sending.ts";
import { readStored, writeStored } from "./stored.ts";
import { UsageReports } from "./usage-reports.ts";
import { WatchTimings } from "./watch-timing.ts";

/** Where the camera last chosen is kept on this device. */
const CAMERA_KEY = "graeae:camera";

/** The wait between a restart of a failed sending connection that found no path and the next. */
const RESTART_AGAIN_MS = 2_000;

/**
 * The wait after the first replacement of a failed receiving connection that the media
 * server or the relay failed, doubled after each one after that, up to
 * `REPLACE_AGAIN_MAX_MS`: 2, 4, 8, 16, 30, 30… seconds. A tab left open on a media server
 * that is down asks about twice a minute, and has its pictures back without a reload once
 * it is up again.
 */
const REPLACE_AGAIN_MS = 2_000;
const REPLACE_AGAIN_MAX_MS = 30_000;

/**
 * How long a share chosen may take to its first picture before the stage says it didn't open:
 * four times the slowest watch measured on real media (0.9 to 3.5 seconds over 32 of them,
 * `.scratch/v1-build/issues/55-the-final-windows-check.md`).
 */
const OPENS_WITHIN_MS = 15_000;

/**
 * How long the instance has to answer a watch before it holds up the next no more: it waits up
 * to 10 seconds each for the last answer and the pull. A pull that comes later still has the
 * connection replaced (`unanswered`).
 */
const ANSWERED_WITHIN_MS = 25_000;

/** The two purposes of the tab's media connections, in the order a rebuild makes them again. */
const PURPOSES: readonly MediaPurpose[] = ["sending", "receiving"];

/** What the room client holds of one of the tab's media connections. */
interface Side {
  /** The connection, once asked for: whether it was made. */
  asked: Promise<boolean> | null;
  /** Whether it is made: the instance handed it over. */
  made: boolean;
  /** How it is doing, as the media client last said. */
  health: MediaHealth;
  /** Whether the receiving connection's last offer will have no answer, or its replacement was cut short, so a share on the stage has no picture (`unanswered`). */
  unanswered: boolean;
  /** Whether the tab is bringing back a connection it cannot use as it is (`recover`). */
  recovering: boolean;
  /** Ends `recover`'s wait before its next try at once, as the connection is no longer given up. */
  wake: (() => void) | null;
  /** The relay credential it holds: the one it was made with, or the last fresh one. */
  iceServers: IceServer[];
}

function newSide(): Side {
  return { asked: null, made: false, health: "fine", unanswered: false, recovering: false, wake: null, iceServers: [] };
}

/** The wait after the failed try `tries` (counted from 0) at bringing back `connection`. */
function againAfter(connection: MediaPurpose, tries: number): number {
  return connection === "sending" ? RESTART_AGAIN_MS : Math.min(REPLACE_AGAIN_MS * 2 ** tries, REPLACE_AGAIN_MAX_MS);
}

/** A one-off pick of what others share: every webcam, everything, or nothing. */
export type Shortcut = "webcams" | "everything" | "nothing";

/** The picks in the order `picked` tries them, so an empty stage reads as "nothing". */
const PICKED_FIRST: readonly Shortcut[] = ["nothing", "everything", "webcams"];

/** What this tab receives of a share it watches. */
export interface Picture {
  share: LiveShare;
  /** The transceiver it arrives on. */
  video: string;
  /** The share's picture; null when there is none to show (the fake media client). */
  stream: MediaStream | null;
  /** Its pull, for the media client to let go of once the instance closes it. */
  pulled: Pulled;
  /** The quality it arrives at, from the frames received; null before the first. */
  received: QualityName | null;
}

/** A share that left the stage, or never came to it, though its viewer did not let it go. */
export interface Gone {
  share: LiveShare;
  /** Its sharer's name as the tab last had it: a member removed is no longer in the room's list. */
  name: string;
  /** It is live no more; or it is, and brought no picture. */
  why: "ended" | "unopened";
}

/** One of this tab's own shares, from the press of its button until it has ended. */
export interface OwnShare {
  kind: ShareKind;
  /** Starting: not live yet. Live: being sent. Stopping: stop was pressed, and the instance is closing it. */
  state: "starting" | "live" | "stopping";
  /** What is captured, once the browser has it. */
  capture: Capture | null;
  /** A screen share's screen audio (`ScreenSound`). Null for a webcam. */
  audio: ScreenSound;
  /** What only the sharer is told of it, from its statistics, once it is live. */
  notes: SharerNotes | null;
  /** The camera a webcam is on. */
  camera: LiveCamera | null;
  /** It is going to another camera, or its sharer is picking another screen. */
  switching: boolean;
  /** The last such change did not work, though the share goes on: what kept the new source from starting, until dismissed or the next. */
  unswitched: { why: Blocked | null } | null;
  /** A webcam that started on another camera than the one chosen on this device, which is not there: until dismissed or the next change. */
  another: boolean;
}

export class RoomClient {
  /** The room as the instance last described it, or null until the first full state. */
  view = $state<RoomView | null>(null);
  /** This tab's own shares. Another tab's or device's shares of yours are only in `view`. */
  mine = $state.raw<OwnShare[]>([]);
  /** The share that last failed to start, and what kept it where the member can mend that, until dismissed or the next attempt. */
  failed = $state.raw<{ kind: ShareKind; why: Blocked | null } | null>(null);
  /** This device's cameras, once it has shared its webcam. */
  cameras = $state.raw<Camera[]>([]);
  /**
   * The kinds of share this tab sent until the member started them from another tab or
   * device instead, until dismissed or shared from here again: the page says so.
   */
  handedOver = $state.raw<ShareKind[]>([]);
  /** The pictures of the shares this tab watches. Whether a share is on the stage is `view`'s to say. */
  pictures = $state.raw<Picture[]>([]);
  /** Shares this tab has asked to watch, until the instance has answered. */
  asking = $state.raw<LiveShare[]>([]);
  /**
   * The member this tab follows: it watches everything they share, and a share they
   * start later joins the stage by itself. Null when it follows nobody.
   */
  following = $state<string | null>(null);
  /**
   * The last share gone from the stage by itself, until the viewer's next choice or the next
   * share on its way there: the empty stage names it.
   */
  gone = $state.raw<Gone | null>(null);
  /** Everyone's name as the tab last had it: a member removed leaves the room's list before their shares end. */
  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- not state: only the room client reads it
  private readonly names = new Map<string, string>();
  /** Qualities this tab has chosen for shares it watches, until the instance answers. */
  choosing = $state.raw<{ share: LiveShare; quality: QualityChoice }[]>([]);

  /** The camera last chosen on this device. One that is gone is kept for when it is back. */
  private chosenCamera = wantedCamera(readStored(CAMERA_KEY));
  /** How to stop listening for the device's cameras. */
  private unhearCameras = () => {};
  /** The signaling connection. */
  private readonly socket: Connection<ServerMessage>;
  /**
   * The tab this page is on the instance, as the last full state said. A new socket names
   * it, so a page back within its grace period is the same tab even while the instance
   * still holds its old socket open.
   */
  private tab: string | undefined;
  private readonly media = createMediaClient();
  /** The tab's two media connections, each made the first time it is needed. */
  private readonly sides: Record<MediaPurpose, Side> = { sending: newSide(), receiving: newSide() };
  /** A replacement of the receiving connection cut short by the lost socket: asked for again on the next. */
  private replaceAgain = false;
  /**
   * How many times the receiving connection has been replaced, counted once the instance
   * has made the new one: a `moved` that arrived before that was meant for the old one.
   */
  private replacements = 0;
  /** Captures the browser ended by itself while their share was starting, to stop once it is live. */
  private readonly over = new WeakSet<Capture>();
  /** Requests waiting for their answer in the media area, oldest first. */
  private readonly waiting: { accepts: (change: MediaChange) => boolean; lost: (why?: string) => void }[] = [];
  /** Shares being asked for that the tab no longer wants: each is stopped once it is watched. */
  private unwanted = $state.raw<LiveShare[]>([]);
  /** Shares on the stage the tab has asked to stop watching, until the instance has closed their pull. */
  private leaving = $state.raw<LiveShare[]>([]);
  /**
   * Shares on the stage to watch afresh once their watch is closed: one whose pull never
   * reached the tab, or one chosen again while it was leaving.
   */
  private rewatch = $state.raw<LiveShare[]>([]);
  /** Times each watch's arrival in the page's log and the browser's performance timeline. */
  private readonly timings = new WatchTimings((name, options) => performance.measure(name, options));
  /** The shares on their way to the stage, by key, each with the end of its time to bring a picture (`expect`). */
  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- not state: only the room client reads it
  private readonly expected = new Map<string, () => void>();
  /** Shares whose watch the lost socket cut short: the room's state on the next one says whether each is on the stage. */
  private missed: LiveShare[] = [];
  /** The qualities a stage rebuilt after the grace period was watched at: each is chosen again once its share is watched. */
  private restoring: { share: LiveShare; quality: QualityChoice }[] = [];
  /** How to stop listening for the quality each watched share arrives at, by its key. Nothing renders from it. */
  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- not state: only the room client reads it
  private readonly listening = new Map<string, () => void>();
  /** The negotiation under way on each media connection, which the next one on it waits for. */
  private readonly negotiating: Record<MediaPurpose, Promise<unknown>> = { sending: Promise.resolve(), receiving: Promise.resolve() };
  /** The usage reports, once the receiving connection is made. */
  private readonly usage = new UsageReports(
    () => this.media.transport(),
    (request) => this.send({ type: "usage", request }),
    () => this.synced,
    () => this.media.reportEvery,
  );
  /** The member's runs of the dino game, for the leaderboard (`view.leaderboard`). */
  private readonly runs = new LeaderboardRuns(
    () => {
      if (!this.view) return null;
      const { leaderboard, people } = this.view;
      const best = leaderboard.entries.find((entry) => entry.member === people.you.id)?.score ?? null;
      return { member: people.you.id, best };
    },
    (request) => this.send({ type: "leaderboard", request }),
    () => this.synced,
  );
  /**
   * Whether this socket has brought the room's state. Until it has, the tab may be a new
   * one on the instance, its grace period run out, and a report of the old receiving
   * connection's total would be charged to it in full again.
   */
  private synced = false;
  /** Whether the tab is making its sending connection again after a failed restart: the stage says it is reconnecting. */
  private rebuilding = $state(false);
  /** The captures of this tab's shares being carried to a new sending connection: their ending on the old one keeps them. */
  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- not state: only the room client reads it
  private readonly carrying = new Set<Capture>();

  constructor(address: string) {
    this.socket = new Connection<ServerMessage>({
      kind: "room",
      path: () => roomSocketPath(address, this.tab),
      receive: (message) => this.receive(message),
      // A refusal is the "nothing here" answer; a failed request is no answer.
      refused: async () => (await getJson(`/api/rooms/${encodeURIComponent(address)}`)) === null,
      // An answer the lost socket never got will not come on the next one.
      lost: () => {
        this.synced = false;
        for (const request of this.waiting.splice(0)) request.lost();
      },
    });
  }

  /** Whether the instance refused this tab the room, so the page shows "nothing here". */
  get refused(): boolean {
    return this.socket.refused;
  }

  /**
   * Whether the tab is reconnecting: the instance has gone unheard for about 3 seconds
   * while the connection reconnects, or the sending connection is being made again.
   */
  get reconnecting(): boolean {
    return this.socket.reconnecting || this.rebuilding;
  }

  /** The browser family this tab runs in, which decides what the first-time notice says. */
  get browser(): BrowserFamily {
    return this.media.browser;
  }

  /**
   * Starts a webcam share from this tab. One click, and no dialog of graeae's own. With
   * `handOver`, a webcam of the member's live from another tab or device stops there and
   * this one replaces it.
   */
  shareWebcam({ handOver = false } = {}) {
    return this.share("webcam", () => this.media.captureWebcam(this.chosenCamera), handOver);
  }

  /**
   * Takes this tab's live webcam to the camera `wanted`, inside the share, and keeps the
   * choice for the next one on this device. When it does not start the page says why: by the
   * share while that goes on, else as of a share that did not start.
   */
  async switchCamera(wanted: CameraWanted) {
    const own = this.mine.find((share) => share.kind === "webcam");
    const capture = own?.capture;
    if (!capture || own.state !== "live" || own.switching) return;
    const tell = (patch: Partial<OwnShare>) =>
      (this.mine = this.mine.map((share) => (share.capture === capture ? { ...share, ...patch, camera: capture.camera } : share)));
    tabLog.info("camera.asked");
    tell({ switching: true, unswitched: null, another: false });
    try {
      await this.media.switchCamera(capture, wanted);
      tell({ switching: false });
      // Stopped meanwhile: nothing came of it.
      if (!capture.camera) return;
      tabLog.info("camera.switched");
      this.chosenCamera = wanted;
      writeStored(CAMERA_KEY, keptCamera(wanted));
    } catch (error) {
      const live = capture.camera !== null;
      tabLog.warn("camera.refused", { error, live });
      const why = blockedBy("webcam", error);
      tell({ switching: false, unswitched: live ? { why } : null });
      if (!live) this.failed = { kind: "webcam", why };
    }
  }

  /** The page has said that the share of `kind` did not change its source: it says so no more. */
  dismissUnswitched(kind: ShareKind) {
    this.update(kind, { unswitched: null });
  }

  /** The page has said that the webcam is on another camera than the one chosen: it says so no more. */
  dismissAnother() {
    this.update("webcam", { another: false });
  }

  /**
   * Starts a screen share from this tab: straight to the browser's picker, and live once
   * the member has picked. Closing the picker shares nothing and says nothing.
   */
  shareScreen({ handOver = false } = {}) {
    return this.share("screen", () => this.media.captureScreen(), handOver);
  }

  /**
   * A run of the dino game ended by a crash with `score`, the points the game showed.
   * Whether it is the member's new best in this room, as far as this tab knows: if so it
   * goes to the instance, at once or once a lost connection is back, and shows in
   * `view.leaderboard` when the instance answers. Any other run is forgotten.
   */
  runEnded(score: number): boolean {
    return this.runs.ended(score);
  }

  /**
   * Changes what this tab's live screen share shows, inside the share: the browser's picker
   * again, and whoever watches goes on watching. Closing the picker changes nothing and says
   * nothing.
   */
  async changeScreen() {
    const own = this.mine.find((share) => share.kind === "screen");
    const capture = own?.capture;
    if (!capture || own.state !== "live" || own.switching) return;
    const tell = (patch: Partial<OwnShare>) => (this.mine = this.mine.map((share) => (share.capture === capture ? { ...share, ...patch, audio: capture.audio } : share)));
    tabLog.info("screen.asked");
    tell({ switching: true, unswitched: null });
    try {
      const changed = await this.media.changeScreen(capture);
      if (changed) tabLog.info("screen.changed", { audio: capture.audio });
      tell({ switching: false });
    } catch (error) {
      tabLog.warn("screen.refused", { error });
      tell({ switching: false, unswitched: { why: blockedBy("screen", error) } });
    }
  }

  /** The page has said that this tab's shares were handed over: it says so no more. */
  dismissHandedOver() {
    this.handedOver = [];
  }

  /** The page has said that a share failed to start: it says so no more. */
  dismissFailed() {
    this.failed = null;
  }

  /** Turns the sound of this tab's live screen share on or off, without stopping it. */
  setScreenAudio(on: boolean) {
    const share = this.mine.find((own) => own.kind === "screen");
    if (!share?.capture) return;
    this.media.setAudio(share.capture, on);
    this.update("screen", { audio: share.capture.audio });
  }

  /**
   * Starts a share of `kind` from this tab: capture, then `publish`. A capture the
   * browser ends by itself (its "stop sharing" bar, the shared tab closing) stops the
   * share.
   */
  private async share(kind: ShareKind, captured: () => Promise<Capture | null>, handOver: boolean) {
    if (this.mine.some((share) => share.kind === kind)) return;
    this.failed = null;
    this.gone = null;
    this.handedOver = this.handedOver.filter((handed) => handed !== kind);
    this.mine = [...this.mine, { kind, state: "starting", capture: null, audio: null, notes: null, camera: null, switching: false, unswitched: null, another: false }];
    tabLog.info("share.asked", { kind, handOver });
    tabLog.info("capture.asked", { kind });
    let capture: Capture | null;
    try {
      capture = await captured();
    } catch (error) {
      tabLog.warn("capture.refused", { kind, error });
      this.mine = this.mine.filter((share) => share.kind !== kind);
      this.failed = { kind, why: blockedBy(kind, error) };
      tabLog.warn("share.failed", { kind, why: "capture refused" });
      return;
    }
    if (!capture) {
      tabLog.info("capture.refused", { kind, why: "the picker was closed" });
      this.mine = this.mine.filter((share) => share.kind !== kind);
      return;
    }
    tabLog.info("capture.granted", { kind, audio: capture.audio !== null });
    const own = capture;
    void own.ended.then(() => {
      tabLog.info("capture.ended", { kind, by: "the browser" });
      const share = this.mine.find((candidate) => candidate.capture === own);
      if (share?.state === "live") this.stop(kind);
      else if (share) this.over.add(own);
    });
    this.update(kind, { capture, audio: capture.audio, camera: capture.camera });
    if (kind === "webcam") {
      const chosen = this.chosenCamera;
      const id = capture.camera?.id;
      if (chosen && "id" in chosen && id && id !== chosen.id) {
        tabLog.info("camera.another");
        this.update(kind, { another: true });
      }
      this.unhearCameras();
      this.unhearCameras = this.media.cameras((cameras) => (this.cameras = cameras));
    }
    await this.publish(kind, own, handOver);
  }

  /**
   * Sends `capture` as this tab's share of `kind`, which is starting: the sending
   * connection the first time, the offer, the instance's answer. On a failure the
   * capture stops and the share is gone, and the page says it didn't start. With
   * `handOver`, the member's share of that kind live elsewhere is replaced by this one.
   */
  private async publish(kind: ShareKind, capture: Capture, handOver = false) {
    try {
      if (!(await this.connected("sending"))) throw new Error("no sending connection");
      const live = await this.negotiate("sending", async () => {
        // Let go of while this waited its turn, behind a reconnect: a new one first, as `watch` does.
        if (!this.sides.sending.made && !(await this.connected("sending"))) throw new Error("no sending connection");
        const offer = await this.media.offer(capture);
        tabLog.info("share.offered", { kind, offer: offer.sdp, video: offer.video, ...(offer.audio ? { audio: offer.audio } : {}) });
        const answer = await this.request(
          // A share that starts again by itself sends the browser family too, through here.
          { type: "shares", request: startRequest(kind, offer, this.media, handOver) },
          (change) => (change.type === "published" || change.type === "refused") && change.kind === kind,
        );
        if (answer.type !== "published") return false;
        await this.media.accept(answer.answer);
        return true;
      });
      if (!live) throw new Error("the share was refused");
      tabLog.info("share.confirmed", { kind });
      this.update(kind, { state: "live" });
      this.media.notes(capture, (notes) => {
        this.mine = this.mine.map((share) => (share.capture === capture ? { ...share, notes } : share));
      });
      // The browser ended it while it was starting: it stops now that it can.
      if (this.over.has(capture)) this.stop(kind);
    } catch (error) {
      tabLog.warn("share.failed", { kind, error });
      this.media.stop(capture);
      this.mine = this.mine.filter((share) => share.capture !== capture);
      this.failed = { kind, why: null };
    }
  }

  /**
   * Stops this tab's share of `kind`. The capture stops at once; the share stays listed
   * as stopping until the instance says it has ended for everyone.
   */
  stop(kind: ShareKind) {
    const share = this.mine.find((own) => own.kind === kind);
    if (share?.state !== "live") return;
    tabLog.info("share.stopped", { kind });
    if (share.capture) this.media.stop(share.capture);
    this.update(kind, { state: "stopping" });
    // Sent again on the next socket if this one is lost.
    this.send({ type: "shares", request: { type: "stop", kind } });
  }

  /**
   * The quality this tab watches `share` at: the one it just chose, until the instance
   * answers, or the one the instance says.
   */
  quality(share: LiveShare): QualityChoice {
    const chosen = this.choosing.find((candidate) => sameShare(candidate.share, share));
    if (chosen) return chosen.quality;
    return this.view ? qualityOf(this.view.watching, share) : "auto";
  }

  /**
   * Watches `share`, a share this tab watches that goes out at two qualities, at
   * `quality`: "Auto", "1080p" or "720p". The instance sets it on the media server
   * mid-watch, and says which quality the tab then watches at.
   */
  chooseQuality(share: LiveShare, quality: QualityChoice) {
    if (!this.watches(share) || this.quality(share) === quality) return;
    share = { member: share.member, kind: share.kind };
    tabLog.info("quality.chosen", { share, quality });
    this.choosing = [...this.choosing.filter((candidate) => !sameShare(candidate.share, share)), { share, quality }];
    this.send({ type: "watching", request: { type: "quality", share, quality } });
  }

  /** Whether this tab watches `share`: the instance has it on the tab's stage. */
  watches(share: LiveShare): boolean {
    return !!this.view?.watching.stage.some((watched) => sameShare(watched, share));
  }

  /**
   * Whether `share` is on this tab's stage as the member last chose it: watched or asked
   * for, and not let go of since. The page shows this from the click on, while the
   * instance and the media server catch up.
   */
  wants(share: LiveShare): boolean {
    const has = (list: LiveShare[]) => list.some((candidate) => sameShare(candidate, share));
    if (has(this.rewatch)) return true;
    if (has(this.unwanted) || has(this.leaving)) return false;
    return this.watches(share) || has(this.asking);
  }

  /**
   * The shares on this tab's stage as the member chose them (`wants`): those the instance
   * has on it, in the order it began watching them, then those still being asked for.
   */
  get staged(): LiveShare[] {
    const stage = this.view?.watching.stage ?? [];
    const asked = this.asking.filter((share) => !stage.some((watched) => sameShare(watched, share)));
    return [...stage, ...asked].filter((share) => this.wants(share));
  }

  /**
   * The page has shown the first frame of `share`'s picture: the end of its arrival, for
   * the timings a watch leaves in the page's log and the browser's performance timeline.
   */
  shown(share: LiveShare) {
    this.opened(share);
    const ms = this.timings.shown(keyOf(share));
    tabLog.info("watch.shown", { share, ...(ms === undefined ? {} : { ms }) });
  }

  /**
   * Watches `share` if this tab does not, and stops watching it if it does: a click on
   * its icon. The rest of the stage stays as it is, and the tab follows nobody. Either
   * shows at once (`wants`).
   */
  toggle(share: LiveShare) {
    this.chosen();
    this.following = null;
    if (this.wants(share)) this.drop(share);
    else void this.watch(share);
  }

  /**
   * Follows `member`: the stage becomes everything they share, now and later. Following
   * the member already watched alone changes nothing.
   */
  follow(member: string) {
    this.chosen();
    this.following = member;
    this.only((share) => share.member === member);
  }

  /**
   * A one-off pick of what others share in the room: every webcam, everything, or
   * nothing. The stage becomes exactly that, and the tab follows nobody.
   */
  pick(what: Shortcut) {
    this.chosen();
    this.following = null;
    this.only(this.chooses(what));
  }

  /**
   * The one-off pick the stage holds as the member chose it (`staged`), from the click
   * on: "nothing" while it is empty, and "everything" over "webcams" while only webcams
   * are live. Null while it holds anything else, such as a share started since, and
   * while the tab follows a member, whose stage is about a person even when empty.
   */
  get picked(): Shortcut | null {
    if (this.following) return null;
    const staged = this.staged;
    const live = this.view?.shares.live ?? [];
    const holds = (what: Shortcut) => {
      const chosen = live.filter(this.chooses(what));
      return chosen.length === staged.length && chosen.every((share) => staged.some((on) => sameShare(on, share)));
    };
    return PICKED_FIRST.find(holds) ?? null;
  }

  /** Which live shares a pick puts on the stage. */
  private chooses(what: Shortcut): (share: LiveShare) => boolean {
    const you = this.view?.people.you.id;
    return (share) => what !== "nothing" && share.member !== you && (what === "everything" || share.kind === "webcam");
  }

  /**
   * Watches `share` on this tab: the receiving connection the first time, the instance's
   * pull and the media server's offer, the browser's answer. The share is on the stage
   * once the instance says `watched`. A refused watch leaves the stage as it was. One
   * asked for while the receiving connection is being replaced waits until it is done.
   * One refused because that connection is blocked replaces it, in its own turn, or makes
   * a new one if the instance let go of it, and asks once more.
   */
  private async watch(share: LiveShare) {
    if (this.unwanted.some((candidate) => sameShare(candidate, share))) {
      this.unwanted = this.unwanted.filter((candidate) => !sameShare(candidate, share));
    }
    // Still leaving: watched afresh once the instance has closed its pull.
    if (this.leaving.some((candidate) => sameShare(candidate, share))) {
      this.leaving = this.leaving.filter((candidate) => !sameShare(candidate, share));
      this.rewatch = [...this.rewatch, { member: share.member, kind: share.kind }];
      this.expect(share);
      return;
    }
    if (this.watches(share) || this.asking.some((asked) => sameShare(asked, share))) return;
    // The instance refuses every watch while the usage budget is used up: nothing to show.
    if (this.view?.usage.budget === "used up") return;
    // Asked for by its name alone, whatever else the room's list says of it.
    share = { member: share.member, kind: share.kind };
    tabLog.info("watch.asked", { share });
    this.asking = [...this.asking, share];
    this.gone = null;
    // Its time begins with its turn: "Watch everything" asks for one share after another.
    this.opened(share);
    const timing = this.timings.start(keyOf(share));
    let lost = false;
    try {
      if (!(await this.connected("receiving"))) {
        tabLog.warn("watch.failed", { share, why: "no receiving connection" });
        return;
      }
      timing.step("media connection");
      await this.negotiate("receiving", async () => {
        timing.step("turn");
        this.expect(share);
        // Let go of while this waited its turn, behind a replacement that carried nothing
        // or had nothing to replace: a new one first.
        if (!this.sides.receiving.made && !(await this.connected("receiving"))) {
          tabLog.warn("watch.failed", { share, why: "no receiving connection" });
          return;
        }
        const ask = () =>
          this.request(
            { type: "watching", request: { type: "watch", share } },
            (change) => (change.type === "pulled" || change.type === "pull-refused") && sameShare(change.share, share),
            ANSWERED_WITHIN_MS,
          );
        let pulled = await ask();
        if (pulled.type === "pull-refused" && pulled.blocked) {
          // The receiving connection takes no pull until an offer that never reached the tab is
          // answered: replaced first, or made anew if the instance let go of it, then asked once more.
          // A replacement that could not be made leaves it blocked: the watch fails, and the
          // next click asks again.
          tabLog.info("watch.blocked", { share, made: this.sides.receiving.made });
          const replaced = this.sides.receiving.made ? await this.replacing("blocked") : false;
          if (this.sides.receiving.made && !replaced) {
            tabLog.warn("watch.failed", { share, why: "the blocked receiving connection was not replaced" });
            return;
          }
          if (!this.sides.receiving.made && !(await this.connected("receiving"))) {
            tabLog.warn("watch.failed", { share, why: "no receiving connection" });
            return;
          }
          pulled = await ask();
        }
        timing.step("pull");
        if (pulled.type !== "pulled") {
          tabLog.warn("watch.refused", { share });
          return;
        }
        tabLog.info("watch.pulled", { share, offer: pulled.offer, video: pulled.video, ...(pulled.audio ? { audio: pulled.audio } : {}) });
        // Again: given up on and picked again while its offer was on its way, it has no time left.
        this.expect(share);
        const { answer, taken } = await this.takePull(share, pulled);
        if (!taken) {
          tabLog.warn("watch.failed", { share, why: "the media server failed the answer" });
          return;
        }
        const ms = timing.step("answer");
        tabLog.info("watch.confirmed", { share, answer, ms });
      });
    } catch (error) {
      // The connection was lost on the way: the stage comes back with the room's state.
      tabLog.warn("watch.failed", { share, error });
      lost = true;
    } finally {
      // Let go of a share the tab stopped wanting on the way, now that its negotiation is
      // done. One whose answer the lost socket never brought stays let go of: the room's
      // state on the next socket says whether the instance pulled it all the same.
      const unwanted = this.unwanted.some((candidate) => sameShare(candidate, share));
      this.asking = this.asking.filter((asked) => !sameShare(asked, share));
      if (!this.pictures.some((picture) => sameShare(picture.share, share))) this.timings.clear(keyOf(share));
      const away = lost && !this.synced;
      if (!away || !unwanted) {
        this.unwanted = this.unwanted.filter((candidate) => !sameShare(candidate, share));
        if (unwanted) this.drop(share);
      }
      if (away && !unwanted) this.missed = [...this.missed, share];
      else if (!unwanted && !this.wants(share) && !this.pictures.some((picture) => sameShare(picture.share, share))) this.unopened(share);
    }
  }

  /**
   * Gives `share`, whose turn it is or whose pull has come, its time to bring a picture. It has
   * it again while it cannot come: the network is away, or it was let go of and is still being
   * asked for. It has it once more when a replacement is to pull it (`replaced`), no longer, as the
   * media server may be failing every one. Only a page that is seen counts it: the browser may
   * draw no frame of one that is not.
   */
  private expect(share: LiveShare, { replaced = false } = {}) {
    this.opened(share);
    const timer = setTimeout(() => {
      this.expected.delete(keyOf(share));
      const replacing = !replaced && (this.sides.receiving.unanswered || this.replaceAgain);
      const unwanted = !this.wants(share);
      if (unwanted ? this.asking.some((asked) => sameShare(asked, share)) : !this.synced) return this.expect(share);
      if (!unwanted && replacing) return this.expect(share, { replaced: true });
      if (unwanted) return;
      if (document.hidden) {
        const again = () => this.expect(share);
        document.addEventListener("visibilitychange", again, { once: true });
        this.expected.set(keyOf(share), () => document.removeEventListener("visibilitychange", again));
        return;
      }
      tabLog.warn("watch.failed", { share, why: `no picture within ${OPENS_WITHIN_MS / 1000} seconds` });
      this.drop(share);
      this.unopened(share);
    }, OPENS_WITHIN_MS);
    this.expected.set(keyOf(share), () => clearTimeout(timer));
  }

  /** The viewer has chosen again: what became of the last choice is said no more. */
  private chosen() {
    this.gone = null;
    this.missed = [];
  }

  /** `share` has its picture, or the media client has none to give it: it is waited for no more. */
  private opened(share: LiveShare) {
    this.expected.get(keyOf(share))?.();
    this.expected.delete(keyOf(share));
  }

  /** `share`, which the viewer wants, is off the stage while it is live: the stage names it, unless it says watching has stopped. */
  private unopened(share: LiveShare) {
    this.opened(share);
    const { view } = this;
    if (!view || view.usage.budget === "used up" || !view.shares.live.some((live) => sameShare(live, share))) return;
    this.gone = { share, name: this.nameOf(share), why: "unopened" };
  }

  /** The name of `share`'s sharer. */
  private nameOf(share: LiveShare): string {
    return this.names.get(share.member) ?? "";
  }

  /** Names in `gone` what `message` took off the stage, which held `staged` before it. */
  private leftStage(staged: readonly LiveShare[], message: ServerMessage) {
    const view = this.view!;
    const isLive = (share: LiveShare) => view.shares.live.some((live) => sameShare(live, share));
    // One that did not open and has ended since is no longer there to try again.
    const missed = this.gone?.why === "unopened" ? [this.gone.share] : [];
    const ended = [...staged, ...missed].filter((share) => !isLive(share)).at(-1);
    if (ended) {
      // Its end and its leaving the stage are two messages: named at the first.
      const named = this.gone?.why === "ended" && sameShare(this.gone.share, ended);
      if (!named) this.gone = { share: ended, name: this.nameOf(ended), why: "ended" };
    }
    // Let go of by the instance, as when it could not be carried to a new connection. Without
    // `failed`, what took it says so itself: a stop of all watching, or its end here.
    else if (message.type === "watching" && message.change.type === "unwatched" && message.change.failed) {
      const { share } = message.change;
      if (staged.some((on) => sameShare(on, share)) && !this.wants(share)) this.unopened(share);
    }
    // Every share leaves at once then, and the stage says that instead.
    if (view.usage.budget === "used up") this.gone = null;
  }

  /**
   * Stops watching `share` on this tab, and follows nobody: "stop watching" on the share.
   * It leaves the stage once the instance has closed its pull.
   */
  unwatch(share: LiveShare) {
    this.chosen();
    this.following = null;
    this.drop(share);
  }

  /** Makes the stage the live shares `keep` chooses: watches those it lacks and stops the rest. */
  private only(keep: (share: LiveShare) => boolean) {
    for (const share of [...(this.view?.watching.stage ?? []), ...this.asking]) if (!keep(share)) this.drop(share);
    for (const share of this.view?.shares.live ?? []) if (keep(share)) void this.watch(share);
  }

  /**
   * Stops watching `share`, which leaves the stage at once (`wants`). One still being
   * asked for is let go of once the instance says it is watched, since its pull is under
   * way. One to be watched afresh is not, its unwatch being on its way already.
   */
  private drop(share: LiveShare) {
    if (!this.wants(share)) return;
    share = { member: share.member, kind: share.kind };
    tabLog.info("watch.left", { share });
    if (this.rewatch.some((candidate) => sameShare(candidate, share))) {
      this.rewatch = this.rewatch.filter((candidate) => !sameShare(candidate, share));
      if (this.watches(share)) this.leaving = [...this.leaving, share];
    } else if (this.watches(share)) {
      this.leaving = [...this.leaving, share];
      this.send({ type: "watching", request: { type: "unwatch", share } });
    } else this.unwanted = [...this.unwanted, share];
  }

  /** Leaves the room: the instance ends this tab's presence, and what it shares, at once. */
  close() {
    this.usage.stop();
    for (const stop of this.listening.values()) stop();
    this.listening.clear();
    for (const stop of this.expected.values()) stop();
    this.expected.clear();
    for (const purpose of PURPOSES) this.sides[purpose] = newSide();
    this.unhearCameras();
    // One still waiting for a sending connection is not the media client's to stop yet.
    for (const { capture } of this.mine) if (capture) this.media.stop(capture);
    this.media.close();
    this.socket.close();
  }

  private receive(message: ServerMessage) {
    if (message.type === "media") {
      const index = this.waiting.findIndex((request) => request.accepts(message.change));
      if (index >= 0) {
        this.waiting.splice(index, 1);
        return;
      }
      // The instance let go of one of the tab's connections: the sending one's media
      // faltered too long, or the receiving one carries nothing any more. The next share
      // or watch makes a new one.
      if (message.change.type === "dropped") {
        const { connection } = message.change;
        tabLog.warn("media.dropped", { connection, made: this.sides[connection].made });
        if (connection === "receiving" && this.sides.receiving.made) this.usage.report({ final: true });
        this.resetMedia(connection);
      }
      // The page gave these up with a lost socket: the pull or the answer was still on its way.
      if (message.change.type === "pulled") this.unanswered("its offer came too late");
      if (message.change.type === "answered" && message.change.failed) this.unanswered("the media server failed the answer");
      if (message.change.type === "handed-over") this.handedOverFrom(message.change.kind);
      if (message.change.type === "moved") this.moved(message.change);
      if (message.change.type === "renewed") void this.renew(message.change.connection, message.change.iceServers);
      return;
    }
    const before = this.view;
    const { staged } = this;
    this.view = applyMessage(this.view, message);
    for (const person of this.view?.people.members ?? []) this.names.set(person.id, person.name);
    if (before) this.leftStage(staged, message);
    if (message.type === "state" && before) this.rejoined(before, message.media);
    if (message.type === "state") {
      this.synced = true;
      for (const share of this.missed.splice(0)) if (!this.wants(share)) this.unopened(share);
      this.tab = message.tab;
      this.runs.rejoined();
    }
    if (message.type === "shares" && message.change.type === "ended") this.ended(message.change.share);
    if (message.type === "watching" && message.change.type === "unwatched") this.unwatched(message.change.share);
    // The instance has answered a choice of quality, or the share left the stage. A whole
    // new state after a reconnect answers every choice whose answer was lost with the socket.
    if (message.type === "state") this.choosing = [];
    if (message.type === "watching" && (message.change.type === "quality" || message.change.type === "unwatched")) {
      const { share } = message.change;
      this.choosing = this.choosing.filter((candidate) => !sameShare(candidate.share, share));
    }
    // A share of a rebuilt stage is watched again: back to the quality it was watched at.
    if (message.type === "watching" && message.change.type === "watched") {
      const { share } = message.change;
      const restored = this.restoring.find((candidate) => sameShare(candidate.share, share));
      this.restoring = this.restoring.filter((candidate) => candidate !== restored);
      if (restored) this.chooseQuality(share, restored.quality);
    }
    // A share the member followed starts: it joins the stage by itself.
    if (message.type === "shares" && message.change.type === "started" && message.change.share.member === this.following)
      void this.watch(message.change.share);
    // Watching is allowed again after the usage budget stop: a tab following a member
    // watches what they share once more, as it would a share they started.
    if (message.type === "usage" && before?.usage.budget === "used up" && message.change.budget !== "used up" && this.following)
      this.follow(this.following);
    // The member followed has left the room: the tab follows nobody.
    if (this.following && !this.view?.presence.present.includes(this.following)) this.following = null;
    // A share has left once the instance has it off the stage, however that came about.
    if (this.leaving.some((share) => !this.watches(share))) this.leaving = this.leaving.filter((share) => this.watches(share));
  }

  /**
   * A new socket brought the whole room again, after the tab held `before`. The same tab,
   * back within its grace period, lets go of what ended while it was away, and ends a share
   * of its own it does not know of (`endUnknown`). A tab whose
   * grace period ran out finds its media connections gone with everything on them, and
   * builds them again: its shares start again with the captures it still holds, unless a
   * share of that kind of the member's went live meanwhile from elsewhere, and it
   * watches again what it watched, where those shares are still live. Nobody who watched
   * its shares before is carried over: for them those shares ended. Each connection is
   * looked at on its own: one the instance no longer holds is built again.
   */
  private rejoined(before: RoomView, media: MediaState) {
    const made = PURPOSES.filter((purpose) => this.sides[purpose].made);
    const lost = made.filter((purpose) => !media.connected.includes(purpose));
    tabLog.info("media.rejoined", { connected: media.connected, made, sending: media.sending, rebuild: lost });
    const view = this.view!;
    const you = view.people.you.id;
    const liveOfYours = (kind: ShareKind) =>
      view.shares.live.some((share) => share.member === you && share.kind === kind);
    // A watch let go of on its way, whose answer the lost socket never brought: it leaves
    // the stage if the instance pulled it all the same.
    for (const share of this.unwanted) if (this.watches(share)) this.leaving = [...this.leaving, share];
    this.unwanted = this.unwanted.filter((share) => this.asking.some((asked) => sameShare(asked, share)));

    if (!lost.includes("sending")) {
      for (const own of this.mine) {
        if (own.state === "starting") continue;
        // Started from another tab or device while this one was away.
        if (!media.sending.includes(own.kind) && liveOfYours(own.kind)) this.handedOverFrom(own.kind);
        else if (!media.sending.includes(own.kind)) this.tidy(own);
        // A stop the lost socket never carried.
        else if (own.state === "stopping") this.send({ type: "shares", request: { type: "stop", kind: own.kind } });
      }
      this.endUnknown(media.sending);
      // The instance may have missed the sending connection faltering or recovering.
      if (this.sides.sending.made)
        this.send({ type: "media", request: { type: this.sides.sending.health !== "fine" ? "faltering" : "recovered" } });
    }
    if (!lost.includes("receiving")) {
      for (const picture of this.pictures) if (!this.watches(picture.share)) this.unwatched(picture.share);
      if (this.sides.receiving.made) {
        // An unwatch the lost socket may never have carried, of a share leaving or to be watched afresh.
        for (const share of [...this.leaving, ...this.rewatch])
          if (this.watches(share)) this.send({ type: "watching", request: { type: "unwatch", share } });
        // A watch whose pull the lost socket never brought is on the stage with no picture:
        // ask again, unless a replacement is to pull it, with every other.
        for (const share of media.unanswered ? [] : view.watching.stage) {
          if ([...this.leaving, ...this.rewatch].some((other) => sameShare(other, share))) continue;
          if (this.pictures.some((picture) => sameShare(picture.share, share))) continue;
          this.rewatch = [...this.rewatch, share];
          this.send({ type: "watching", request: { type: "unwatch", share } });
        }
        // A replacement the lost socket cut short starts again, until one is made: this tab
        // may be on the new connection already, with pictures still on the old one.
        if (this.replaceAgain) this.unanswered("its replacement was cut short");
        // The last offer, or its answer, was lost with the socket. One this tab is about to
        // answer after all is answered in the turn before the replacement's, which is then not made.
        if (media.unanswered) this.unanswered("lost with the socket");
      }
    }

    if (lost.length > 0) void this.rebuild(before.watching, lost);
  }

  /**
   * Ends whichever of the shares the instance says this tab sends (`sending`) the page does
   * not know of: one whose `published` a lost socket never brought, which the page gave up
   * and stopped capturing, live for everyone else with nothing sent. A share the page is
   * starting now is not that one: the instance refuses it, or has not heard of it yet.
   *
   * With no other share here, the sending connection goes too. The page never had the answer
   * to its offer, so no browser ever joined it. The media server drops a receiving session
   * nobody joins within seconds; whether a sending one goes the same way has not been seen
   * (`docs/media-server.md`), so the next share does not rely on it.
   */
  private endUnknown(sending: readonly ShareKind[]) {
    const unknown = sending.filter((kind) => !this.mine.some((own) => own.kind === kind && own.state !== "starting"));
    if (unknown.length === 0) return;
    tabLog.warn("share.unknown", { kinds: unknown });
    if (this.mine.length === 0 && this.sides.sending.made) void this.reconnectMedia();
    else for (const kind of unknown) this.send({ type: "shares", request: { type: "stop", kind } });
  }

  /**
   * Builds the tab's `lost` media connections again, the instance having closed the old
   * ones with everything on them: a new one, made by the first share or watch. Its shares
   * start again with the captures it still holds, unless a share of that kind of the
   * member's is live from elsewhere, and it watches again what was on `before`'s stage
   * and still is live, or follows again the member it followed. Settles once each has
   * been asked for.
   */
  private rebuild(before: RoomView["watching"], lost: readonly MediaPurpose[]): Promise<unknown> {
    tabLog.warn("media.rebuild", { connections: lost, stage: before.stage, mine: this.mine.map((own) => ({ kind: own.kind, state: own.state })) });
    const view = this.view!;
    const you = view.people.you.id;
    const liveOfYours = (kind: ShareKind) =>
      view.shares.live.some((share) => share.member === you && share.kind === kind);
    for (const purpose of lost) this.resetMedia(purpose);
    const asked: Promise<unknown>[] = [];
    if (lost.includes("sending"))
      for (const own of this.mine) {
        // One still starting finds the new connection by itself.
        if (own.state === "starting") continue;
        if (own.state === "live" && own.capture && !liveOfYours(own.kind)) {
          this.update(own.kind, { state: "starting" });
          asked.push(this.publish(own.kind, own.capture));
        } else if (own.state === "live" && liveOfYours(own.kind)) {
          // Started from another tab or device meanwhile.
          this.handedOverFrom(own.kind);
        } else {
          this.tidy(own);
        }
      }
    if (!lost.includes("receiving")) return Promise.all(asked);
    this.pictures = [];
    // A watch at a chosen quality goes back to it once watched again; a new watch would be at Auto.
    this.restoring = before.qualities;
    // What was leaving went with the old connection, and is not watched again. What was
    // to be watched afresh is, being on `before`'s stage.
    const left = this.leaving;
    this.leaving = [];
    this.rewatch = [];
    if (this.following) this.follow(this.following);
    else
      for (const share of before.stage)
        if (view.shares.live.some((live) => sameShare(live, share)) && !left.some((gone) => sameShare(gone, share)))
          asked.push(this.watch(share));
    return Promise.all(asked);
  }

  /**
   * The instance handed `connection` a fresh relay credential, 11 hours after its last was
   * minted. On a direct path the tab takes it silently. On the relay the sending
   * connection restarts with it, and reconnects the ordinary way if the restart fails, or
   * if the switch in `renewal.ts` says to reconnect instead; the receiving connection is
   * replaced, since it is never restarted.
   */
  private async renew(connection: MediaPurpose, iceServers: IceServer[]) {
    const side = this.sides[connection];
    if (!side.made) return;
    side.iceServers = iceServers;
    const relayed = await this.media.relayed(connection).catch(() => false);
    const how = renewal(relayed);
    tabLog.info("media.renew", { connection, how, relayed });
    if (how === "silently") {
      this.media.renew(connection, iceServers);
      return;
    }
    if (connection === "receiving") {
      await this.replace("renewed");
      return;
    }
    if (how === "restart" && (await this.restart(iceServers))) return;
    await this.reconnectMedia();
  }

  /**
   * Restarts the sending connection with the fresh credential `iceServers`, as its next
   * negotiation. True once the connection has its path back.
   */
  private restart(iceServers: IceServer[]): Promise<boolean> {
    return this.negotiate("sending", async () => {
      if (!this.sides.sending.made) return false;
      const { sdp: offer, mid } = await this.media.restart(iceServers);
      tabLog.info("pc.restart", { offer, mid });
      const answer = await this.request(
        { type: "media", request: { type: "restart", offer, mid } },
        (change) => change.type === "restarted" || change.type === "restart-refused",
      ).catch(async (error: unknown) => {
        await this.media.abandonRestart();
        throw error;
      });
      if (answer.type !== "restarted") {
        tabLog.warn("pc.restart-failed", { why: "refused" });
        await this.media.abandonRestart();
        return false;
      }
      await this.media.restarted(answer.answer);
      tabLog.info("pc.restarted");
      return true;
    }).catch((error: unknown) => {
      tabLog.warn("pc.restart-failed", { error });
      return false;
    });
  }

  /**
   * The ordinary reconnect path on the same socket, after a failed restart of the sending
   * connection: the instance ends every share it carried and lets it go, and the tab
   * builds it again (`rebuild`). The stage says "Reconnecting…" meanwhile. Done once.
   */
  private async reconnectMedia() {
    if (!this.sides.sending.made || this.rebuilding || !this.view) return;
    tabLog.warn("media.reconnect", { connection: "sending" });
    this.rebuilding = true;
    const before = this.view.watching;
    // Its own shares end on the old connection, but keep their captures for the new one.
    for (const own of this.mine) if (own.state === "live" && own.capture) this.carrying.add(own.capture);
    try {
      await this.negotiate("sending", () =>
        this.request(
          { type: "media", request: { type: "reconnect" } },
          (change) => change.type === "dropped" && change.connection === "sending",
        ),
      );
      this.carrying.clear();
      await this.rebuild(before, ["sending"]);
    } catch (error) {
      // The socket was lost on the way: the room's state on the next one says whether
      // the instance let the connection go, and the tab rebuilds from that.
      tabLog.warn("media.reconnect-failed", { error });
    } finally {
      this.carrying.clear();
      this.rebuilding = false;
    }
  }

  /** The instance closed this tab's pull of `share`: the tab lets go of its picture. */
  private unwatched(share: LiveShare) {
    this.dropPicture(share);
    if (this.rewatch.some((candidate) => sameShare(candidate, share))) {
      this.rewatch = this.rewatch.filter((candidate) => !sameShare(candidate, share));
      void this.watch(share);
    }
  }

  /** Lets go of the picture of `share`, if the tab has one. */
  private dropPicture(share: LiveShare) {
    const picture = this.pictures.find((candidate) => sameShare(candidate.share, share));
    if (!picture) return;
    this.timings.clear(keyOf(share));
    this.listening.get(keyOf(share))?.();
    this.listening.delete(keyOf(share));
    this.media.drop(picture.pulled);
    this.pictures = this.pictures.filter((candidate) => candidate !== picture);
  }

  /**
   * A share this tab watches was handed over to another tab or device of its sharer in
   * this room: the instance closed the old pull and pulled the new share in its place. It
   * stays on the stage; its picture is the new one once the tab has answered, in turn
   * with its other negotiations. A replacement of the receiving connection that went
   * through first pulled the new share onto the new connection as one of its steps, so
   * this offer, for the old one, is not taken.
   */
  private moved({ share, offer, video, audio }: Extract<MediaChange, { type: "moved" }>) {
    // The state of a socket opened while the watch was moved left it out.
    if (!this.watches(share)) this.view = applyMessage(this.view, { type: "watching", change: { type: "watched", share } });
    const replacements = this.replacements;
    void this.negotiate("receiving", async () => {
      if (this.replacements !== replacements) {
        tabLog.info("watch.moved", { share, video, by: "the replacement" });
        return;
      }
      this.dropPicture(share);
      await this.takePull(share, { offer, video, ...(audio === undefined ? {} : { audio }) });
      tabLog.info("watch.moved", { share, video });
    }).catch((error: unknown) => {
      // The connection was lost on the way: the stage comes back with the room's state.
      tabLog.warn("watch.failed", { share, error, during: "a hand-over" });
    });
  }

  /**
   * The member started this tab's share of `kind` from another tab or device instead: the
   * instance has closed it here. The tab lets go of its capture, and the page says why.
   */
  private handedOverFrom(kind: ShareKind) {
    tabLog.info("share.handed-over", { kind });
    const own = this.mine.find((candidate) => candidate.kind === kind && candidate.state !== "starting");
    if (own) this.tidy(own);
    if (!this.handedOver.includes(kind)) this.handedOver = [...this.handedOver, kind];
  }

  /**
   * Takes the media server's `offer` pulling `share` onto the receiving connection: the
   * share's picture is the new one at once, and the instance has the tab's `answer`, which
   * this gives, once it settles. `taken` says whether the media server has it too; if not,
   * the connection is replaced (`unanswered`).
   */
  private async takePull(
    share: LiveShare,
    { offer, video, audio }: { offer: string; video: string; audio?: string },
  ): Promise<{ answer: string; taken: boolean }> {
    const side = this.sides.receiving;
    const { answer, stream, pulled } = await this.media.pull(offer, share.kind, video, audio);
    this.pictures = [...this.pictures.filter((picture) => !sameShare(picture.share, share)), { share, video, stream, pulled, received: null }];
    this.listen(share, video);
    // Its picture may come now, however long its pull took. One that has shown a frame is waited for no more.
    if (this.expected.has(keyOf(share))) this.expect(share);
    if (!stream) this.opened(share);
    const answered = await this.request({ type: "media", request: { type: "answer", answer } }, (change) => change.type === "answered");
    const taken = !(answered.type === "answered" && answered.failed);
    if (taken) this.usable(side);
    else if (this.sides.receiving === side) this.unanswered("the media server failed the answer");
    return { answer, taken };
  }

  /**
   * The last offer to the receiving connection will have no answer, for `why`: a share on
   * the stage has no picture, and the media server takes no other pull there. Or its
   * replacement was cut short. The connection is replaced (`recover`), which pulls every
   * share on the stage again.
   */
  private unanswered(why: string) {
    const side = this.sides.receiving;
    if (!side.made) return;
    tabLog.warn("media.unanswered", { connection: "receiving", why });
    side.unanswered = true;
    if (side.recovering) side.wake?.();
    else void this.recover("receiving");
  }

  /** The receiving connection `side` waits for no answer any more: a wait to replace it for that (`recover`) is over. */
  private usable(side: Side) {
    if (!side.unanswered) return;
    side.unanswered = false;
    side.wake?.();
  }

  /** Keeps the picture of `share`, arriving on `video`, told of the quality it arrives at. */
  private listen(share: LiveShare, video: string) {
    this.listening.get(keyOf(share))?.();
    const stop = this.media.received(video, (received) => {
      this.pictures = this.pictures.map((picture) =>
        picture.video === video && sameShare(picture.share, share) ? { ...picture, received } : picture,
      );
    });
    this.listening.set(keyOf(share), stop);
  }

  /** Runs `negotiation` on the `connection` once every earlier one on it is done. */
  private negotiate<T>(connection: MediaPurpose, negotiation: () => Promise<T>): Promise<T> {
    const turn = this.negotiating[connection].then(negotiation);
    this.negotiating[connection] = turn.catch(() => undefined);
    return turn;
  }

  /** A share ended. If it was this tab's own, the tab tidies its side. */
  private ended(share: LiveShare) {
    if (share.member !== this.view?.people.you.id) return;
    const own = this.mine.find((candidate) => candidate.kind === share.kind && candidate.state !== "starting");
    if (!own || (own.capture && this.carrying.has(own.capture))) return;
    this.tidy(own);
  }

  /** Stops `own`'s capture and forgets the share. */
  private tidy(own: OwnShare) {
    if (own.capture) this.media.stop(own.capture);
    this.mine = this.mine.filter((candidate) => candidate !== own);
  }

  /**
   * Replaces the receiving connection with a new one, as its next negotiation: the tab
   * sends the old one's final total, the instance makes the new one and pulls each watch
   * onto it in turn, each picture moving over as the tab answers its pull, and then
   * closes the old pulls. Every other negotiation on the receiving connection, a watch
   * asked for meanwhile among them, waits until it is done, and every offer the tab gets
   * meanwhile, a hand-over's among them, is one of its steps. True once it is.
   *
   * Unavailable because the media server or the relay failed, the tab keeps its old
   * connection and the reports on it, and may ask again. Unavailable with nothing to
   * replace, or not allowed, asking again cannot help: the tab lets go of its receiving
   * connection as on `dropped`, the final total having gone already, and its next watch
   * makes a new one.
   */
  private replace(why: ReplaceWhy = "failed"): Promise<boolean> {
    this.replaceAgain = false;
    // An answer that went through after all, in a turn before this one, leaves nothing to replace.
    const needed = () => why !== "unanswered" || this.sides.receiving.unanswered;
    return this.negotiate("receiving", async () => needed() && (await this.replacing(why))).catch((error: unknown) => {
      // The socket was lost on the way: asked for again once the next one has the room.
      tabLog.warn("media.replace-failed", { connection: "receiving", error });
      return false;
    });
  }

  /**
   * `replace`'s replacement, run in the receiving connection's turn that is already this
   * one's: a watch refused as blocked runs it before asking again. Throws when the socket
   * is lost on the way.
   */
  private async replacing(why: ReplaceWhy): Promise<boolean> {
    const side = this.sides.receiving;
    if (!side.made) return false;
    tabLog.info("media.replace", { connection: "receiving", watching: this.pictures.length, why });
    this.usage.stop();
    this.usage.report({ final: true });
    await this.usage.sent();
    this.replaceAgain = true;
    const made = await this.request(
      { type: "media", request: { type: "replace" } },
      (change) => (change.type === "connected" || change.type === "unavailable") && change.connection === "receiving",
    );
    if (made.type !== "connected") {
      this.replaceAgain = false;
      const reason = made.type === "unavailable" ? made.reason : "failed";
      tabLog.warn("media.unavailable", { connection: "receiving", during: "a replacement", reason });
      if (reason !== "failed") {
        this.letGoOfReceiving(side);
        return false;
      }
      // The instance has the tab on the connection it was on: its watches stay on it, as do the reports.
      this.usage.start();
      return false;
    }
    this.replacements += 1;
    side.iceServers = made.iceServers;
    side.health = "fine";
    this.usable(side);
    this.media.replace(made.iceServers, (health) => this.healthChanged("receiving", health));
    this.usage.start();
    for (;;) {
      const step = await this.awaitChange(
        (change) =>
          change.type === "pulled" || change.type === "replaced" || (change.type === "dropped" && change.connection === "receiving"),
      );
      if (step.type === "dropped") {
        // It carried nothing, so the instance let go of it: before any watch waiting its turn.
        tabLog.warn("media.dropped", { connection: "receiving", during: "a replacement" });
        this.usage.report({ final: true });
        this.letGoOfReceiving(side);
        return false;
      }
      if (step.type !== "pulled") break;
      // The instance goes no further after a failed one: `unanswered` asks for another.
      if (!(await this.takePull(step.share, step)).taken) return false;
      // Its share ended while the media server pulled it: answered all the same, since
      // the media server takes no other offer until it is, and let go of.
      if (!this.watches(step.share)) this.dropPicture(step.share);
    }
    this.replaceAgain = false;
    this.media.retire();
    tabLog.info("media.replaced", { connection: "receiving", watching: this.pictures.length });
    return true;
  }

  /**
   * Lets go of the receiving connection `side` and the pictures on it, the instance holding
   * none for the tab any more: the next watch makes a new one. Unless a `dropped` heard
   * meanwhile let go of it already, and a watch since asked for another.
   */
  private letGoOfReceiving(side: Side) {
    if (this.sides.receiving !== side) return;
    for (const picture of this.pictures) this.dropPicture(picture.share);
    this.resetMedia("receiving");
  }

  /** Lets go of `connection`, keeping the captures: the next share or watch makes a new one. */
  private resetMedia(connection: MediaPurpose) {
    if (connection === "receiving") {
      this.usage.stop();
      for (const stop of this.listening.values()) stop();
      this.listening.clear();
      this.replaceAgain = false;
    }
    this.media.reset(connection);
    this.sides[connection] = newSide();
  }

  /** The tab's `connection`, made the first time it is needed. False if it could not be made. */
  private connected(connection: MediaPurpose): Promise<boolean> {
    const side = this.sides[connection];
    const asked = (side.asked ??= (async () => {
      const change = await this.request(
        { type: "media", request: { type: "connect", connection } },
        (change) => (change.type === "connected" || change.type === "unavailable") && change.connection === connection,
      );
      // Let go of while it was being made: the next share or watch asks again.
      if (this.sides[connection] !== side) return false;
      if (change.type !== "connected") {
        tabLog.warn("media.unavailable", { connection, reason: change.type === "unavailable" ? change.reason : null });
        side.asked = null;
        return false;
      }
      tabLog.info("media.connected", { connection });
      side.iceServers = change.iceServers;
      this.media.connect(connection, change.iceServers, (health) => this.healthChanged(connection, health));
      side.made = true;
      if (connection === "receiving") this.usage.start();
      return true;
    })().catch((error: unknown) => {
      // The socket was lost before the answer came: the next share or watch asks again.
      tabLog.warn("media.unavailable", { connection, error });
      side.asked = null;
      return false;
    }));
    return asked;
  }

  /**
   * How `connection` is doing has changed. The instance hears when the sending
   * connection falters, which gives this tab's shares 30 seconds, and when it recovers;
   * a faltering receiving connection ends nothing. One the browser has given up on is
   * brought back (`recover`).
   */
  private healthChanged(connection: MediaPurpose, health: MediaHealth) {
    const side = this.sides[connection];
    (health === "fine" ? tabLog.info : tabLog.warn).call(tabLog, "media.health", { connection, health });
    const was = side.health;
    side.health = health;
    if (connection === "sending" && (health === "fine") !== (was === "fine"))
      this.send({ type: "media", request: { type: health === "fine" ? "recovered" : "faltering" } });
    if (health === "failed") void this.recover(connection);
    // One replaced for an offer unanswered is no more usable for being fine.
    else if (!side.unanswered) side.wake?.();
  }

  /**
   * Brings back `connection` the browser gave up on, or the receiving one once its last
   * offer will have no answer (`unanswered`), keeping every share and watch: the sending
   * connection is restarted, the receiving one replaced. Again after each try
   * that finds no path, as the network or the media server may still be down: 2 seconds
   * after each restart, and after each failed replacement a wait that doubles from 2
   * seconds up to 30 (`REPLACE_AGAIN_MS`). Stops once it recovers, by a try or by
   * itself, even in the middle of a wait, so the next time the browser gives it up starts
   * again from 2 seconds; or once it is no longer this tab's: the instance let it go, its
   * shares having faltered for 30 seconds; the instance had nothing to replace, or did
   * not allow it; or the tab left.
   */
  private async recover(connection: MediaPurpose) {
    const side = this.sides[connection];
    if (side.recovering) return;
    side.recovering = true;
    const givenUp = () => this.sides[connection] === side && side.made && (side.health === "failed" || side.unanswered);
    const why = () => (side.health === "failed" ? "failed" : "unanswered");
    try {
      for (let tries = 0; givenUp(); tries += 1) {
        if (connection === "sending" ? await this.restart(side.iceServers) : await this.replace(why())) return;
        if (!givenUp()) return;
        await new Promise<void>((resolve) => {
          side.wake = resolve;
          setTimeout(resolve, againAfter(connection, tries));
        });
        side.wake = null;
      }
    } finally {
      side.recovering = false;
    }
  }

  /** The next change in the media area that `matches`, which comes unasked. Fails when the socket is lost first. */
  private awaitChange<T extends MediaChange>(matches: (change: MediaChange) => change is T): Promise<T>;
  private awaitChange(matches: (change: MediaChange) => boolean): Promise<MediaChange>;
  private awaitChange(matches: (change: MediaChange) => boolean): Promise<MediaChange> {
    return new Promise<MediaChange>((resolve, reject) => {
      this.waiting.push({
        accepts: (change) => {
          if (!matches(change)) return false;
          resolve(change);
          return true;
        },
        lost: (why = "the connection was lost") => reject(new Error(why)),
      });
    });
  }

  /**
   * Sends `message` and gives the next change in the media area that `matches`, which
   * answers it. Fails at once when the connection is lost and the message could not go, and
   * after `withinMs` with no answer, if given.
   */
  private request(message: ClientMessage, matches: (change: MediaChange) => boolean, withinMs?: number): Promise<MediaChange> {
    const reply = this.awaitChange(matches);
    const asked = this.waiting.at(-1);
    if (withinMs !== undefined) {
      const timer = setTimeout(() => {
        this.waiting.splice(this.waiting.indexOf(asked!), 1);
        asked!.lost("no answer came");
      }, withinMs);
      const answered = () => clearTimeout(timer);
      reply.then(answered, answered);
    }
    if (!this.socket.send(message)) this.waiting.pop()?.lost();
    return reply;
  }

  private send(message: ClientMessage) {
    this.socket.send(message);
  }

  private update(kind: ShareKind, patch: Partial<OwnShare>) {
    this.mine = this.mine.map((share) => (share.kind === kind ? { ...share, ...patch } : share));
  }
}

/**
 * What the page sends to start a share of `kind` with `offer` from `media`. A screen
 * share says the browser family sending it, and whether it goes out at two qualities.
 * A hand-over says so.
 */
function startRequest(kind: ShareKind, offer: Offer, media: MediaClient, handOver: boolean): SharesRequest {
  const replacing = handOver ? { handOver: true as const } : {};
  if (kind === "webcam") return { type: "start", kind, offer: offer.sdp, video: offer.video, ...replacing };
  const audio = offer.audio ? { audio: offer.audio } : {};
  const twoQualities = media.plan(kind).qualities.length > 1 ? { twoQualities: true as const } : {};
  const browser = media.browser;
  return { type: "start", kind, offer: offer.sdp, video: offer.video, browser, ...audio, ...twoQualities, ...replacing };
}

/**
 * Why the tab replaces its receiving connection, as its `media.replace` line says: the
 * browser gave up on it, its last offer will have no answer or a lost socket cut its last
 * replacement short (`media.unanswered` says which), its relay credential was renewed while
 * on the relay, or a watch found it blocked.
 */
type ReplaceWhy = "failed" | "unanswered" | "renewed" | "blocked";

/** A share's key: its member and its kind. */
function keyOf(share: LiveShare): string {
  return `${share.member}:${share.kind}`;
}
