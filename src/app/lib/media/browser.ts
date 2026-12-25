// The real media client: the webcam through `getUserMedia`, a screen and its screen audio
// through `getDisplayMedia`, and the tab's two media connections to the media server
// (ADR 0005), each an `RTCPeerConnection` of its own: the sending one, which carries what
// the tab shares and on which it makes every offer, and the receiving one, which carries
// what it watches and only ever answers the media server's offers.
//
// Seam 2 runs on the fake. Its negotiations run in the loopback (`test/loopback`), in a
// real Chromium against a stand-in for the media server; what the media server does that
// the stand-in does not is in `docs/media-server.md`, which a change to a negotiation here
// is read against. It is kept thin enough to read against the spec's Screen audio,
// Encoding and quality and Relay sections; what a screen capture asks for, the encoding
// plan, how the browser's API takes it, and what a live share sends on a weak upload with
// the notes its sharer sees, which camera a webcam is on, and how a stopped share's transceiver is let go of, are pure
// rules in `capture.ts`, `src/shared/encoding.ts`, `encodings.ts`, `sending.ts`,
// `camera.ts` and `stopping.ts`, which are tested. The owner's real-media pass (tickets 13 and 27) proves
// it on a deployed instance.

import { encodingPlan, type Codec, type Degradation, type EncodingPlan, type QualityName } from "../../../shared/encoding.ts";
import type { IceServer, MediaPurpose, ShareKind } from "../../../shared/socket/index.ts";
import { USAGE_REPORT_EVERY_MS } from "../../../shared/socket/usage.ts";
import { cameraName, facingOf, openWebcam, switchCamera, type Camera, type CameraWanted, type LiveCamera } from "./camera.ts";
import { browserFamily, isScreenAudio, pickDisplay, screenSound, stereoOpus, type BrowserFamily, type DisplayDevices, type ScreenSound } from "./capture.ts";
import type { Capture, MediaClient, MediaHealth, Offer, Pulled } from "./client.ts";
import { codecPreferences, hardwareQuery, limitedLines, lists, receivedQuality, sendEncodings } from "./encodings.ts";
import { follow, NotesBoard, READ_EVERY_MS, readingOf, type Following, type SharerNotes } from "./sending.ts";
import { stopping } from "./stopping.ts";
import { type ReceiverTotals, totalsOf, SOUND_EVERY_MS, soundAfterPicture, soundDelay, watchDelay } from "./watch-delay.ts";
import { transportTotals, type StatsEntry, type TransportTotals } from "./transport.ts";
import { pairSummary, STATS_EVERY_MS, streamSummaries, type CaptureNow, type Counted } from "./stats.ts";
import { every } from "../ticker.ts";
import { tabLog } from "../log.ts";

/** How often a watched share's statistics are read for the quality it arrives at. */
const RECEIVED_EVERY_MS = 2000;

/** How each state of a connection reads; the others leave it as it was. */
const HEALTH: Partial<Record<RTCPeerConnectionState, MediaHealth>> = {
  connected: "fine",
  disconnected: "faltering",
  failed: "failed",
};

/** How long a restarted connection has to find its path again before the restart counts as failed. */
const RESTART_WAIT_MS = 15_000;

/** One of the tab's media connections, and how to stop its statistics going in the page's log. */
interface Peer {
  connection: RTCPeerConnection;
  stopStats: () => void;
  /**
   * On the receiving connection, each watch's pull, by the mid of each of its streams, from
   * `pull` until `drop` or a later pull on one of its sections: the streams whose `stats`
   * lines go in the page's log (ticket 71).
   */
  watching: Map<string, Pulled>;
}

/** What a live stream carries, for its `stats` lines: a share's capture on the sending connection, a watch's pull on the receiving one. */
type Carrying = Capture | Pulled;

export class BrowserMediaClient implements MediaClient {
  readonly browser: BrowserFamily = browserFamily(navigator.userAgent);
  readonly reportEvery = USAGE_REPORT_EVERY_MS;
  /** The tab's media connections, each made on first use. */
  private readonly peers: Record<MediaPurpose, Peer | null> = { sending: null, receiving: null };
  /** The receiving connection the last `replace` replaced, still showing what it receives until `retire`. */
  private replaced: Peer | null = null;
  /** The empty transceiver the last restart offer carried, until the media server answers it. */
  private spare: RTCRtpTransceiver | null = null;
  /** The transceivers sending each capture, so stopping one stops its sending. */
  private readonly sending = new Map<Capture, RTCRtpTransceiver[]>();
  /** The last offer's capture, its video transceiver, plan and capture lines (`limitedLines`), followed once it is accepted. */
  private offered: { capture: Capture; transceiver: RTCRtpTransceiver; plan: EncodingPlan; lines: number | undefined } | null =
    null;
  /** Each live share being followed, and how to stop reading its statistics. */
  private readonly following = new Map<Capture, Following & { stop: () => void }>();
  /** The notes on each live share, for its sharer. */
  private readonly board = new NotesBoard<Capture>();
  /** Each watched screen share's sound steered to just after its picture, by the sound's mid on the receiving connection, with its pull. */
  private readonly steering = new Map<string, { picture: string; pulled: Pulled; stop: () => void }>();
  /** How often each connection's `stats` lines go in the page's log. */
  private readonly statsEvery: number;
  /** How long a screen share goes on with no picture while its sharer picks another. */
  private readonly pictureless: number;

  /** `statsEvery` is `STATS_EVERY_MS`, and `pictureless` `PICTURELESS_MS`, but in the loopback, which need not wait so long. */
  constructor({ statsEvery = STATS_EVERY_MS, pictureless = PICTURELESS_MS }: { statsEvery?: number; pictureless?: number } = {}) {
    this.statsEvery = statsEvery;
    this.pictureless = pictureless;
  }

  plan(kind: Capture["kind"]): EncodingPlan {
    return encodingPlan(this.browser, kind);
  }

  async captureWebcam(chosen: CameraWanted | null): Promise<Capture> {
    return new Webcam(await openWebcam((wanted) => this.openCamera(wanted), chosen), this.pictureless);
  }

  /** The picture of the camera `wanted`, or of the browser's own pick. */
  private async openCamera(wanted: CameraWanted | null): Promise<MediaStreamTrack> {
    const { width, height, frameRate } = this.plan("webcam").capture;
    // `exact`: with a mere wish, a camera that is gone would be another one, without a word.
    const which: MediaTrackConstraints =
      wanted === null
        ? {}
        : "id" in wanted
          ? { deviceId: { exact: wanted.id } }
          : { facingMode: { exact: wanted.facing === "front" ? "user" : "environment" } };
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { ...which, width: { ideal: width }, height: { ideal: height }, frameRate: { ideal: frameRate, max: frameRate } },
      audio: false,
    });
    watchTracks("webcam", stream);
    return stream.getVideoTracks()[0]!;
  }

  cameras(heard: (cameras: Camera[]) => void): () => void {
    let listening = true;
    const read = async () => {
      const devices = await navigator.mediaDevices.enumerateDevices().catch(() => []);
      // Before the browser lets the page use a camera, it lists one with no id.
      const cameras = devices.filter((device) => device.kind === "videoinput" && device.deviceId !== "");
      if (listening) heard(cameras.map((device) => ({ id: device.deviceId, name: cameraName(device.label), facing: listedFacing(device) })));
    };
    const changed = () => void read();
    navigator.mediaDevices.addEventListener("devicechange", changed);
    changed();
    return () => {
      listening = false;
      navigator.mediaDevices.removeEventListener("devicechange", changed);
    };
  }

  async switchCamera(capture: Capture, wanted: CameraWanted) {
    if (!(capture instanceof Webcam) || capture.switching || !capture.camera) return;
    capture.switching = true;
    try {
      await switchCamera(wanted, {
        live: capture.camera,
        open: (camera) => this.openCamera(camera),
        use: (track) => this.sendInstead(capture, [track]),
        release: () => capture.track.stop(),
        over: () => capture.over,
        stopped: () => capture.stopped,
        end: () => capture.end(),
      });
    } finally {
      capture.switching = false;
    }
  }

  /**
   * Sends `tracks` in place of what `capture` sends now, on the same transceivers: its picture,
   * then its sound if it carries one. Lets go of the source before once the new one is being
   * sent. A share between two sending connections (a restart that failed) has no transceiver:
   * its next offer sends `tracks`.
   */
  private async sendInstead(capture: Source, tracks: MediaStreamTrack[]) {
    try {
      for (let sent: RTCRtpTransceiver[] | undefined; ; ) {
        const now = this.sending.get(capture);
        if (now === sent) break;
        sent = now;
        await Promise.all((sent ?? []).map(({ sender }, i) => sender.replaceTrack(tracks[i]!))).catch((error: unknown) => {
          // Not the connection's refusal but its end, which the next turn sees.
          if (this.sending.get(capture) !== sent) return;
          for (const [i, { sender }] of (sent ?? []).entries()) void sender.replaceTrack(capture.tracks[i]!).catch(() => undefined);
          throw error;
        });
      }
    } catch (error) {
      for (const track of tracks) track.stop();
      throw error;
    }
    if (capture.stopped) {
      for (const track of tracks) track.stop();
      return;
    }
    capture.take(tracks);
    // Its lines may be others, and the scale it is sent at follows them.
    const lines = limitedLines(capture.kind, capture.track.getSettings());
    if (this.offered?.capture === capture) this.offered = { ...this.offered, lines };
    this.following.get(capture)?.recaptured(lines);
  }

  async captureScreen(): Promise<Capture | null> {
    const stream = await this.pickScreen();
    return stream && new Screen(stream, this.pictureless);
  }

  async changeScreen(capture: Capture): Promise<boolean> {
    if (!(capture instanceof Screen) || capture.switching || capture.stopped || capture.over) return false;
    capture.switching = true;
    try {
      const picked = await this.pickScreen();
      if (!picked) return false;
      const [picture] = picked.getVideoTracks();
      const [sound] = picked.getAudioTracks();
      // Stopped, or ended for want of a picture, while the picker was open.
      if (capture.stopped || !picture) {
        for (const track of picked.getTracks()) track.stop();
        return false;
      }
      if (!capture.carries) sound?.stop();
      const sent = capture.carries ? (sound ?? silence()) : null;
      if (sent) sent.enabled = !capture.off;
      await this.sendInstead(capture, sent ? [picture, sent] : [picture]);
      if (capture.stopped) return false;
      // Turned on or off while the new sound was put in the old one's place.
      if (sent) sent.enabled = !capture.off;
      capture.found = sound !== undefined;
      return true;
    } finally {
      capture.switching = false;
      if (capture.over && !capture.stopped) capture.end();
    }
  }

  /** What the member picks of their screen, with only its screen audio; null when they close the picker. */
  private async pickScreen(): Promise<MediaStream | null> {
    // Chromium's picker hints are not in the DOM's types yet.
    const stream = await pickDisplay(
      navigator.mediaDevices as DisplayDevices<MediaStream> | undefined,
      this.browser,
    );
    if (!stream) return null;
    watchTracks("screen", stream);
    // A game moves: the encoder treats the picture as motion rather than a still document.
    // What it gives up first on a short upload is the plan's `degradation`, set with the
    // encodings: a Chromium screen share keeps its size and gives up frame rate.
    for (const track of stream.getVideoTracks()) track.contentHint = "motion";
    // Audio that is not screen audio is stopped, so the browser lets go of it, and taken
    // out of the stream, so the share goes out video only as if the picker gave none.
    for (const track of stream.getAudioTracks()) {
      if (isScreenAudio(track.label)) continue;
      track.stop();
      stream.removeTrack(track);
      tabLog.warn("capture.audio-dropped", { kind: "screen" });
    }
    return stream;
  }

  connect(purpose: MediaPurpose, iceServers: IceServer[], health: (health: MediaHealth) => void) {
    this.shut(purpose);
    this.peers[purpose] = this.made(purpose, iceServers, health);
  }

  replace(iceServers: IceServer[], health: (health: MediaHealth) => void) {
    this.retire();
    // The steered sounds are the old connection's. They keep the delay they have now.
    this.unsteerAll();
    this.replaced = this.peers.receiving;
    this.peers.receiving = this.made("receiving", iceServers, health);
  }

  retire() {
    if (!this.replaced) return;
    this.replaced.stopStats();
    this.replaced.connection.close();
    this.replaced = null;
  }

  /** A new media connection for `purpose`, offering the relay in `iceServers`, whose health `health` hears. */
  private made(purpose: MediaPurpose, iceServers: IceServer[], health: (health: MediaHealth) => void): Peer {
    // The relay is offered from the start, over UDP, TCP and TLS, in `iceServers`; the
    // browser uses a direct path whenever one works.
    const connection = new RTCPeerConnection({ iceServers, bundlePolicy: "max-bundle" });
    const current = () => this.peers[purpose]?.connection === connection;
    // "disconnected" is the browser losing its path and looking for another by itself;
    // "failed" is it giving up, which the room client answers with a restart of the
    // sending connection, or a new receiving connection.
    let was: MediaHealth = "fine";
    connection.addEventListener("connectionstatechange", () => {
      if (!current()) return;
      const state = connection.connectionState;
      (state === "failed" || state === "disconnected" ? tabLog.warn : tabLog.info).call(tabLog, "pc.connection", { connection: purpose, state });
      const now = HEALTH[state] ?? was;
      if (now !== was) health(now);
      was = now;
    });
    // Every state change goes in the page's log, and the pair in use once there is one.
    let pair = "";
    const logPair = async () => {
      const stats = await connection.getStats().catch(() => null);
      const now = stats && pairSummary(stats.values() as Iterable<StatsEntry>);
      if (now && JSON.stringify(now) !== pair) {
        pair = JSON.stringify(now);
        tabLog.info("pc.pair", { connection: purpose, ...now });
      }
    };
    connection.addEventListener("iceconnectionstatechange", () => {
      const state = connection.iceConnectionState;
      (state === "failed" || state === "disconnected" ? tabLog.warn : tabLog.info).call(tabLog, "pc.ice", { connection: purpose, state });
      if (state === "connected" || state === "completed") void logPair();
    });
    connection.addEventListener("icegatheringstatechange", () =>
      tabLog.info("pc.gathering", { connection: purpose, state: connection.iceGatheringState }),
    );
    connection.addEventListener("signalingstatechange", () =>
      tabLog.info("pc.signaling", { connection: purpose, state: connection.signalingState }),
    );
    // A summary of every live share's or watch's stream every 15 seconds, even one stalled
    // at 0 bps. The connection is kept across shares and watches (ADR 0005), and the
    // browser goes on reporting a stopped share's or ended watch's stream, its counters
    // frozen, whatever its transceiver's direction says by then: only what `sharing` and
    // `watching` hold counts, and with nothing live the connection is not read at all.
    const counted: Counted<Carrying> = new Map();
    const watching = new Map<string, Pulled>();
    const stopStats = every(this.statsEvery, () => {
      if (!current()) return;
      const live: ReadonlyMap<string, Carrying> = purpose === "sending" ? this.sharing() : watching;
      if (live.size === 0) {
        counted.clear();
        return;
      }
      void connection
        .getStats()
        .then((stats) => {
          const summaries = streamSummaries(stats.values() as Iterable<StatsEntry>, counted, this.capturesNow(), live);
          for (const summary of summaries) tabLog.info("stats", { ...summary });
          return logPair();
        })
        .catch(() => undefined);
    });
    return { connection, stopStats, watching };
  }

  /** Each live share's capture, by the mid of each of its streams on the sending connection. */
  private sharing(): Map<string, Capture> {
    const live = new Map<string, Capture>();
    for (const [capture, transceivers] of this.sending) {
      for (const { mid } of transceivers) if (mid !== null) live.set(mid, capture);
    }
    return live;
  }

  /**
   * Each sent picture's track as it is now, by its id: a shared tab's size moves with its
   * viewport, so it is read at every summary, not only when the capture starts.
   */
  private capturesNow(): Map<string, CaptureNow> {
    const now = new Map<string, CaptureNow>();
    for (const capture of this.sending.keys()) {
      for (const track of capture.stream?.getVideoTracks() ?? []) {
        const { width, height, displaySurface } = track.getSettings() as MediaTrackSettings & { displaySurface?: string };
        now.set(track.id, { surface: displaySurface, width, height });
      }
    }
    return now;
  }

  renew(purpose: MediaPurpose, iceServers: IceServer[]) {
    const connection = this.peers[purpose]?.connection;
    if (!connection || connection.signalingState === "closed") return;
    try {
      // Used the next time the browser gathers candidates; the path in use is left alone.
      connection.setConfiguration({ ...connection.getConfiguration(), iceServers });
    } catch {
      // A browser that refuses keeps its credential until it runs out, an hour later.
    }
  }

  async relayed(purpose: MediaPurpose): Promise<boolean> {
    const stats = await this.peers[purpose]?.connection.getStats().catch(() => null);
    return stats ? transportTotals(stats.values() as Iterable<StatsEntry>).relayed : false;
  }

  async restart(iceServers: IceServer[]): Promise<{ sdp: string; mid: string }> {
    this.renew("sending", iceServers);
    const connection = await this.settled();
    // The media server takes no offer without a track: this one sends nothing.
    const spare = connection.addTransceiver("audio", { direction: "sendonly" });
    this.spare = spare;
    const offer = await connection.createOffer({ iceRestart: true });
    await connection.setLocalDescription({ type: "offer", sdp: stereoOpus(offer.sdp ?? "") });
    if (!connection.localDescription || spare.mid === null) throw new Error("The browser made no restart offer");
    return { sdp: connection.localDescription.sdp, mid: spare.mid };
  }

  async abandonRestart() {
    const connection = this.peers.sending?.connection;
    if (!connection || connection.signalingState !== "have-local-offer") return;
    await connection.setLocalDescription({ type: "rollback" });
    // Never negotiated, so made inactive, not stopped: once a share's transceiver has been
    // stopped, a stopped spare makes Chrome refuse every later offer (ticket 57). It goes
    // out with the next offer as an inactive section.
    if (this.spare) this.spare.direction = "inactive";
    this.spare = null;
  }

  async restarted(answer: string) {
    const connection = this.peer("sending");
    await connection.setRemoteDescription({ type: "answer", sdp: stereoOpus(answer) });
    // The browser checks the new candidates, through the relay with the fresh credential,
    // and moves to the pair it finds. It may stay "connected" on the old pair meanwhile.
    await new Promise<void>((resolve, reject) => {
      const done = (error?: Error) => {
        clearTimeout(timer);
        connection.removeEventListener("iceconnectionstatechange", check);
        connection.removeEventListener("icegatheringstatechange", check);
        if (error) reject(error);
        else resolve();
      };
      const check = () => {
        const state = connection.iceConnectionState;
        if (state === "failed" || state === "closed") done(new Error(`The restart ended ${state}`));
        else if ((state === "connected" || state === "completed") && connection.iceGatheringState === "complete") done();
      };
      const timer = setTimeout(() => done(new Error("The restart found no path in time")), RESTART_WAIT_MS);
      connection.addEventListener("iceconnectionstatechange", check);
      connection.addEventListener("icegatheringstatechange", check);
      check();
    });
  }

  async offer(capture: Capture): Promise<Offer> {
    const connection = await this.settled();
    const streams = capture.stream ? [capture.stream] : [];
    const [video] = capture.stream?.getVideoTracks() ?? [];
    const [audio] = capture.stream?.getAudioTracks() ?? [];
    if (!video) throw new Error("The capture has no picture to send");
    const plan = this.plan(capture.kind);
    // One encoding per quality, each scaled down to its height: a larger monitor to 1080p.
    const lines = limitedLines(capture.kind, video.getSettings());
    const encodings = sendEncodings(plan, lines);
    const videoSender = connection.addTransceiver(video, { direction: "sendonly", streams, sendEncodings: encodings });
    // A screen share's sound goes with its picture, as one unit.
    const audioSender = audio ? connection.addTransceiver(audio, { direction: "sendonly", streams }) : null;
    // Before anything is waited for, so a camera switched meanwhile finds what sends it.
    this.sending.set(capture, audioSender ? [videoSender, audioSender] : [videoSender]);
    this.offered = { capture, transceiver: videoSender, plan, lines };
    // Before the offer, which carries the codecs offered.
    await preferCodecs(videoSender, plan);
    const offer = await connection.createOffer();
    await connection.setLocalDescription({ type: "offer", sdp: stereoOpus(offer.sdp ?? "") });
    if (!videoSender.mid || !connection.localDescription) throw new Error("The offer gave the capture no mid");
    if (audioSender && !audioSender.mid) throw new Error("The offer gave the capture's sound no mid");
    return {
      sdp: connection.localDescription.sdp,
      video: videoSender.mid,
      ...(audioSender?.mid ? { audio: audioSender.mid } : {}),
    };
  }

  async accept(answer: string) {
    // Stereo both ways, whatever the media server's answer says of it.
    await this.peer("sending").setRemoteDescription({ type: "answer", sdp: stereoOpus(answer) });
    const offered = this.offered;
    this.offered = null;
    if (offered) this.follow(offered.capture, offered.transceiver.sender, offered.plan, offered.lines);
  }

  notes(capture: Capture, heard: (notes: SharerNotes) => void): () => void {
    return this.board.listen(capture, heard);
  }

  /**
   * Follows the live share of `capture` on `sender`: its limits are set again now that it
   * is negotiated, in case the browser let them go in the offer, and its statistics are
   * read every few seconds, from a tick that keeps going while the sharer's tab is hidden
   * behind their game. A step down or up changes the live share's encodings, with no new
   * negotiation.
   */
  private follow(capture: Capture, sender: RTCRtpSender, plan: EncodingPlan, lines: number | undefined) {
    this.following.get(capture)?.stop();
    const following = follow(plan, lines, performance.now(), {
      apply: (encodings, degradation) => {
        const parameters = sender.getParameters() as RTCRtpSendParameters & {
          degradationPreference?: Degradation;
        };
        parameters.encodings = encodings.map((limits, index) => ({ ...parameters.encodings?.[index], ...limits }));
        parameters.degradationPreference = degradation;
        void sender.setParameters(parameters).catch(() => undefined);
      },
      notes: (notes) => this.board.tell(capture, notes),
    });
    const stop = every(READ_EVERY_MS, () => {
      void sender
        .getStats()
        .then((stats) => following.read(readingOf(stats.values() as Iterable<StatsEntry>, performance.now())))
        .catch(() => undefined);
    });
    this.following.set(capture, { ...following, stop });
  }

  /** Stops reading the statistics of the share of `capture`, which is no longer sent. */
  private unfollow(capture: Capture) {
    this.following.get(capture)?.stop();
    this.following.delete(capture);
    this.board.forget(capture);
  }

  async pull(offer: string, kind: ShareKind, video: string, audio?: string) {
    // The tab never offers on the receiving connection, so there is nothing to roll back:
    // each of its sections is the media server's. Chrome makes each transceiver `recvonly`
    // from the offer that adds it and keeps it so, a reused section too, since the tab never
    // sets a direction here; it answered `inactive` only for a section the tab had made for
    // a share (`docs/media-server.md`; the loopback's reused section checks it).
    const connection = this.peer("receiving");
    // A reused section is no longer an earlier share's.
    for (const [sound, { picture }] of this.steering) if (sound === audio || picture === video) this.unsteer(sound);
    await connection.setRemoteDescription({ type: "offer", sdp: offer });
    const delay = watchDelay(kind);
    const tracks = [video, ...(audio === undefined ? [] : [audio])].map((mid) => {
      const transceiver = this.transceiver(mid);
      if (!transceiver) throw new Error(`The media server's offer has no transceiver ${mid}`);
      // Before the first frame, and on every pull, so a reused transceiver never keeps an
      // earlier share's delay. A screen share's sound starts at the picture's, where it
      // comes after it, and is then steered to just after it.
      if ("jitterBufferTarget" in transceiver.receiver) transceiver.receiver.jitterBufferTarget = delay;
      return transceiver.receiver.track;
    });
    const answer = await connection.createAnswer();
    await connection.setLocalDescription({ type: "answer", sdp: stereoOpus(answer.sdp ?? "") });
    if (!connection.localDescription) throw new Error("The browser made no answer");
    const pulled = this.watch(video, audio);
    if (kind === "screen" && audio !== undefined) this.steer(connection, audio, pulled);
    return { answer: connection.localDescription.sdp, stream: new MediaStream(tracks), pulled };
  }

  /**
   * The pull of the watch whose picture is on `video` and sound on `audio`, counted as
   * live for the `stats` lines: a new pull, so measured from its own counters, never an
   * earlier watch's on the same sections. An earlier watch on either section is over.
   */
  private watch(video: string, audio: string | undefined): Pulled {
    const pulled: Pulled = { video };
    const watching = this.peers.receiving?.watching;
    if (!watching) return pulled;
    const mids = audio === undefined ? [video] : [video, audio];
    for (const mid of mids) {
      const earlier = watching.get(mid);
      if (earlier) this.unwatch(earlier);
    }
    for (const mid of mids) watching.set(mid, pulled);
    return pulled;
  }

  /**
   * The watch `pulled` is over: its streams have no more `stats` lines. One on a receiving
   * connection since replaced has none already, and the new one's watches on its mids are
   * left alone.
   */
  private unwatch(pulled: Pulled) {
    const watching = this.peers.receiving?.watching;
    for (const [mid, live] of watching ?? []) if (live === pulled) watching?.delete(mid);
  }

  /**
   * Each second, sets the delay of the sound on `sound` from how much longer it took than
   * the picture of `pulled` over the second before (`soundAfterPicture`, `soundDelay`).
   * The picture's delay is never moved.
   */
  private steer(connection: RTCPeerConnection, sound: string, pulled: Pulled) {
    const picture = pulled.video;
    const soundReceiver = this.transceiver(sound)?.receiver;
    const pictureReceiver = this.transceiver(picture)?.receiver;
    if (!soundReceiver || !pictureReceiver || !("jitterBufferTarget" in soundReceiver)) return;
    let last: { picture: ReceiverTotals; sound: ReceiverTotals } | null = null;
    const stop = every(SOUND_EVERY_MS, () => {
      void connection
        .getStats()
        .then((stats) => {
          const entries = [...(stats.values() as Iterable<StatsEntry>)];
          const now = { picture: totalsOf(entries, picture), sound: totalsOf(entries, sound) };
          const then = last;
          last = now.picture && now.sound ? { picture: now.picture, sound: now.sound } : null;
          if (!then || !last) return;
          // The picture's target as it is now, which real-media's `delay` may have moved.
          const pictureTarget = pictureReceiver.jitterBufferTarget ?? 0;
          const current = soundReceiver.jitterBufferTarget ?? pictureTarget;
          const next = soundDelay(current, soundAfterPicture([then.picture, last.picture], [then.sound, last.sound]), pictureTarget);
          if (next !== current) soundReceiver.jitterBufferTarget = next;
        })
        .catch(() => undefined);
    });
    this.steering.set(sound, { picture, pulled, stop });
  }

  /** Stops steering the sound on `sound`, which keeps the delay it has. */
  private unsteer(sound: string) {
    this.steering.get(sound)?.stop();
    this.steering.delete(sound);
  }

  /** Stops steering every sound. */
  private unsteerAll() {
    for (const sound of [...this.steering.keys()]) this.unsteer(sound);
  }

  received(video: string, heard: (quality: QualityName | null) => void): () => void {
    let last: QualityName | null | undefined;
    const read = async () => {
      const receiver = this.transceiver(video)?.receiver;
      let height: number | undefined;
      for (const report of (await receiver?.getStats().catch(() => null))?.values() ?? []) {
        if (report.type === "inbound-rtp" && report.kind === "video") height = report.frameHeight;
      }
      const quality = receivedQuality(height);
      if (quality !== last) heard((last = quality));
    };
    void read();
    const timer = setInterval(() => void read(), RECEIVED_EVERY_MS);
    return () => clearInterval(timer);
  }

  async transport(): Promise<TransportTotals | null> {
    const stats = await this.peers.receiving?.connection.getStats().catch(() => null);
    return stats ? transportTotals(stats.values() as Iterable<StatsEntry>) : null;
  }

  drop(pulled: Pulled) {
    // The media server has closed the pull, so nothing arrives on it. Its transceivers
    // stay on the receiving connection until the media server's next offer settles them,
    // and the browser goes on reporting their streams: they have no more `stats` lines.
    // Only this pull's: a share pulled onto a replacement of the connection may be on the same mids.
    for (const [sound, steered] of this.steering) if (steered.pulled === pulled) this.unsteer(sound);
    this.unwatch(pulled);
  }

  setAudio(capture: Capture, on: boolean) {
    if (!(capture instanceof Screen)) return;
    capture.off = !on;
    // A disabled track sends silence: the share stays live, with no sound.
    for (const track of capture.stream.getAudioTracks()) track.enabled = on;
  }

  stop(capture: Capture) {
    if (capture instanceof Source) capture.stopped = true;
    this.unfollow(capture);
    for (const track of capture.stream?.getTracks() ?? []) track.stop();
    const connection = this.peers.sending?.connection;
    const localSdp = connection?.currentLocalDescription?.sdp;
    for (const transceiver of this.sending.get(capture) ?? []) {
      if (connection?.signalingState === "closed") break;
      // The media server has force-closed its track already; `stopping` says why most
      // are stopped and some only made inactive.
      if (stopping(transceiver, localSdp) === "stop") transceiver.stop();
      else {
        void transceiver.sender.replaceTrack(null);
        transceiver.direction = "inactive";
      }
    }
    this.sending.delete(capture);
  }

  close() {
    for (const capture of [...this.sending.keys()]) this.stop(capture);
    this.reset("sending");
    this.reset("receiving");
  }

  reset(purpose: MediaPurpose) {
    this.shut(purpose);
    if (purpose === "receiving") {
      this.retire();
      return;
    }
    for (const capture of [...this.following.keys()]) this.unfollow(capture);
    this.spare = null;
    this.sending.clear();
    this.offered = null;
  }

  /** Closes the connection for `purpose`, if the tab has one. */
  private shut(purpose: MediaPurpose) {
    const peer = this.peers[purpose];
    this.peers[purpose] = null;
    if (purpose === "receiving") this.unsteerAll();
    peer?.stopStats();
    peer?.connection.close();
  }

  /** The receiving connection's transceiver on `mid`. */
  private transceiver(mid: string): RTCRtpTransceiver | undefined {
    return this.peers.receiving?.connection.getTransceivers().find((candidate) => candidate.mid === mid);
  }

  /**
   * The sending connection, ready for a new negotiation: an offer the media server never
   * answered, because the instance refused the share, is rolled back first.
   */
  private async settled(): Promise<RTCPeerConnection> {
    const connection = this.peer("sending");
    if (connection.signalingState === "have-local-offer") await connection.setLocalDescription({ type: "rollback" });
    return connection;
  }

  private peer(purpose: MediaPurpose): RTCPeerConnection {
    const peer = this.peers[purpose];
    if (!peer) throw new Error(`The ${purpose} connection is not made yet`);
    return peer.connection;
  }
}

/**
 * A capture whose picture may come from one source after another: a camera, or something on
 * the screen. Its stream stays the same and holds the tracks of the source it is on, so what
 * reads the stream follows it: the preview, the `stats` lines and a share started again on a
 * new connection.
 */
abstract class Source implements Capture {
  abstract readonly kind: Capture["kind"];
  abstract readonly audio: ScreenSound;
  abstract readonly camera: LiveCamera | null;
  readonly ended: Promise<void>;
  /** The share has no source left: `ended` settles. */
  end: () => void = () => undefined;
  /** While it goes to another source, a picture that ends is the switch's to answer. */
  switching = false;
  /** Ends the share once it has been without a picture for too long. */
  private losing: ReturnType<typeof setTimeout> | undefined;
  /** graeae stopped it. */
  stopped = false;

  constructor(
    readonly stream: MediaStream,
    private readonly pictureless: number,
  ) {
    this.ended = new Promise((resolve) => (this.end = resolve));
    this.listen(this.track);
  }

  /** The picture of the source it is on, live or ended. */
  get track(): MediaStreamTrack {
    return this.stream.getVideoTracks()[0]!;
  }

  /** Its picture, then the sound it sends, if any: in the order of its transceivers. */
  get tracks(): MediaStreamTrack[] {
    return [this.track, ...this.stream.getAudioTracks()];
  }

  /** Whether the source it is on is gone: let go of, or ended by the browser. */
  get over(): boolean {
    return this.track.readyState === "ended";
  }

  /** It is on the source of `tracks` from now on, and the one before is let go of. */
  take(tracks: MediaStreamTrack[]) {
    clearTimeout(this.losing);
    const before = this.tracks;
    // Added first: a stream left with nothing live in it ends what plays it.
    for (const track of tracks) this.stream.addTrack(track);
    for (const track of before) {
      this.stream.removeTrack(track);
      track.stop();
    }
    this.listen(this.track);
  }

  /** The source ended while the share goes to another: it waits for that one, but not for ever. */
  private lost() {
    this.losing = setTimeout(() => {
      if (this.over && !this.stopped) this.end();
    }, this.pictureless);
  }

  private listen(track: MediaStreamTrack) {
    track.addEventListener("ended", () => {
      if (track !== this.track) return;
      if (this.switching) this.lost();
      else this.end();
    });
  }
}

class Webcam extends Source {
  readonly kind = "webcam";
  readonly audio = null;

  constructor(track: MediaStreamTrack, pictureless: number) {
    super(new MediaStream([track]), pictureless);
  }

  get camera(): LiveCamera | null {
    if (this.over) return null;
    const { deviceId, facingMode } = this.track.getSettings();
    return { id: deviceId ?? null, facing: facingOf(facingMode) };
  }
}

/**
 * How long a screen share goes on with no picture while its sharer picks another: the window
 * shared was closed with the picker open. Under the 30 seconds after which the media server
 * drops a track that receives nothing (`docs/research/media-server-access.md`), and the share
 * with it: past them a pick would be shown to nobody.
 */
const PICTURELESS_MS = 20_000;

class Screen extends Source {
  readonly kind = "screen";
  readonly camera = null;
  /** The sharer turned its sound off. */
  off = false;
  /** Whether the source it is on has screen audio. */
  found: boolean;

  /** `stream` holds what was picked, and only its screen audio (`pickScreen`). */
  constructor(stream: MediaStream, pictureless: number) {
    super(stream, pictureless);
    this.found = this.carries;
  }

  /** Whether it sends a sound, be it silence: only if it started with one. */
  get carries(): boolean {
    return this.stream.getAudioTracks().length > 0;
  }

  get audio(): ScreenSound {
    return screenSound(this);
  }

}

/**
 * A sound of nothing, for a share that sends one and is on a source without: it goes on
 * sending, as when its sharer turns the sound off. A sender with no track, a stopped one, or an
 * audio context's with nothing playing in it sends no packets at all, and the media server
 * drops a track that receives none for 30 seconds.
 */
function silence(): MediaStreamTrack {
  const context = new AudioContext();
  const zeros = context.createConstantSource();
  zeros.offset.value = 0;
  const out = context.createMediaStreamDestination();
  zeros.connect(out);
  zeros.start();
  const track = out.stream.getAudioTracks()[0]!;
  const stop = track.stop.bind(track);
  track.stop = () => {
    stop();
    // Stopped again as the instance says the share has ended: a closed one refuses.
    if (context.state !== "closed") void context.close();
  };
  return track;
}

/** The way a listed camera faces, where the browser's list says. */
function listedFacing(device: MediaDeviceInfo): Camera["facing"] {
  if (!("getCapabilities" in device)) return undefined;
  const { facingMode } = (device as InputDeviceInfo).getCapabilities();
  return facingMode && facingOf(facingMode[0]);
}

/**
 * Offers only the first of the plan's codecs this browser has, since the media server
 * picks its own favourite among several: on a Chromium screen share at one quality,
 * H.264 high when the browser encodes it in hardware; otherwise H.264 baseline, in
 * hardware on Chrome on Windows; or the software codec on a browser with neither. A
 * browser that refuses the list is left to its own order, so the share still starts.
 */
async function preferCodecs(transceiver: RTCRtpTransceiver, plan: EncodingPlan) {
  const capabilities = RTCRtpSender.getCapabilities("video")?.codecs ?? [];
  const inHardware = await codecsInHardware(plan, capabilities);
  const codecs = codecPreferences(plan.codecs, capabilities, inHardware);
  if (codecs.length === 0 || !("setCodecPreferences" in transceiver)) return;
  try {
    transceiver.setCodecPreferences(codecs);
  } catch {
    // Left to the browser's own order.
  }
}

/** How long the browser has to say whether it encodes a codec in hardware before the answer counts as no. */
const HARDWARE_QUERY_MS = 1000;

/**
 * Which of the plan's codecs that are offered only in hardware (H.264 high) this browser
 * lists and says it encodes power-efficiently. A browser without the check, or whose check
 * throws, takes too long or says no, has none of them, and goes on to the next codec.
 * Chrome lists high, and main, even with no hardware encoder for them, hence the check.
 */
async function codecsInHardware(plan: EncodingPlan, capabilities: readonly RTCRtpCodec[]): Promise<Codec[]> {
  const found: Codec[] = [];
  for (const codec of plan.codecs) {
    const query = hardwareQuery(codec, plan);
    if (!query || !lists(codec, capabilities) || !navigator.mediaCapabilities?.encodingInfo) continue;
    const answer = await Promise.race([
      navigator.mediaCapabilities.encodingInfo(query).catch(() => null),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), HARDWARE_QUERY_MS)),
    ]);
    if (answer?.supported && answer.powerEfficient) found.push(codec);
  }
  return found;
}

/**
 * Puts what the browser captured in the page's log, and each track it later ends, mutes
 * or unmutes by itself. Never a track's label: a window's title may say anything.
 */
function watchTracks(kind: Capture["kind"], stream: MediaStream) {
  for (const track of stream.getTracks()) {
    const { width, height, frameRate, displaySurface } = track.getSettings() as MediaTrackSettings & { displaySurface?: string };
    tabLog.info("capture.track", { kind, track: track.kind, width, height, frameRate, displaySurface });
    track.addEventListener("ended", () => tabLog.info("capture.track-ended", { kind, track: track.kind }));
    track.addEventListener("mute", () => tabLog.warn("capture.muted", { kind, track: track.kind }));
    track.addEventListener("unmute", () => tabLog.info("capture.unmuted", { kind, track: track.kind }));
  }
}
