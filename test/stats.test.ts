// The media connection's statistics as the page's log holds them (ticket 48).

import { describe, expect, it } from "vitest";
import { pairSummary, streamSummaries, type Counted } from "../src/app/lib/media/stats.ts";
import type { StatsEntry } from "../src/app/lib/media/transport.ts";

const pair: StatsEntry[] = [
  { id: "T1", type: "transport", selectedCandidatePairId: "CP1" },
  { id: "CP1", type: "candidate-pair", localCandidateId: "L1", remoteCandidateId: "R1", currentRoundTripTime: 0.04 },
  { id: "L1", type: "local-candidate", candidateType: "relay", protocol: "udp", relayProtocol: "tls", address: "203.0.113.7" },
  { id: "R1", type: "remote-candidate", candidateType: "host", protocol: "udp", address: "198.51.100.2" },
];

function reading(at: number, sent: number, received: number): StatsEntry[] {
  return [
    ...pair,
    {
      id: "OUT",
      type: "outbound-rtp",
      kind: "video",
      mid: "0",
      rid: "h",
      timestamp: at,
      bytesSent: sent,
      framesPerSecond: 58,
      frameWidth: 1920,
      frameHeight: 1080,
      qualityLimitationReason: "bandwidth",
    },
    { id: "RIN", type: "remote-inbound-rtp", localId: "OUT", roundTripTime: 0.05, packetsLost: 3, jitter: 0.002 },
    {
      id: "IN",
      type: "inbound-rtp",
      kind: "video",
      mid: "2",
      timestamp: at,
      bytesReceived: received,
      framesPerSecond: 30,
      frameWidth: 1280,
      frameHeight: 720,
      packetsLost: 7,
      jitter: 0.01,
    },
  ];
}

describe("the media connection's statistics", () => {
  it("summarise each stream, with its bitrate from the reading before", () => {
    const counted: Counted = new Map();
    streamSummaries(reading(1_000, 0, 0), counted);

    const [out, inbound] = streamSummaries(reading(11_000, 5_000_000, 2_500_000), counted);

    expect(out).toEqual({
      direction: "out",
      kind: "video",
      mid: "0",
      rid: "h",
      bitrate: 4_000_000,
      fps: 58,
      width: 1920,
      height: 1080,
      packetsLost: 3,
      jitter: 0.002,
      rtt: 0.05,
      limitedBy: "bandwidth",
    });
    expect(inbound).toEqual({
      direction: "in",
      kind: "video",
      mid: "2",
      bitrate: 2_000_000,
      fps: 30,
      width: 1280,
      height: 720,
      packetsLost: 7,
      jitter: 0.01,
      rtt: 0.04,
      layer: "720p",
    });
  });

  it("give the pair in use by its candidates' types and protocols, never their addresses", () => {
    expect(pairSummary(pair)).toEqual({
      local: { type: "relay", protocol: "udp", relayProtocol: "tls" },
      remote: { type: "host", protocol: "udp" },
    });
  });

  // As Chromium 146 gives them for a tab shared with its sound, and for one watched.
  it("say which encoder and codec a picture goes out on, the upload estimate, and the capture as it is now", () => {
    const entries: StatsEntry[] = [
      ...pair.map((entry) => (entry.type === "candidate-pair" ? { ...entry, availableOutgoingBitrate: 6_812_345.6 } : entry)),
      { id: "SRC", type: "media-source", kind: "video", trackIdentifier: "track-1", width: 1912, height: 1011 },
      { id: "C1", type: "codec", mimeType: "video/H264", sdpFmtpLine: "level-asymmetry-allowed=1;packetization-mode=1;profile-level-id=42E01F" },
      {
        id: "OUT",
        type: "outbound-rtp",
        kind: "video",
        mid: "0",
        timestamp: 1_000,
        mediaSourceId: "SRC",
        codecId: "C1",
        encoderImplementation: "OpenH264",
        powerEfficientEncoder: false,
        targetBitrate: 6_500_000.4,
        keyFramesEncoded: 4,
        qualityLimitationResolutionChanges: 3,
        qualityLimitationReason: "bandwidth",
        pliCount: 2,
      },
      { id: "OUTA", type: "outbound-rtp", kind: "audio", mid: "1", timestamp: 1_000, codecId: "C2", targetBitrate: 128_000 },
      { id: "C2", type: "codec", mimeType: "audio/opus" },
      {
        id: "IN",
        type: "inbound-rtp",
        kind: "video",
        mid: "2",
        timestamp: 1_000,
        decoderImplementation: "D3D11VideoDecoder",
        freezeCount: 2,
        totalFreezesDuration: 1.23456,
        pliCount: 5,
        firCount: 0,
        nackCount: 41,
      },
      { id: "INA", type: "inbound-rtp", kind: "audio", mid: "3", timestamp: 1_000, audioLevel: 0.0412345, nackCount: 1 },
    ];
    const captures = new Map([["track-1", { surface: "browser", width: 1912, height: 1011 }]]);

    const [out, outAudio, inbound, inAudio] = streamSummaries(entries, new Map(), captures);

    expect(out).toEqual({
      direction: "out",
      kind: "video",
      mid: "0",
      limitedBy: "bandwidth",
      encoder: "OpenH264",
      hardware: false,
      codec: "H264 42e01f",
      targetBitrate: 6_500_000,
      estimate: 6_812_346,
      keyFrames: 4,
      resolutionChanges: 3,
      pli: 2,
      capture: { surface: "browser", width: 1912, height: 1011 },
    });
    // The estimate is the connection's, so it rides on the picture sent alone.
    expect(outAudio).toEqual({ direction: "out", kind: "audio", mid: "1", targetBitrate: 128_000 });
    expect(inbound).toMatchObject({
      direction: "in",
      decoder: "D3D11VideoDecoder",
      freezes: 2,
      freezeSeconds: 1.235,
      pli: 5,
      fir: 0,
      nack: 41,
    });
    expect(inbound).not.toHaveProperty("estimate");
    expect(inAudio).toMatchObject({ direction: "in", kind: "audio", audioLevel: 0.041, nack: 1 });
  });

  // Two readings 15 s apart, as Chromium gives them for a picture sent and one received:
  // the means are over that reading's own frames and packets.
  function counters(at: number, sent: Record<string, number>, received: Record<string, number>): StatsEntry[] {
    return [
      { id: "SRC", type: "media-source", kind: "video", trackIdentifier: "track-1", framesPerSecond: 59.94 },
      { id: "OUT", type: "outbound-rtp", kind: "video", mid: "0", timestamp: at, mediaSourceId: "SRC", ...sent },
      { id: "IN", type: "inbound-rtp", kind: "video", mid: "2", timestamp: at, ...received },
    ];
  }

  it("give a picture's encode, send and decode means over the reading's own 15 s, and what the sharer was asked", () => {
    const counted: Counted = new Map();
    const first = streamSummaries(
      counters(
        1_000,
        { framesEncoded: 100, qpSum: 2_500, totalEncodeTime: 0.5, packetsSent: 1_000, totalPacketSendDelay: 2, pliCount: 1, firCount: 0, nackCount: 4, hugeFramesSent: 1 },
        { framesDecoded: 90, totalDecodeTime: 0.27, jitterBufferDelay: 3.6, jitterBufferEmittedCount: 90, keyFramesDecoded: 1 },
      ),
      counted,
    );
    // The first reading has nothing to take a mean against, but its counts are as they stand.
    expect(first[0]).toEqual({ direction: "out", kind: "video", mid: "0", captureFps: 59.9, pli: 1, fir: 0, nack: 4, hugeFrames: 1 });
    expect(first[1]).toEqual({ direction: "in", kind: "video", mid: "2", layer: null, keyFramesDecoded: 1 });

    const [out, inbound] = streamSummaries(
      counters(
        16_000,
        { framesEncoded: 1_000, qpSum: 23_000, totalEncodeTime: 3.65, packetsSent: 11_000, totalPacketSendDelay: 37, pliCount: 3, firCount: 1, nackCount: 9, hugeFramesSent: 4 },
        { framesDecoded: 890, totalDecodeTime: 2.67, jitterBufferDelay: 51.6, jitterBufferEmittedCount: 890, keyFramesDecoded: 5 },
      ),
      counted,
    );

    expect(out).toEqual({
      direction: "out",
      kind: "video",
      mid: "0",
      captureFps: 59.9,
      pli: 3,
      fir: 1,
      nack: 9,
      hugeFrames: 4,
      qp: 22.8, // 20,500 / 900
      encodeMs: 3.5, // 3.15 s / 900 frames
      sendDelay: 3.5, // 35 s / 10,000 packets
    });
    expect(inbound).toEqual({
      direction: "in",
      kind: "video",
      mid: "2",
      layer: null,
      keyFramesDecoded: 5,
      decodeMs: 3, // 2.4 s / 800 frames
      jitterBufferMs: 60, // 48 s / 800 frames
    });
  });

  // Ticket 69: a watched screen share's sound waits in its jitter buffer too, so a deployed
  // run shows both sides near the delay. Chromium counts a sound's buffer per sample.
  it("give a sound received its jitter buffer's mean over the reading's own samples", () => {
    const counted: Counted = new Map();
    const sound = (at: number, delay: number, samples: number): StatsEntry[] => [
      { id: "INA", type: "inbound-rtp", kind: "audio", mid: "1", timestamp: at, jitterBufferDelay: delay, jitterBufferEmittedCount: samples },
    ];
    streamSummaries(sound(1_000, 960, 48_000), counted);

    const [received] = streamSummaries(sound(16_000, 289_920, 768_000), counted);

    expect(received).toEqual({ direction: "in", kind: "audio", mid: "1", jitterBufferMs: 401.3 }); // 288,960 s / 720,000 samples
  });

  it("leave a mean out when what it divides by did not move, never 0 or NaN", () => {
    const counted: Counted = new Map();
    const still = counters(
      1_000,
      { framesEncoded: 100, qpSum: 2_500, totalEncodeTime: 0.5, packetsSent: 1_000, totalPacketSendDelay: 2 },
      { framesDecoded: 90, totalDecodeTime: 0.27, jitterBufferDelay: 3.6, jitterBufferEmittedCount: 90 },
    );
    streamSummaries(still, counted);

    const [out, inbound] = streamSummaries(
      still.map((entry) => ({ ...entry, timestamp: 16_000 })),
      counted,
    );

    for (const field of ["qp", "encodeMs", "sendDelay"]) expect(out).not.toHaveProperty(field);
    for (const field of ["decodeMs", "jitterBufferMs"]) expect(inbound).not.toHaveProperty(field);
  });

  it("leave a mean out when the browser does not give its counter, as Firefox does not", () => {
    const counted: Counted = new Map();
    streamSummaries(counters(1_000, { framesEncoded: 100 }, { framesDecoded: 90 }), counted);

    const [out, inbound] = streamSummaries(counters(16_000, { framesEncoded: 1_000 }, { framesDecoded: 890 }), counted);

    expect(out).toEqual({ direction: "out", kind: "video", mid: "0", captureFps: 59.9 });
    expect(inbound).toEqual({ direction: "in", kind: "video", mid: "2", layer: null });
  });

  it("leave out a capture whose track it was not told of", () => {
    const entries: StatsEntry[] = [
      { id: "SRC", type: "media-source", kind: "video", trackIdentifier: "track-2" },
      { id: "OUT", type: "outbound-rtp", kind: "video", mid: "0", timestamp: 1_000, mediaSourceId: "SRC" },
    ];
    expect(streamSummaries(entries, new Map())[0]).not.toHaveProperty("capture");
  });
});

// Ticket 71: a tab keeps its media connections across shares and watches, so a stopped
// share's or ended watch's stream stays in `getStats()`, its counters frozen. Only the
// streams live now are summarised, by their mids, each with what it carries now.
describe("the media connection's statistics, told which streams are live", () => {
  const share = { share: "webcam" };
  const watch = { watch: "first" };

  it("leave out a stream whose share stopped or whose watch ended", () => {
    const summaries = streamSummaries(reading(1_000, 0, 0), new Map(), new Map(), new Map([["2", watch]]));

    expect(summaries.map(({ direction, mid }) => ({ direction, mid }))).toEqual([{ direction: "in", mid: "2" }]);
  });

  it("summarise a live stream that stalls at 0 bps, so a broken share or watch still shows", () => {
    const counted: Counted = new Map();
    const live = new Map<string, object>([
      ["0", share],
      ["2", watch],
    ]);
    streamSummaries(reading(1_000, 5_000_000, 2_500_000), counted, new Map(), live);

    const summaries = streamSummaries(reading(16_000, 5_000_000, 2_500_000), counted, new Map(), live);

    expect(summaries.map(({ mid, bitrate }) => ({ mid, bitrate }))).toEqual([
      { mid: "0", bitrate: 0 },
      { mid: "2", bitrate: 0 },
    ]);
  });

  // The media server gives a later watch a new section (`docs/media-server.md`, ticket 61),
  // but the stand-in puts it on an ended watch's, the harder case, and the browser may
  // report it under the same stats id, its counters starting again.
  it("give a watch on an ended watch's mid no bitrate against the ended watch's counters, then its own", () => {
    const counted: Counted = new Map();
    const later = { watch: "later" };
    streamSummaries(reading(1_000, 0, 30_000_000), counted, new Map(), new Map([["2", watch]]));
    streamSummaries(reading(16_000, 0, 30_000_000), counted, new Map(), new Map());

    const [first] = streamSummaries(reading(31_000, 0, 375_000), counted, new Map(), new Map([["2", later]]));
    const [next] = streamSummaries(reading(46_000, 0, 4_125_000), counted, new Map(), new Map([["2", later]]));

    expect(first).not.toHaveProperty("bitrate");
    expect(next?.bitrate).toBe(2_000_000);
  });

  it("give a watch on a mid whose watch ended since the last reading no bitrate against the ended watch's counters", () => {
    const counted: Counted = new Map();
    const later = { watch: "later" };
    streamSummaries(reading(1_000, 0, 30_000_000), counted, new Map(), new Map([["2", watch]]));

    const [first] = streamSummaries(reading(16_000, 0, 375_000), counted, new Map(), new Map([["2", later]]));
    const [next] = streamSummaries(reading(31_000, 0, 4_125_000), counted, new Map(), new Map([["2", later]]));

    expect(first).not.toHaveProperty("bitrate");
    expect(next?.bitrate).toBe(2_000_000);
  });
});
