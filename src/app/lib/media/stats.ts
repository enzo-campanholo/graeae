// What the page's log says of the media connection every 15 seconds while it shares or
// watches (ticket 48): one summary per stream it sends or receives, and the candidate
// pair in use, by type and protocol only. Pure, so it is tested against the shapes
// Chromium and Firefox give; `browser.ts` hands it `RTCPeerConnection.getStats()` and
// what each captured picture's track says of itself at that reading.
//
// The fields past the basics answer the share reliability map's questions: which
// encoder a share goes out on and whether it is hardware, how the capture's size moves
// under it, what Chrome estimates the upload to be against what it aims to send, and
// what a watcher's picture and sound actually do. Ticket 19 of that map adds where a
// share's key frames come from, whether frames wait or go unsent before they leave, and
// whether a watcher's freezes are its jitter buffer's or its decoder's. Nothing else
// goes in: every field is on every line of a long evening.

import type { QualityName } from "../../../shared/encoding.ts";
import { receivedQuality } from "./encodings.ts";
import type { StatsEntry } from "./transport.ts";

/** How often the media connection's statistics go in the page's log. */
export const STATS_EVERY_MS = 15_000;

/** One stream's summary, as its `stats` line holds it. */
export interface StreamSummary {
  direction: "out" | "in";
  kind: string;
  mid?: string;
  /** The simulcast layer a stream sent at two qualities goes out on. */
  rid?: string;
  /** Bits per second since the last summary; absent for the first. */
  bitrate?: number;
  fps?: number;
  width?: number;
  height?: number;
  packetsLost?: number;
  /** Seconds. */
  jitter?: number;
  /** Seconds: the far end's report for a stream sent, the candidate pair's for one received. */
  rtt?: number;
  /** The quality a received picture arrives at. */
  layer?: QualityName | null;
  /** What holds the encoder back: "bandwidth", "cpu", "other" or "none". */
  limitedBy?: string;
  framesDropped?: number;
  freezes?: number;
  /** Seconds the received picture has spent frozen, in all. */
  freezeSeconds?: number;
  /** The encoder a stream sent goes out on, as the browser names it: "OpenH264" is software. */
  encoder?: string;
  /** Whether that encoder is the hardware's: Chromium's `powerEfficientEncoder`. */
  hardware?: boolean;
  /** The decoder a stream received is decoded by: Chromium names it only to a tab that is capturing too. */
  decoder?: string;
  /** The codec a picture sent goes out in, with H.264's profile: "H264 42e01f". */
  codec?: string;
  /** Bits per second the encoder aims for. */
  targetBitrate?: number;
  /** Bits per second the browser estimates its upload to be: the pair in use's `availableOutgoingBitrate`. */
  estimate?: number;
  keyFrames?: number;
  /** How many times the encoder changed the sent picture's size for what held it back. */
  resolutionChanges?: number;
  /**
   * What a watcher asked again, as the receiver counts what it sent or the sender what it
   * received: key frames (`pliCount`, `firCount`) and lost packets (`nackCount`).
   */
  pli?: number;
  fir?: number;
  nack?: number;
  /** The encoder's mean QP over this reading's frames: lower is a finer picture. */
  qp?: number;
  /** Mean milliseconds a packet sent waited in the browser before it went out, over this reading. */
  sendDelay?: number;
  /** Mean milliseconds to encode a frame sent, over this reading. */
  encodeMs?: number;
  /** Frames a second the capture gives, before any the encoder does not send. */
  captureFps?: number;
  /** Frames sent far over the size the target bitrate gives them, in all: Chromium's `hugeFramesSent`. */
  hugeFrames?: number;
  /** Mean milliseconds a received frame, or a received sound's sample, waited in the jitter buffer, over this reading. */
  jitterBufferMs?: number;
  /** Mean milliseconds to decode a received frame, over this reading. */
  decodeMs?: number;
  keyFramesDecoded?: number;
  /**
   * A received sound's level, from 0 to 1: screen audio, since a webcam share has none.
   * Not `level`, which the tab's log sets on every line for how bad it is.
   */
  audioLevel?: number;
  /** What the captured picture's track says of itself at this reading. */
  capture?: CaptureNow;
}

/** A captured picture's track at one reading, from its `getSettings()`. */
export interface CaptureNow {
  /** "browser" (a tab), "window" or "monitor"; absent for a webcam. */
  surface?: string;
  width?: number;
  height?: number;
}

/** The candidate pair in use, by how it connects. */
export interface PairSummary {
  local: { type?: string; protocol?: string; relayProtocol?: string };
  remote: { type?: string; protocol?: string };
}

/**
 * Each stream's entry at the last summary, by its stats id: its counters only ever grow,
 * so the change since then gives the bitrate and the means over this reading alone. With
 * it, what the stream carried then (`live`'s: in `browser.ts`, a share's capture or a
 * watch's pull, told apart by identity alone), so a later share or watch on its mid is
 * never measured against an earlier one's counters.
 */
export type Counted<Carrying = unknown> = Map<string, { entry: StatsEntry; carrying?: Carrying }>;

/**
 * The summary of every stream in `entries`, updating `counted` for the next one's
 * bitrates and means. `captures` holds each captured picture's track at this reading, by its id.
 *
 * `live` holds what each share or watch on the connection now carries (its capture, or its
 * pull), by its stream's mid: a stream on any other mid is a stopped share's or an ended
 * watch's, which the browser goes on reporting with its counters frozen (ticket 71), and is
 * left out and forgotten. A stream on a mid that now carries something else is summarised
 * as a new one, with no bitrate or means until its next reading. Without `live`, every
 * stream is summarised.
 */
export function streamSummaries<Carrying>(
  entries: Iterable<StatsEntry>,
  counted: Counted<Carrying>,
  captures: ReadonlyMap<string, CaptureNow> = new Map(),
  live?: ReadonlyMap<string, Carrying>,
): StreamSummary[] {
  const all = [...entries];
  const pair = pairInUse(all);
  const pairRtt = number(pair?.currentRoundTripTime);
  const estimate = whole(pair?.availableOutgoingBitrate);
  const byId = new Map(all.map((entry) => [entry.id, entry]));
  const remote = new Map(all.filter((entry) => entry.type === "remote-inbound-rtp").map((entry) => [entry.localId, entry]));
  const summaries: StreamSummary[] = [];
  for (const entry of all) {
    const out = entry.type === "outbound-rtp";
    if (!out && entry.type !== "inbound-rtp") continue;
    // Every browser graeae supports gives these entries a `mid`: Chromium from 105, Firefox
    // from 135, which the README's current stable (161) and the 153 ESR are both past
    // (MDN's browser-compat-data 8.1.11, `RTCStatsReport` `type_inbound-rtp.mid` and
    // `type_outbound-rtp.mid`) [source]. An older Firefox would log no stream at all.
    const carrying = live?.get(String(entry.mid));
    if (live && carrying === undefined) {
      counted.delete(entry.id);
      continue;
    }
    const last = counted.get(entry.id);
    const before = last?.carrying === carrying ? last?.entry : undefined;
    counted.set(entry.id, carrying === undefined ? { entry } : { entry, carrying });
    const elapsed = change(entry, before, "timestamp");
    const bytes = change(entry, before, out ? "bytesSent" : "bytesReceived");
    const bitrate = elapsed && elapsed > 0 && bytes !== undefined ? Math.round((bytes * 8 * 1000) / elapsed) : undefined;
    const far = out ? remote.get(entry.id) : undefined;
    const height = number(entry.frameHeight);
    const video = entry.kind === "video";
    const sent = out && video;
    const received = !out && video;
    // Means over this reading: the change in a sum over the change in what it sums.
    const over = (sum: string, count: string, scale = 1) => mean(entry, before, sum, count, scale);
    const source = sent ? byId.get(String(entry.mediaSourceId)) : undefined;
    const capture = typeof source?.trackIdentifier === "string" ? captures.get(source.trackIdentifier) : undefined;
    summaries.push(
      compact({
        direction: out ? "out" : "in",
        kind: typeof entry.kind === "string" ? entry.kind : "unknown",
        mid: string(entry.mid),
        rid: string(entry.rid),
        bitrate,
        fps: number(entry.framesPerSecond),
        width: number(entry.frameWidth),
        height,
        packetsLost: number(out ? far?.packetsLost : entry.packetsLost),
        jitter: number(out ? far?.jitter : entry.jitter),
        rtt: out ? number(far?.roundTripTime) : pairRtt,
        layer: !out && entry.kind === "video" ? receivedQuality(height) : undefined,
        limitedBy: string(entry.qualityLimitationReason),
        framesDropped: number(entry.framesDropped),
        freezes: number(entry.freezeCount),
        freezeSeconds: rounded(entry.totalFreezesDuration),
        encoder: string(entry.encoderImplementation),
        hardware: boolean(entry.powerEfficientEncoder),
        decoder: string(entry.decoderImplementation),
        codec: out && video ? codecOf(byId.get(String(entry.codecId))) : undefined,
        targetBitrate: whole(entry.targetBitrate),
        estimate: out && video ? estimate : undefined,
        keyFrames: number(entry.keyFramesEncoded),
        resolutionChanges: number(entry.qualityLimitationResolutionChanges),
        pli: out && !video ? undefined : number(entry.pliCount),
        fir: out && !video ? undefined : number(entry.firCount),
        nack: out && !video ? undefined : number(entry.nackCount),
        qp: sent ? over("qpSum", "framesEncoded") : undefined,
        sendDelay: sent ? over("totalPacketSendDelay", "packetsSent", 1000) : undefined,
        encodeMs: sent ? over("totalEncodeTime", "framesEncoded", 1000) : undefined,
        captureFps: tenths(source?.framesPerSecond),
        hugeFrames: sent ? number(entry.hugeFramesSent) : undefined,
        jitterBufferMs: out ? undefined : over("jitterBufferDelay", "jitterBufferEmittedCount", 1000),
        decodeMs: received ? over("totalDecodeTime", "framesDecoded", 1000) : undefined,
        keyFramesDecoded: received ? number(entry.keyFramesDecoded) : undefined,
        audioLevel: !out && !video ? rounded(entry.audioLevel) : undefined,
        capture: capture && compact(capture),
      }),
    );
  }
  return summaries;
}

/** The candidate pair in use, by its candidates' types and protocols; null before there is one. */
export function pairSummary(entries: Iterable<StatsEntry>): PairSummary | null {
  const all = [...entries];
  const pair = pairInUse(all);
  if (!pair) return null;
  const byId = new Map(all.map((entry) => [entry.id, entry]));
  const local = byId.get(String(pair.localCandidateId));
  const remote = byId.get(String(pair.remoteCandidateId));
  return {
    local: compact({ type: string(local?.candidateType), protocol: string(local?.protocol), relayProtocol: string(local?.relayProtocol) }),
    remote: compact({ type: string(remote?.candidateType), protocol: string(remote?.protocol) }),
  };
}

/** As `transport.ts` finds it: Chromium names it on the transport, Firefox marks it selected. */
function pairInUse(all: StatsEntry[]): StatsEntry | undefined {
  const selected = all.find((entry) => entry.type === "transport")?.selectedCandidatePairId;
  const pairs = all.filter((entry) => entry.type === "candidate-pair");
  return (
    (typeof selected === "string" ? pairs.find((pair) => pair.id === selected) : undefined) ??
    pairs.find((pair) => pair.selected === true) ??
    pairs.find((pair) => pair.nominated === true && pair.state === "succeeded")
  );
}

/** A codec entry by its mime type's subtype, with H.264's profile-level-id. */
function codecOf(entry: StatsEntry | undefined): string | undefined {
  const name = string(entry?.mimeType)?.replace(/^video\//i, "");
  if (!name) return undefined;
  const profile = /profile-level-id=([0-9a-f]{6})/i.exec(String(entry?.sdpFmtpLine ?? ""))?.[1];
  return profile ? `${name} ${profile.toLowerCase()}` : name;
}

/** How far a cumulative counter moved since the entry before; absent without one, or without the counter. */
function change(entry: StatsEntry, before: StatsEntry | undefined, field: string): number | undefined {
  const now = number(entry[field]);
  const then = number(before?.[field]);
  return now === undefined || then === undefined ? undefined : now - then;
}

/**
 * `sum`'s change over `count`'s since the entry before, times `scale`, to one place;
 * absent when `count` did not move, so a still stream never reads 0 or NaN.
 */
function mean(entry: StatsEntry, before: StatsEntry | undefined, sum: string, count: string, scale: number): number | undefined {
  const summed = change(entry, before, sum);
  const counted = change(entry, before, count);
  return summed === undefined || counted === undefined || counted <= 0 ? undefined : tenths((summed / counted) * scale);
}

/** To one place: a mean of milliseconds, a QP or a frame rate needs no more. */
function tenths(value: unknown): number | undefined {
  const it = number(value);
  return it === undefined ? undefined : Math.round(it * 10) / 10;
}

function whole(value: unknown): number | undefined {
  const it = number(value);
  return it === undefined ? undefined : Math.round(it);
}

/** To three places: a level or a duration needs no more. */
function rounded(value: unknown): number | undefined {
  const it = number(value);
  return it === undefined ? undefined : Math.round(it * 1000) / 1000;
}

function boolean(value: unknown): boolean | undefined {
  return typeof value === "boolean" ? value : undefined;
}

function number(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function string(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

/** `fields` without those left undefined, so a line holds only what the browser gave. */
function compact<T extends object>(fields: T): T {
  return Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined)) as T;
}
