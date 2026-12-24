// The fake media client, for Seam 2: it captures nothing and connects nothing, so a
// share has no picture and the browser asks for no camera and opens no picker. It still
// holds a sending and a receiving connection as the real one does (ADR 0005), makes a
// stand-in offer on the sending one, with a new mid for each track as a real connection
// would, and answers the media server's offers for the shares it watches on the
// receiving one, so the page goes through every step the real client does. Its offers
// and answers are the size a real tab's are, and grow with each share it sends or
// watches as theirs do.
//
// A Seam 2 journey steers it through `window.graeaeFakeMedia` (`FakeMediaControl`): the
// browser family, whether a Chromium screen share goes out at two qualities, what the
// browser's picker returns, why the webcam does not start, the device's
// cameras, the browser ending a screen share by itself, the quality the
// shares it watches arrive at, the picture they arrive with, the statistics of the shares it
// sends, which go through the same rule as the real client's, each connection's health,
// and the bytes its receiving connection has received for the usage count, and how often
// the tab reports them. It is in a build for Seam 2 only.

import { encodingPlan, TWO_QUALITIES, type EncodingPlan, type QualityName } from "../../../shared/encoding.ts";
import type { IceServer, MediaPurpose, ShareKind } from "../../../shared/socket/index.ts";
import { USAGE_REPORT_EVERY_MS } from "../../../shared/socket/usage.ts";
import { openWebcam, switchCamera, type Camera, type CameraWanted } from "./camera.ts";
import { pickDisplay, screenCapture, screenSound, type BrowserFamily, type ScreenSound } from "./capture.ts";
import type { Capture, MediaClient, MediaHealth, Offer, Pulled } from "./client.ts";
import type { FakeCamera, FakeError, FakeMediaControl, FakePick } from "./fake-control.ts";
import type { TransportTotals } from "./transport.ts";
import { follow, NotesBoard, readingOf, STEP_DOWN, type Following, type SharerNotes } from "./sending.ts";

export type { FakeCamera, FakeMediaControl, FakePick } from "./fake-control.ts";

declare global {
  interface Window {
    graeaeFakeMedia?: Partial<FakeMediaControl>;
  }
}

/** Whoever listens for the quality the watched shares arrive at. */
const listeners = new Set<(quality: QualityName) => void>();

/** Where a journey's statistics of each live share go. */
const reading = new Map<Capture["kind"], Following>();

/** Who hears the device's cameras change. */
const watchingCameras = new Set<() => void>();
/** The webcam's capture, for its camera to be unplugged. */
let webcam: FakeCapture | null = null;

/** The screen share's capture, what it shares now, and its sound, as `screenSound` reads it. */
let screen: { capture: FakeCapture; on: FakeSource; sound: { carries: boolean; found: boolean; off: boolean } } | null = null;

/** Who hears how each connection is doing: nobody while it is not made. */
const health: Record<MediaPurpose, (health: MediaHealth) => void> = { sending: () => undefined, receiving: () => undefined };

/** The control, made on first use from whatever a journey set before the page loaded. */
function control(): FakeMediaControl {
  const preset = window.graeaeFakeMedia ?? {};
  if (!("endScreen" in preset)) {
    const made: FakeMediaControl = {
      browser: "chromium",
      twoQualities: TWO_QUALITIES,
      stepDown: STEP_DOWN,
      picker: { surface: "tab", audio: true },
      camera: null,
      cameras: [{ id: "a-webcam", name: "HD Webcam", facing: null }],
      oneCamera: false,
      opened: [],
      webcam: null,
      plug: (cameras) => {
        made.cameras = cameras;
        for (const heard of watchingCameras) heard();
        if (made.webcam === null || cameras.some(({ id }) => id === made.webcam)) return;
        made.webcam = null;
        webcam?.end();
      },
      asked: [],
      screenAudio: null,
      surface: null,
      endScreen: () => undefined,
      falter: (connection) => health[connection]("faltering"),
      fail: (connection) => health[connection]("failed"),
      recover: (connection) => health[connection]("fine"),
      connections: { sending: 0, receiving: 0 },
      iceServers: { sending: null, receiving: null },
      restarts: 0,
      replacements: 0,
      restartFails: false,
      received: "1080p",
      bytes: 0,
      relayed: false,
      reportEvery: USAGE_REPORT_EVERY_MS,
      receive: (quality) => {
        made.received = quality;
        for (const heard of listeners) heard(quality);
      },
      stats: (kind, entries, at) => reading.get(kind)?.read(readingOf(entries, at)),
      sent: {},
      offers: 0,
      ...preset,
    };
    window.graeaeFakeMedia = made;
  }
  return window.graeaeFakeMedia as FakeMediaControl;
}

/** A capture the fake holds: its kind, and how to end it as the browser would. */
interface FakeCapture extends Capture {
  end: () => void;
}

/** What the picker gave: a tab, a window or a screen, with sound or not. */
type FakeSource = Extract<FakePick, { surface: string }>;

/** An error as the browser throws it. */
const thrown = ({ name, message }: FakeError) => new DOMException(message, name);

export class FakeMediaClient implements MediaClient {
  /** The next mid an offer on the sending connection takes. */
  private nextMid = 0;
  private readonly connected: Record<MediaPurpose, boolean> = { sending: false, receiving: false };
  /** The capture of the last offer, followed once it is accepted. */
  private offered: Capture | null = null;
  /** The notes on each live share, for its sharer. */
  private readonly board = new NotesBoard<Capture>();
  /** Mids the media server gave the shares this tab watches, on the receiving connection. */
  private readonly pulled = new Set<string>();

  constructor() {
    control();
  }

  get browser(): BrowserFamily {
    return control().browser;
  }

  plan(kind: Capture["kind"]): EncodingPlan {
    return encodingPlan(this.browser, kind, { twoQualities: control().twoQualities });
  }

  async captureWebcam(chosen: CameraWanted | null): Promise<Capture> {
    const fake = control();
    fake.webcam = (await openWebcam(async (wanted) => this.openCamera(wanted), chosen)).id;
    webcam = capture("webcam", (fake.preview?.() as MediaStream | undefined) ?? null);
    return webcam;
  }

  /** The camera `wanted`, or the browser's own pick, unless it fails. */
  private openCamera(wanted: CameraWanted | null): FakeCamera {
    const fake = control();
    if (fake.camera) throw thrown(fake.camera);
    const found = fake.cameras.find((camera) => wanted === null || ("id" in wanted ? camera.id === wanted.id : camera.facing === wanted.facing));
    if (!found) throw new DOMException("", wanted === null ? "NotFoundError" : "OverconstrainedError");
    fake.opened = [...fake.opened, found.id];
    if (fake.oneCamera && fake.webcam !== null) throw new DOMException("Could not start video source", "NotReadableError");
    if (found.fails) throw thrown(found.fails);
    return found;
  }

  cameras(heard: (cameras: Camera[]) => void): () => void {
    const read = () => heard(control().cameras.map(({ id, name, facing }) => ({ id, name, facing })));
    watchingCameras.add(read);
    read();
    return () => watchingCameras.delete(read);
  }

  async switchCamera(capture: Capture, wanted: CameraWanted) {
    const live = capture.camera;
    if (!live) return;
    const fake = control();
    await switchCamera(wanted, {
      live,
      open: async (camera) => this.openCamera(camera),
      use: async ({ id }) => {
        if (webcam === capture) fake.webcam = id;
      },
      release: () => (fake.webcam = null),
      over: () => fake.webcam === null,
      stopped: () => webcam !== capture,
      end: () => webcam?.end(),
    });
  }

  async captureScreen(): Promise<Capture | null> {
    const on = await this.pickScreen();
    if (!on) return null;
    const sound = { carries: on.audio, found: on.audio, off: false };
    screen = { capture: capture("screen", null, () => screenSound(sound)), on, sound };
    this.shows(on);
    return screen.capture;
  }

  async changeScreen(capture: Capture): Promise<boolean> {
    const on = await this.pickScreen();
    if (!on || screen?.capture !== capture) return false;
    this.shows(on);
    return true;
  }

  /** The live screen share is on `on` from now on: the browser's bar for it ends the share, and the one before's no more. */
  private shows(on: FakeSource) {
    const live = screen;
    if (!live) return;
    live.on = on;
    live.sound.found = on.audio;
    const fake = control();
    fake.surface = on.surface;
    fake.endScreen = () => {
      if (live.on === on) live.capture.end();
    };
    this.hear(live.capture);
  }

  /** What the live screen share sends of its sound, for a journey to read. */
  private hear({ audio }: Capture) {
    control().screenAudio = audio === "on" ? true : audio === "off" ? false : null;
  }

  /** What the member picks; null when they close the picker. */
  private async pickScreen(): Promise<FakeSource | null> {
    const fake = control();
    const request = screenCapture(fake.browser);
    fake.asked.push(request);
    await fake.picking?.();
    const pick = fake.picker;
    if (pick === "cancel") return null;
    // By the real client's own rule for what the browser refuses.
    if ("name" in pick) return pickDisplay<never>({ getDisplayMedia: () => Promise.reject(new DOMException(pick.message, pick.name)) }, fake.browser);
    // Sound comes only when it was asked for and the picker gave some.
    return { ...pick, audio: request.audio !== false && pick.audio };
  }

  connect(connection: MediaPurpose, iceServers: IceServer[], heard: (health: MediaHealth) => void) {
    this.reset(connection);
    this.connected[connection] = true;
    health[connection] = heard;
    const fake = control();
    fake.connections = { ...fake.connections, [connection]: fake.connections[connection] + 1 };
    fake.iceServers = { ...fake.iceServers, [connection]: iceServers };
  }

  replace(iceServers: IceServer[], heard: (health: MediaHealth) => void) {
    this.connect("receiving", iceServers, heard);
    const fake = control();
    fake.replacements += 1;
    // A new connection's transport counts from zero.
    fake.bytes = 0;
  }

  retire() {}

  reset(connection: MediaPurpose) {
    this.connected[connection] = false;
    const fake = control();
    fake.iceServers = { ...fake.iceServers, [connection]: null };
    health[connection] = () => undefined;
    if (connection === "receiving") {
      this.pulled.clear();
      return;
    }
    this.nextMid = 0;
    for (const kind of [...reading.keys()]) this.unfollow(kind);
    this.offered = null;
  }

  renew(connection: MediaPurpose, iceServers: IceServer[]) {
    const fake = control();
    if (this.connected[connection]) fake.iceServers = { ...fake.iceServers, [connection]: iceServers };
  }

  async relayed(connection: MediaPurpose): Promise<boolean> {
    return this.connected[connection] && control().relayed;
  }

  async restart(iceServers: IceServer[]): Promise<{ sdp: string; mid: string }> {
    if (!this.connected.sending) throw new Error("The sending connection is not made yet");
    const fake = control();
    fake.iceServers = { ...fake.iceServers, sending: iceServers };
    fake.restarts += 1;
    const mid = this.mid();
    return { sdp: this.standIn("a stand-in offer restarting ICE", this.nextMid), mid };
  }

  async abandonRestart() {}

  async restarted(answer: string) {
    void answer;
    if (control().restartFails) throw new Error("The fake was told the restart fails");
    // As a real connection's state goes back to "connected"; one already fine hears nothing new.
    health.sending("fine");
  }

  async offer(capture: Capture): Promise<Offer> {
    control().offers += 1;
    this.offered = capture;
    const video = this.mid();
    const audio = capture === screen?.capture && screen.sound.carries ? this.mid() : undefined;
    return { sdp: this.standIn(`a stand-in offer for a ${capture.kind}`, this.nextMid), video, ...(audio === undefined ? {} : { audio }) };
  }

  async accept(answer: string) {
    void answer;
    const capture = this.offered;
    this.offered = null;
    if (!capture) return;
    // Its statistics come from the journey, at times counted from the share's start.
    const sending = follow(
      this.plan(capture.kind),
      undefined,
      0,
      {
        apply: (encodings, degradation) => {
          control().sent = { ...control().sent, [capture.kind]: { encodings, degradation } };
        },
        notes: (notes) => this.board.tell(capture, notes),
      },
      { stepDown: control().stepDown },
    );
    reading.set(capture.kind, sending);
  }

  notes(capture: Capture, heard: (notes: SharerNotes) => void): () => void {
    return this.board.listen(capture, heard);
  }

  /** The live share of `kind` is no longer sent. */
  private unfollow(kind: Capture["kind"]) {
    reading.delete(kind);
    const { [kind]: gone, ...sent } = control().sent;
    void gone;
    control().sent = sent;
  }

  async pull(offer: string, kind: ShareKind, video: string, audio?: string) {
    // Nothing plays here, so nothing is delayed.
    void offer;
    void kind;
    this.pulled.add(video);
    if (audio !== undefined) this.pulled.add(audio);
    const sections = Math.max(...[...this.pulled].map(Number)) + 1;
    return { answer: this.standIn("a stand-in answer", sections), stream: (control().picture?.() as MediaStream | undefined) ?? null, pulled: { video } };
  }

  received(video: string, heard: (quality: QualityName | null) => void): () => void {
    void video;
    heard(control().received);
    listeners.add(heard);
    return () => listeners.delete(heard);
  }

  async transport(): Promise<TransportTotals | null> {
    return this.connected.receiving ? { received: control().bytes, relayed: control().relayed } : null;
  }

  get reportEvery(): number {
    return control().reportEvery;
  }

  drop(pulled: Pulled) {
    void pulled;
  }

  setAudio(capture: Capture, on: boolean) {
    if (capture !== screen?.capture) return;
    screen.sound.off = !on;
    this.hear(capture);
  }

  stop(capture: Capture) {
    if (capture === webcam) {
      webcam = null;
      control().webcam = null;
    }
    if (capture === screen?.capture) {
      screen = null;
      control().screenAudio = control().surface = null;
    }
    this.unfollow(capture.kind);
    this.board.forget(capture);
  }

  close() {
    this.reset("sending");
    this.reset("receiving");
  }

  /** The lowest mid the sending connection's offers have not used. */
  private mid(): string {
    return String(this.nextMid++);
  }

  /**
   * A stand-in SDP the size a real one is: a media section for each of the connection's
   * `sections`, since a section stays on it once its share or pull ends. So it grows as a
   * real tab's does, some 2,340 bytes a screen share with sound watched (ticket 56).
   */
  private standIn(what: string, sections: number): string {
    let sdp = `v=0\r\ns=${what}\r\n`;
    for (let mid = 0; mid < sections; mid++) sdp += standInSection(mid);
    return sdp;
  }
}

/** The size of one media section of a real tab's SDP: Chromium's on Windows, read in ticket 56. */
const SECTION_BYTES = 1_170;

/** One media section of a stand-in SDP: short lines ending in CRLF, as a real one's. */
function standInSection(mid: number): string {
  let section = `m=video 9 UDP/TLS/RTP/SAVPF 96\r\na=mid:${mid}\r\n`;
  for (let line = 0; section.length < SECTION_BYTES; line++) section += `a=x-stand-in:${line} as long as a real line\r\n`;
  return section;
}

function capture(kind: Capture["kind"], stream: MediaStream | null, audio: () => ScreenSound = () => null): FakeCapture {
  let end = () => undefined as void;
  const ended = new Promise<void>((resolve) => (end = resolve));
  return {
    kind,
    stream,
    get audio() {
      return audio();
    },
    get camera() {
      const { webcam, cameras } = control();
      const on = kind === "webcam" ? cameras.find(({ id }) => id === webcam) : undefined;
      return on ? { id: on.id, facing: on.facing ?? null } : null;
    },
    ended,
    end,
  };
}
