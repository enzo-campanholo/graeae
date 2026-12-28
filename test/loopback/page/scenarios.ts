// The loopback's scenarios: the real media client (`src/app/lib/media/browser.ts`) on one
// tab's two media connections, against the stand-in media server in the same page, driven
// the way the room client drives it (`src/app/lib/room-client.svelte.ts`). Each reports
// what it saw for `loopback.spec.ts` to check.

import { BrowserMediaClient } from "../../../src/app/lib/media/browser.ts";
import type { Capture, Pulled } from "../../../src/app/lib/media/client.ts";
import { streamSummaries, type Counted, type StreamSummary } from "../../../src/app/lib/media/stats.ts";
import type { StatsEntry } from "../../../src/app/lib/media/transport.ts";
import { totalsOf, soundAfterPicture } from "../../../src/app/lib/media/watch-delay.ts";
import { tabLog } from "../../../src/app/lib/log.ts";
import type { MediaPurpose, ShareKind } from "../../../src/shared/socket/index.ts";
import type { LogRequest, TabEvent } from "../../../src/shared/socket/log.ts";
import type { Camera } from "../../../src/app/lib/media/camera.ts";
import type {
  CameraScalesSeen,
  CameraSeen,
  StatsAcrossSeen,
  StatsLineSeen,
  StatsReplacedSeen,
  WatchesSeen,
  RunSeen,
  ScreenChange,
  ScreenCornersSeen,
  ScreenGoneSeen,
  SourceEdgesSeen,
  ScreenSeen,
  ShareSeen,
  SteeredSeen,
  Watched,
  WatchSeen,
} from "../observations.ts";
import { directionOf, liveSections, StandInMediaServer, ufragOf } from "./media-server.ts";

/** A moving picture of `width` by `height`. */
function moving(width: number, height: number): MediaStream {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d")!;
  let frame = 0;
  const draw = () => {
    context.fillStyle = `hsl(${frame++ % 360} 80% 50%)`;
    context.fillRect(0, 0, canvas.width, canvas.height);
  };
  draw();
  const timer = setInterval(draw, 33);
  const stream = canvas.captureStream(30);
  stream.getVideoTracks()[0]!.addEventListener("ended", () => clearInterval(timer));
  return stream;
}

/** A moving 720p picture, as a webcam share's capture. */
function capture(): Capture {
  const stream = moving(1280, 720);
  return { kind: "webcam", stream, audio: null, camera: null, ended: new Promise(() => undefined) };
}

/** A steady tone, as a screen share's screen audio. */
function tone(): MediaStreamTrack {
  const context = new AudioContext();
  const oscillator = context.createOscillator();
  const out = context.createMediaStreamDestination();
  oscillator.connect(out);
  oscillator.start();
  void context.resume();
  return out.stream.getAudioTracks()[0]!;
}

/** A tab with both its media connections made, the stand-in, and what the run has seen. */
class Run {
  readonly client: BrowserMediaClient;
  readonly server = new StandInMediaServer();
  /** The media server's end of the tab's receiving connection now: `server`'s, or a replacement's. */
  private receivingEnd = this.server;
  /** The ends of the receiving connections replaced, closed with the run. */
  private readonly replaced: StandInMediaServer[] = [];
  /** Each watch's pull, and the end it was pulled on. */
  private readonly pulls = new Map<Watched, { pulled: Pulled; end: StandInMediaServer }>();
  /** The tone of each watch with a sound, as its sharer sends it, and whether its sharer has turned it off. */
  private readonly tones: MediaStreamTrack[] = [];
  private silent = false;
  readonly seen: RunSeen = { shares: [], ufrags: { sending: [], receiving: [] } };

  /** With `statsEvery`, the client's `stats` lines come that often rather than every 15 seconds. */
  constructor(statsEvery?: number) {
    this.client = new BrowserMediaClient(statsEvery === undefined ? {} : { statsEvery });
    this.client.connect("sending", [], () => undefined);
    this.client.connect("receiving", [], () => undefined);
  }

  /** The tab's description `sdp` on `connection`, its ufrag noted. */
  private note(sdp: string, connection: MediaPurpose = "sending"): string {
    const ufrag = ufragOf(sdp);
    if (ufrag) this.seen.ufrags[connection].push(ufrag);
    return sdp;
  }

  /** A share that goes live and stays live, and how to stop it. */
  async liveShare(): Promise<{ mid: string; stop: () => void }> {
    const shared = capture();
    const offer = await this.client.offer(shared);
    await this.client.accept(await this.server.answer(offer.sdp));
    if (!(await this.server.decodes(offer.video))) throw new Error("the share never arrived");
    return { mid: offer.video, stop: () => this.client.stop(shared) };
  }

  /** A share that goes live and is then stopped. */
  async share(): Promise<ShareSeen> {
    const shared = capture();
    const seen: ShareSeen = { mid: null, error: null, liveSections: 0, arrived: false };
    try {
      const offer = await this.client.offer(shared);
      seen.mid = offer.video;
      seen.liveSections = liveSections(this.note(offer.sdp));
      await this.client.accept(await this.server.answer(offer.sdp));
      seen.arrived = await this.server.decodes(offer.video);
    } catch (error) {
      seen.error = String(error);
    }
    this.client.stop(shared);
    this.seen.shares.push(seen);
    return seen;
  }

  /** A share the instance refuses: its offer is never answered, and its capture stops. */
  async refusedShare() {
    const shared = capture();
    await this.client.offer(shared);
    this.client.stop(shared);
  }

  /** A restart the media server never answers: abandoned, as on a refused or lost request. */
  async abandonedRestart() {
    await this.client.restart([]);
    await this.client.abandonRestart();
  }

  /** A restart the media server answers, as on a socket's return or a renewed credential. */
  async answeredRestart() {
    const { sdp } = await this.client.restart([]);
    await this.client.restarted(await this.server.answer(this.note(sdp)));
  }

  /**
   * A watch of another member's share of `kind`, with a sound when `sound`, through to the
   * quality it arrives at, and each of its receivers' `jitterBufferTarget` once the tab
   * has answered.
   */
  async watch(kind: ShareKind = "webcam", sound = false): Promise<Watched> {
    const picture = capture().stream!.getVideoTracks()[0]!;
    const sounds = sound ? [tone()] : [];
    for (const track of sounds) track.enabled = !this.silent;
    this.tones.push(...sounds);
    const end = this.receivingEnd;
    const { offer, mids } = await end.pull(picture, ...sounds);
    const [mid, audio] = mids as [string, string | undefined];
    const { answer, stream, pulled } = await this.client.pull(offer, kind, mid, audio);
    // Played, as the stage plays it: Chromium takes a sound out of its jitter buffer only
    // as something plays it. With its sound on, which needs no gesture under the config's
    // autoplay policy: Chromium reads a muted sound's level as 0, a silent second, which the
    // sound's steering skips (`watch-delay.ts`).
    const element = document.createElement("video");
    element.srcObject = stream;
    void element.play().catch(() => undefined);
    await end.pulled(this.note(answer, "receiving"));
    const targets = { video: this.receiver(mid).jitterBufferTarget, ...(audio ? { audio: this.receiver(audio).jitterBufferTarget } : {}) };
    const quality = await new Promise<string | null>((resolve) => {
      const stop = this.client.received(mid, (heard) => {
        if (heard === null) return;
        clearTimeout(timer);
        stop();
        resolve(heard);
      });
      const timer = setTimeout(() => {
        stop();
        resolve(null);
      }, 5000);
    });
    const watched: Watched = { mid, ...(audio ? { audio } : {}), answered: directionOf(answer, mid), quality, targets };
    this.pulls.set(watched, { pulled, end });
    return watched;
  }

  /**
   * The tab's receiving connection. The client keeps it to itself; a receiver's
   * `jitterBufferTarget` is read back only here, as no statistic gives it.
   */
  private receiving(): RTCPeerConnection {
    const { peers } = this.client as unknown as { peers: Record<MediaPurpose, { connection: RTCPeerConnection } | null> };
    return peers.receiving!.connection;
  }

  /** The receiver of the tab's receiving connection on `mid`. */
  private receiver(mid: string): RTCRtpReceiver {
    const transceiver = this.receiving().getTransceivers().find((one) => one.mid === mid);
    if (!transceiver) throw new Error(`the receiving connection has no transceiver ${mid}`);
    return transceiver.receiver;
  }

  /**
   * What the tab's `stats` line says of each stream it receives, from two readings
   * two seconds apart, as the client's own 15-second tick takes them.
   */
  async receivedStats(): Promise<StreamSummary[]> {
    const counted: Counted = new Map();
    const read = async () => streamSummaries((await this.receiving().getStats()).values() as Iterable<StatsEntry>, counted);
    await read();
    await new Promise((resolve) => setTimeout(resolve, 2000));
    return read();
  }

  /** Turns every watch's sound off at its sharer, and each later one's, as `setAudio` does: a disabled track sends silence. */
  silence() {
    this.silent = true;
    for (const track of this.tones) track.enabled = false;
  }

  /**
   * The watch `watched` of a screen share with its sound, for `seconds`: each second, how
   * much longer the sound took than the picture over it, and each receiver's delay. With
   * `from`, the sound's delay is first put there, and it is followed no longer than the first
   * second that ends with the delay moved from it.
   */
  async steered(watched: Watched, seconds: number, from?: number): Promise<SteeredSeen> {
    const picture = this.receiver(watched.mid);
    const sound = this.receiver(watched.audio!);
    const read = async () => {
      const entries = [...((await this.receiving().getStats()).values() as Iterable<StatsEntry>)];
      return { picture: totalsOf(entries, watched.mid), sound: totalsOf(entries, watched.audio!) };
    };
    const steered: SteeredSeen = { seconds: [] };
    if (from !== undefined) sound.jitterBufferTarget = from;
    let then = await read();
    for (let second = 0; second < seconds; second++) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      const now = await read();
      const after =
        then.picture && then.sound && now.picture && now.sound
          ? soundAfterPicture([then.picture, now.picture], [then.sound, now.sound])
          : null;
      steered.seconds.push({ after, picture: picture.jitterBufferTarget, sound: sound.jitterBufferTarget });
      if (from !== undefined && sound.jitterBufferTarget !== from) break;
      then = now;
    }
    return steered;
  }

  /**
   * Stops watching `watched`, as the room client does once the instance has closed its
   * pull: no negotiation until the next.
   */
  async unwatch(watched: Watched) {
    const { pulled, end } = this.pulls.get(watched)!;
    for (const mid of [watched.mid, ...(watched.audio === undefined ? [] : [watched.audio])]) await end.unpull(mid);
    this.client.drop(pulled);
  }

  /**
   * Replaces the receiving connection, as on a renewed relay credential: the watches on
   * the old one go on until `retire`, and the next is pulled onto the new one, whose
   * sections the stand-in numbers from the start again.
   */
  replace() {
    this.client.replace([], () => undefined);
    this.replaced.push(this.receivingEnd);
    this.receivingEnd = new StandInMediaServer();
  }

  /** Closes the receiving connection the last `replace` replaced. */
  retire() {
    this.client.retire();
  }

  close() {
    this.client.close();
    this.server.close();
    for (const end of [this.receivingEnd, ...this.replaced]) if (end !== this.server) end.close();
  }
}

/** `count` shares in turn, each stopped before the next. */
export async function sharesInTurn(count: number): Promise<RunSeen> {
  const run = new Run();
  for (let share = 0; share < count; share++) await run.share();
  run.close();
  return run.seen;
}

/** Two shares, a third the instance refuses, then two more. */
export async function afterARefusedShare(): Promise<RunSeen> {
  const run = new Run();
  await run.share();
  await run.share();
  await run.refusedShare();
  await run.share();
  await run.share();
  run.close();
  return run.seen;
}

/** Two shares, an abandoned restart, then two more. */
export async function afterAnAbandonedRestart(): Promise<RunSeen> {
  const run = new Run();
  await run.share();
  await run.share();
  await run.abandonedRestart();
  await run.share();
  await run.share();
  run.close();
  return run.seen;
}

/**
 * Two shares stopped, a watch ended, which leaves its section inactive, a third share
 * and a restart, then a watch the stand-in puts on the ended watch's section. The watch
 * is on the receiving connection, which the shares and the restart never touch, and its
 * section is answered `recvonly` with no step from `inactive` in the tab.
 */
export async function watchOnAnEndedWatchsSection(): Promise<WatchSeen> {
  const run = new Run();
  await run.share();
  await run.share();
  const first = await run.watch();
  await run.unwatch(first);
  await run.share();
  await run.answeredRestart();
  const watch = await run.watch();
  run.close();
  return { ...run.seen, ...watch };
}

/**
 * Ticket 60's order: a watch, a share stopped, another stopped, then a second watch, all
 * on one page. On one connection the second watch landed in a stopped share's section,
 * which the tab's offers had narrowed, and nothing decoded.
 */
export async function ticket60sOrder(): Promise<WatchSeen> {
  const run = new Run();
  await run.watch();
  await run.share();
  await run.share();
  const watch = await run.watch();
  run.close();
  return { ...run.seen, ...watch };
}

/** A watch of a screen share with its screen audio, and the tab's `stats` line for it. */
export async function screenShareWithSound(): Promise<WatchesSeen> {
  const run = new Run();
  const watch = await run.watch("screen", true);
  const received = await run.receivedStats();
  run.close();
  return { watches: [watch], received };
}

/** A watch of a screen share with its screen audio, its sound's delay put at `from`, followed until that moves, for `seconds` at most. */
export async function screenShareSteered(seconds: number, from: number): Promise<SteeredSeen> {
  const run = new Run();
  const watch = await run.watch("screen", true);
  const steered = await run.steered(watch, seconds, from);
  run.close();
  return steered;
}

/** A watch of a screen share whose sharer has its screen audio off, followed for `seconds`. */
export async function screenShareSilent(seconds: number): Promise<SteeredSeen> {
  const run = new Run();
  run.silence();
  const watch = await run.watch("screen", true);
  const steered = await run.steered(watch, seconds);
  run.close();
  return steered;
}

/** A watch of a webcam share. */
export async function webcamShare(): Promise<WatchesSeen> {
  const run = new Run();
  const watch = await run.watch("webcam");
  run.close();
  return { watches: [watch], received: [] };
}

/**
 * A watch of a screen share with its sound, ended, then a watch of a webcam share the
 * stand-in puts on the ended picture's section.
 */
export async function webcamOnAScreenSharesSection(): Promise<WatchesSeen> {
  const run = new Run();
  const screen = await run.watch("screen", true);
  await run.unwatch(screen);
  const webcam = await run.watch("webcam");
  run.close();
  return { watches: [screen, webcam], received: [] };
}

/** How often the client logs its `stats` lines in `statsAcross`, so a step need not wait 15 seconds for one. */
const STATS_TICK_MS = 500;

/**
 * The `stats` lines the page's log took since the last call, through the socket a page's
 * batches go out on. A reading under way as the step changed lands first, so it is waited
 * for, and every batch is taken, however many.
 */
function statsLines(): () => Promise<StatsLineSeen[]> {
  const lines: StatsLineSeen[] = [];
  let sent = 0;
  const socket = {
    sendLog(request: LogRequest) {
      sent++;
      for (const { event, direction, kind, mid, bitrate, capture } of request.events as Array<TabEvent & StatsLineSeen & Pick<StreamSummary, "capture">>) {
        if (event === "stats") lines.push({ direction, kind, ...(mid === undefined ? {} : { mid }), ...(bitrate === undefined ? {} : { bitrate }), ...(capture?.height === undefined ? {} : { sized: true }) });
      }
      return true;
    },
  };
  const drain = () => {
    for (let before = -1; before !== sent; ) {
      before = sent;
      tabLog.beat(socket);
    }
  };
  tabLog.attach(socket);
  drain();
  lines.length = 0;
  return async () => {
    await new Promise((resolve) => setTimeout(resolve, STATS_TICK_MS / 2));
    drain();
    return lines.splice(0);
  };
}

/**
 * A share and a watch, live over a few of the client's `stats` ticks; both ended, over a
 * few more, the connections kept; then a second share and a second watch, which the
 * stand-in puts on the ended watch's section.
 */
export async function statsAcross(): Promise<StatsAcrossSeen> {
  const run = new Run(STATS_TICK_MS);
  const taken = statsLines();
  const ticks = () => new Promise((resolve) => setTimeout(resolve, STATS_TICK_MS * 4));

  const first = await run.liveShare();
  const watched = await run.watch();
  await taken();
  await ticks();
  const live = await taken();

  first.stop();
  await run.unwatch(watched);
  await taken();
  await ticks();
  const ended = await taken();

  const second = await run.liveShare();
  const again = await run.watch();
  await taken();
  await ticks();
  const lines = { live, ended, again: await taken() };
  run.close();
  return {
    mids: [
      { share: first.mid, watch: watched.mid },
      { share: second.mid, watch: again.mid },
    ],
    lines,
  };
}

/**
 * A watch on the receiving connection; the connection replaced, and a second watch pulled
 * onto the new one, which the stand-in puts on the same mid; then the first watch's share
 * ends before the replacement is through, as the room client hears it, and the lines of a
 * few of the client's `stats` ticks after.
 */
export async function statsAcrossAReplacement(): Promise<StatsReplacedSeen> {
  const run = new Run(STATS_TICK_MS);
  const taken = statsLines();
  const ticks = () => new Promise((resolve) => setTimeout(resolve, STATS_TICK_MS * 4));

  const before = await run.watch();
  run.replace();
  const after = await run.watch();
  await run.unwatch(before);
  await taken();
  await ticks();
  const lines = await taken();
  run.retire();
  run.close();
  return { mids: { before: before.mid, after: after.mid }, lines };
}

/** The client's sending connection, which it keeps to itself: a sender's track and scale are read back only here. */
function sendingOf(client: BrowserMediaClient): RTCPeerConnection {
  return (client as unknown as { peers: Record<MediaPurpose, { connection: RTCPeerConnection } | null> }).peers.sending!.connection;
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** A webcam share live on one of Chromium's own cameras, taken to another, then to one that is not there. */
export async function cameraSwitched(): Promise<CameraSeen> {
  const client = new BrowserMediaClient({ statsEvery: STATS_TICK_MS });
  const server = new StandInMediaServer();
  const taken = statsLines();
  client.connect("sending", [], () => undefined);
  const shared = await client.captureWebcam(null);
  const cameras = await new Promise<Camera[]>((resolve) => client.cameras(resolve));
  const offer = await client.offer(shared);
  await client.accept(await server.answer(offer.sdp));
  if (!(await server.decodes(offer.video))) throw new Error("the share never arrived");
  // Chromium encodes this in software, which its first reading tells the sharer.
  let notes = 0;
  await new Promise<void>((resolve) => client.notes(shared, ({ software }) => (software ? resolve() : undefined)));
  client.notes(shared, () => notes++);
  notes = 0; // Told once as it begins to listen.

  const connection = sendingOf(client);
  const negotiations: string[] = [];
  for (const event of ["negotiationneeded", "signalingstatechange"]) connection.addEventListener(event, () => negotiations.push(event));
  const before = shared.camera!.id;
  const old = shared.stream!.getVideoTracks()[0]!;
  // The last: Chromium's second test camera shows in a <video>, but a sender gets no frame of it.
  const wanted = cameras.at(-1)!.id;
  const decoded = [await server.framesDecoded(offer.video)];
  await client.switchCamera(shared, { id: wanted });
  decoded.push(await server.framesDecoded(offer.video));
  await taken();
  await pause(1500);
  decoded.push(await server.framesDecoded(offer.video));
  const lines = (await taken()).filter(({ direction }) => direction === "out");
  const now = shared.stream!.getVideoTracks()[0]!;
  const after = shared.camera?.id ?? null;
  const sendsNew = connection.getSenders().some((sender) => sender.track === now) && now !== old;

  // None of these faces a way.
  const error = await client.switchCamera(shared, { facing: "back" }).then(
    () => null,
    (error: unknown) => (error as Error).name,
  );
  const missing = { error, kept: shared.camera?.id === after && now.readyState === "live" };

  let over = false;
  void shared.ended.then(() => (over = true));
  old.dispatchEvent(new Event("ended"));
  await pause(0);
  const ended = { before: over, now: false };
  now.dispatchEvent(new Event("ended"));
  await pause(0);
  ended.now = over;
  const released = old.readyState === "ended";
  client.stop(shared);
  client.close();
  server.close();
  return {
    cameras: cameras.length,
    negotiations,
    decoded,
    ids: { before, wanted, after },
    released,
    sendsNew,
    notes,
    statsFollow: lines.length > 0 && lines.every(({ sized, bitrate }) => sized === true && (bitrate ?? 0) > 0),
    missing,
    ended,
  };
}

/**
 * A webcam share on a camera of 720 lines, taken to an upright one of 1080, then to one of 1440
 * while the tab has no sending connection, as after a restart that failed, and sent again on a new one.
 */
export async function cameraScales(): Promise<CameraScalesSeen> {
  const sizes = [[1280, 720], [1080, 1920], [2560, 1440], [1280, 720]] as const;
  const next = sizes.values();
  navigator.mediaDevices.getUserMedia = async () => {
    const [width, height] = next.next().value!;
    return moving(width, height);
  };
  const client = new BrowserMediaClient();
  const servers = [new StandInMediaServer(), new StandInMediaServer(), new StandInMediaServer()] as const;
  const scale = () => {
    const sender = sendingOf(client).getSenders().find(({ track }) => track !== null)!;
    return sender.getParameters().encodings[0]!.scaleResolutionDownBy!;
  };
  client.connect("sending", [], () => undefined);
  const shared = await client.captureWebcam(null);
  const first = await client.offer(shared);
  await client.accept(await servers[0].answer(first.sdp));
  await servers[0].decodes(first.video);
  const scales = [scale()];
  await client.switchCamera(shared, { id: "upright" });
  await pause(200);
  scales.push(scale());

  client.reset("sending");
  await client.switchCamera(shared, { id: "larger" });
  client.connect("sending", [], () => undefined);
  const again = await client.offer(shared);
  await client.accept(await servers[1].answer(again.sdp));
  const arrived = await servers[1].decodes(again.video);
  scales.push(scale());

  client.reset("sending");
  client.connect("sending", [], () => undefined);
  const last = await client.offer(shared);
  await client.switchCamera(shared, { id: "smaller" });
  await client.accept(await servers[2].answer(last.sdp));
  await servers[2].decodes(last.video);
  scales.push(scale());
  client.stop(shared);
  client.close();
  for (const server of servers) server.close();
  return { scales, arrived };
}

/** What the member picks: a moving picture of `size`, with a tone that Chromium would label `sound`. */
function source(size: readonly [number, number], sound?: string): MediaStream {
  const stream = moving(...size);
  if (sound !== undefined) {
    const track = tone();
    Object.defineProperty(track, "label", { value: sound });
    stream.addTrack(track);
  }
  return stream;
}

const TAB = "Tab audio";
const states = (stream: MediaStream | MediaStreamTrack[]) => (Array.isArray(stream) ? stream : stream.getTracks()).map((track) => track.readyState);
const gone = (tracks: MediaStream | MediaStreamTrack[]) => states(tracks).every((state) => state === "ended");

/** The next picks of the browser's picker, in turn; null is the member closing it. */
function picker(...picks: (MediaStream | null | DOMException | Promise<MediaStream | null>)[]) {
  navigator.mediaDevices.getDisplayMedia = async () => {
    const pick = await picks.shift();
    if (pick instanceof MediaStream) return pick;
    throw pick ?? new DOMException("Permission denied", "NotAllowedError");
  };
}

/** The browser ends `stream`'s capture by itself. */
function endedByBrowser(stream: MediaStream | MediaStreamTrack[]) {
  for (const track of Array.isArray(stream) ? stream : stream.getTracks()) {
    track.stop();
    track.dispatchEvent(new Event("ended"));
  }
}

/** A screen share of `first`, live. */
async function liveScreen(first: MediaStream, options: { statsEvery?: number; pictureless?: number } = {}) {
  const client = new BrowserMediaClient(options);
  const server = new StandInMediaServer();
  client.connect("sending", [], () => undefined);
  picker(first);
  const shared = (await client.captureScreen())!;
  const offer = await client.offer(shared);
  await client.accept(await server.answer(offer.sdp));
  if (offer.audio) await server.hears(offer.audio, 0); // Plays it from here on.
  if (!(await server.decodes(offer.video))) throw new Error("the share never arrived");
  const connection = sendingOf(client);
  const negotiations: string[] = [];
  for (const event of ["negotiationneeded", "signalingstatechange"]) connection.addEventListener(event, () => negotiations.push(event));
  const close = () => {
    client.stop(shared);
    client.close();
    server.close();
  };
  return { client, server, shared, offer, connection, negotiations, close };
}

/** Whether the picture on `mid` goes on arriving. */
async function goesOn(server: StandInMediaServer, mid: string): Promise<boolean> {
  const before = await server.framesDecoded(mid);
  await pause(400);
  return (await server.framesDecoded(mid)) > before + 3;
}

/** A screen share with sound, taken to each kind of source, then to none. */
export async function screenChanged(): Promise<ScreenSeen> {
  const taken = statsLines();
  // Chromium names its encoder, which a note goes by, only to a page that captures something of its own.
  const camera = await navigator.mediaDevices.getUserMedia({ video: true });
  const { client, server, shared, offer, connection, negotiations, close } = await liveScreen(source([1280, 720], TAB), { statsEvery: STATS_TICK_MS });
  const [picture, sound] = connection.getSenders() as [RTCRtpSender, RTCRtpSender];
  let notes = 0;
  await new Promise<void>((resolve) => client.notes(shared, ({ software }) => (software ? resolve() : undefined)));
  client.notes(shared, () => notes++);
  notes = 0; // Told once as it begins to listen.

  let before: MediaStreamTrack[] = [];
  let live = true;
  for (const sender of [picture, sound]) {
    const replace = sender.replaceTrack.bind(sender);
    sender.replaceTrack = (track) => {
      live &&= before.every(({ readyState }) => readyState === "live");
      return replace(track);
    };
  }
  async function change(to: MediaStream): Promise<ScreenChange> {
    before = shared.stream!.getTracks();
    live = true;
    const picked = to.getAudioTracks();
    picker(to);
    const changed = await client.changeScreen(shared);
    const { packets, level } = await server.hears(offer.audio!);
    const parameters = picture.getParameters() as RTCRtpSendParameters & { degradationPreference?: string };
    return {
      changed,
      audio: shared.audio,
      packets: packets > 0,
      heard: level > 0.01,
      goesOn: await goesOn(server, offer.video),
      scale: Math.round(parameters.encodings[0]!.scaleResolutionDownBy! * 100) / 100,
      hint: picture.track!.contentHint,
      degradation: parameters.degradationPreference,
      liveUntilThen: live,
      released: gone(before),
      unsentReleased: gone(picked.filter((track) => track !== sound.track)),
    };
  }
  const changes: ScreenSeen["changes"] = {};
  changes.window = await change(source([2560, 1440], "Application Audio"));
  changes.screen = await change(source([1920, 1080]));
  changes.system = await change(source([1280, 720], "System Audio"));
  changes.tab = await change(source([1280, 720], TAB));
  client.setAudio(shared, false);
  changes.off = await change(source([1280, 720], TAB));
  client.setAudio(shared, true);
  const again = await server.hears(offer.audio!);
  changes.onAgain = { ...changes.off, audio: shared.audio, heard: again.level > 0.01 };
  await taken();
  await pause(STATS_TICK_MS * 2);
  const lines = (await taken()).filter(({ direction }) => direction === "out");

  const now = shared.stream!.getTracks();
  const same = () => shared.stream!.getTracks().every((track, i) => track === now[i]) && !gone(now) && picture.track === now.find(({ kind }) => kind === "video");
  picker(null);
  const closed = { changed: await client.changeScreen(shared), same: same() };
  picker(new DOMException("Permission denied by system", "NotAllowedError"));
  const error = await client.changeScreen(shared).then(
    () => "",
    (error: unknown) => (error as Error).message,
  );
  const refused = { error, same: same() };

  let over = false;
  void shared.ended.then(() => (over = true));
  endedByBrowser(before);
  await pause(0);
  const ended = { before: over, now: false };
  endedByBrowser(now);
  await pause(0);
  ended.now = over;
  close();
  for (const track of camera.getTracks()) track.stop();
  return {
    changes,
    negotiations,
    closed,
    refused,
    notes,
    statsFollow: lines.length > 0 && lines.some(({ sized }) => sized === true) && lines.every(({ bitrate }) => (bitrate ?? 0) > 0),
    ended,
  };
}

/** A share that started without sound; one changed while the tab has no sending connection; one whose new sound is refused. */
export async function screenCorners(): Promise<ScreenCornersSeen> {
  const quiet = await liveScreen(source([1280, 720]));
  const withSound = source([1280, 720], TAB);
  const [unsent] = withSound.getAudioTracks();
  picker(withSound);
  await quiet.client.changeScreen(quiet.shared);
  await pause(50);
  const silentStart = {
    audio: quiet.shared.audio,
    senders: quiet.connection.getSenders().length,
    released: gone([unsent!]),
    negotiations: quiet.negotiations,
  };
  quiet.close();

  const run = await liveScreen(source([1280, 720], TAB));
  run.client.reset("sending");
  picker(source([2560, 1440], TAB));
  await run.client.changeScreen(run.shared);
  run.client.connect("sending", [], () => undefined);
  const again = await run.client.offer(run.shared);
  const other = new StandInMediaServer();
  await run.client.accept(await other.answer(again.sdp));
  const arrived = await other.decodes(again.video);
  const [picture, sound] = sendingOf(run.client).getSenders() as [RTCRtpSender, RTCRtpSender];
  const between = {
    arrived,
    heard: (await other.hears(again.audio!)).level > 0.01,
    scale: Math.round(picture.getParameters().encodings[0]!.scaleResolutionDownBy! * 100) / 100,
  };

  const before = run.shared.stream!.getTracks();
  const replace = sound.replaceTrack.bind(sound);
  let refuse = true;
  sound.replaceTrack = async (track) => {
    if (!refuse) return replace(track);
    refuse = false;
    throw new DOMException("no", "InvalidModificationError");
  };
  const to = source([1280, 720], TAB);
  const picked = to.getTracks();
  picker(to);
  const error = await run.client.changeScreen(run.shared).then(
    () => "",
    (error: unknown) => (error as Error).name,
  );
  await pause(50);
  const halfway = { error, same: before.includes(picture.track!) && before.includes(sound.track!) && !states(before).includes("ended"), released: gone(picked) };
  run.close();
  other.close();
  return { silentStart, between, halfway };
}

/** The window shared closes while the member picks another; so does a share that is stopped then. */
export async function screenGone(): Promise<ScreenGoneSeen> {
  const run = async () => {
    const live = await liveScreen(source([1280, 720], TAB), { pictureless: 300 });
    let over = false;
    void live.shared.ended.then(() => (over = true));
    let pick!: (stream: MediaStream | null) => void;
    picker(new Promise((resolve) => (pick = resolve)));
    const to = source([800, 600], TAB);
    const picked = to.getTracks();
    const changing = live.client.changeScreen(live.shared);
    await pause(50);
    return { ...live, over: () => over, pick, to, picked, changing };
  };

  const one = await run();
  const preview = document.createElement("video");
  preview.muted = true;
  preview.autoplay = true;
  preview.srcObject = one.shared.stream;
  await preview.play();
  endedByBrowser(one.shared.stream!);
  await pause(100);
  one.pick(one.to);
  await one.changing;
  void preview.play(); // As SharePreview does once the change is over.
  const arrives = await goesOn(one.server, one.offer.video);
  const inTime = { over: one.over(), arrives, preview: `${preview.videoWidth}x${preview.videoHeight}`, playing: !preview.paused && !preview.ended };
  one.close();

  const two = await run();
  endedByBrowser(two.shared.stream!);
  await pause(50);
  const closed = { before: two.over(), after: false };
  two.pick(null);
  await two.changing;
  await pause(0);
  closed.after = two.over();
  two.close();

  const three = await run();
  endedByBrowser(three.shared.stream!);
  await pause(400);
  const over = three.over();
  three.client.stop(three.shared); // As the room client does of a capture that ended.
  three.pick(three.to);
  const late = { over, changed: await three.changing, released: gone(three.picked) };
  three.close();

  const four = await run();
  four.client.stop(four.shared);
  four.pick(four.to);
  const stopped = { changed: await four.changing, released: gone(four.picked) };
  four.close();

  const five = await run();
  endedByBrowser(five.shared.stream!);
  five.pick(five.to);
  await five.changing;
  await pause(150);
  picker(new Promise(() => undefined));
  void five.client.changeScreen(five.shared);
  await pause(0);
  endedByBrowser(five.shared.stream!);
  await pause(200);
  const again = { before: five.over(), after: false }; // Past the first one's time, and within the second's.
  await pause(250);
  again.after = five.over();
  five.close();
  return { inTime, closed, late, stopped, again };
}

/** Three edges of a change of source: see `SourceEdgesSeen`. */
export async function sourceEdges(): Promise<SourceEdgesSeen> {
  const one = await liveScreen(source([1280, 720], TAB));
  const sound = one.connection.getSenders()[1]!;
  const replace = sound.replaceTrack.bind(sound);
  sound.replaceTrack = (track) => {
    one.client.setAudio(one.shared, false);
    return replace(track);
  };
  picker(source([800, 600], TAB));
  await one.client.changeScreen(one.shared);
  await pause(600);
  const { level } = await one.server.hears(one.offer.audio!);
  const offMidChange = { audio: one.shared.audio, level };
  one.close();

  const client = new BrowserMediaClient({ pictureless: 300 });
  const taken = navigator.mediaDevices.getUserMedia;
  navigator.mediaDevices.getUserMedia = async () => moving(1280, 720);
  const webcam = await client.captureWebcam(null);
  let over = false;
  void webcam.ended.then(() => (over = true));
  navigator.mediaDevices.getUserMedia = () => new Promise(() => undefined);
  void client.switchCamera(webcam, { id: "another" });
  await pause(0);
  endedByBrowser(webcam.stream!);
  await pause(100);
  const unplugged = { before: over, after: false };
  await pause(400);
  unplugged.after = over;
  client.stop(webcam);
  client.close();
  navigator.mediaDevices.getUserMedia = taken;

  const stoppedTwice: string[] = [];
  const uncaught = ({ reason }: PromiseRejectionEvent) => stoppedTwice.push(String(reason));
  addEventListener("unhandledrejection", uncaught);
  const three = await liveScreen(source([1280, 720], TAB));
  picker(source([800, 600]));
  await three.client.changeScreen(three.shared);
  three.client.stop(three.shared);
  await pause(100);
  three.client.stop(three.shared); // As the room client does once the instance says it ended.
  await pause(100);
  three.close();
  removeEventListener("unhandledrejection", uncaught);
  return { offMidChange, unplugged, stoppedTwice };
}
