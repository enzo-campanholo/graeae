# More readings in the logs

Type: task
Status: resolved
Blocked by: none
Map: ../map.md

## Question

Not a decision: the readings that [A watcher freezes on a real game](17-a-watcher-freezes-on-a-real-game.md) needs from the logs. It is done by an agent alone. As in [Readings in the logs](05-readings-in-the-logs.md), the change lands on `v1-build`.

On 28 November the logs showed the watchers freezing on a CS2 share with almost nothing lost. Three things they could not show:

- where the sharer's key frames came from: about one every 3,000 frames, with no watcher asking;
- whether Chrome held frames back or dropped them before sending;
- whether a watcher's freezes came from its jitter buffer or its decoder.

## Agent Brief

**Category:** enhancement
**Summary:** each `stats` line carries the key-frame requests a sharer receives, the encoder's quality, how long packets wait to be sent, and the watcher's jitter-buffer and decode times.

**Current behavior:**
Every 15 s each tab logs one `stats` line per stream, as the log catalogue at the top of the shared log module lists. A picture sent carries `encoder`, `hardware`, `codec`, `targetBitrate`, `estimate`, `keyFrames`, `resolutionChanges` and `capture`, but not the key-frame or retransmission requests it received. Those are read only on a picture received. Nothing says how long packets waited in Chrome's pacer, what quality the encoder chose, or how many frames the capture gave against how many were sent. A picture received carries freezes and requests, but nothing on the jitter buffer or decode time. Its decoder is named only to a tab that is capturing too.

**Desired behavior:**
Each line adds the following, only where it applies. Means are taken over the reading's own 15 s, from the change in the cumulative counters since the tab's previous reading of that stream. A field is left out when the counter it divides by did not move (no frames, no packets), never written as 0 or NaN.

- **A picture sent** (outbound-rtp, and its media-source):
  - `pli`, `fir`, `nack`: the counts received (`pliCount`, `firCount`, `nackCount`), cumulative like the receiver's.
  - `qp`: the mean QP (Δ`qpSum` / Δ`framesEncoded`).
  - `sendDelay`: the mean ms a packet waited before it was sent (Δ`totalPacketSendDelay` / Δ`packetsSent` × 1000).
  - `encodeMs`: the mean encode time per frame (Δ`totalEncodeTime` / Δ`framesEncoded` × 1000).
  - `captureFps`: the media-source's `framesPerSecond`, so that the game's own rate can be told from frames Chrome did not send.
  - `hugeFrames`: `hugeFramesSent`, cumulative.
- **A picture received** (inbound-rtp):
  - `jitterBufferMs`: the mean (Δ`jitterBufferDelay` / Δ`jitterBufferEmittedCount` × 1000).
  - `decodeMs`: the mean (Δ`totalDecodeTime` / Δ`framesDecoded` × 1000).
  - `keyFramesDecoded`: cumulative.

Where Firefox does not give a field, it is left out. The line stays small: round each mean to one decimal, and keep `log.ts`'s rules on what is never logged.

**Key interfaces:**
- The tab's stats reading (the function that turns an `RTCStatsReport` into the `stats` line's fields): it needs the previous reading per stream to take the deltas. Send and receive both already work out a bitrate from deltas, so this follows that pattern.
- The log catalogue at the top of the shared log module: the `stats` entry lists every new field.

**Acceptance criteria:**
- [x] Unit tests cover the new fields from two consecutive `RTCStatsReport`-shaped inputs, for a picture sent and a picture received. They check each mean and each cumulative count, a field left out when its divisor did not move, and a first reading with no previous one.
- [x] `pnpm test`, `pnpm typecheck` and `pnpm lint` pass. The change is on `v1-build`.
- [x] `graeae-test` runs it (`docs/agents/issue-tracker.md`, Closing a ticket).
- [x] An agent runs one short `scripts/real-media/` share and watch on `graeae-test`, pulls its logs (CLAUDE.md, Logs; the owner's token by `request_secret` if it has run out), and checks that each new field arrives. The sample lines and the version deployed go in the answer, with the members removed afterwards.

**Out of scope:**
- Anything that changes what a share sends, or how it is encoded.
- Naming the decoder to a tab that is not capturing.
- The 15 s cadence, or any new event besides `stats`.
- Windows: the MONSTRAO run in ticket 17 reads these fields there.

## Answer

**Done, 2026-11-28**, by an agent, with the owner giving a new log token. On `v1-build`: `ebe5090` adds the fields and `0dc3812` changes only a comment (the daily estimate in `log.ts`). Neither is pushed. `pnpm test` (544 Vitest tests, 73 browser and loopback specs), `pnpm typecheck` and `pnpm lint` pass. Deployed to `graeae-test` as version `102e84a7` (build `ebe5090`). No migration.

**The fields.** The code is in `src/app/lib/media/stats.ts` and the catalogue at the top of `src/shared/log.ts`. `Counted` now holds each stream's whole previous stats entry instead of its bytes and time, so any counter's change since the last reading is at hand. Both the bitrate and the means come from that change. A mean is left out when there is no previous reading, when the browser does not give the counter (Firefox), or when the count it divides by did not move. It is rounded to one decimal.

- **A picture sent:** `pli`, `fir` and `nack` received (until now a sent picture never carried them), `hugeFrames` (`hugeFramesSent`), `captureFps` (its media-source's `framesPerSecond`), and the means `qp`, `encodeMs` and `sendDelay`. A sound sent stays as it was.
- **A picture received:** `keyFramesDecoded`, and the means `jitterBufferMs` and `decodeMs`.

**`sendDelay` is the pacer's queue alone.** In WebRTC `main`, `totalPacketSendDelay` adds each packet's `time_in_send_queue()` (`modules/rtp_rtcp/include/rtp_rtcp_defines.cc`). That time is set when the pacer releases the packet, minus any pause (`modules/pacing/prioritized_packet_queue.cc`). It does not include capture or encode time. So 0 means nothing waited (a mean under 0.05 ms), and any wait at all shows up as more than 0.

**Checked on `graeae-test`.** Two throwaway members joined "Windows evidence" from the owner's invites. Each was a headed Chromium on one Xvfb display, driven by `scripts/real-media/member.ts`. ProbeS shared a 1920x1080 window of `content.html` (`game`) from 03:12:19 to 03:14:50 UTC. ProbeW watched it and shared a fake webcam, so that its decoder was named. These sample lines are as the tabs sent them to the instance (`statslines`), with the page's id and time removed:

```json
{"direction":"out","kind":"video","mid":"0","fps":59,"width":1920,"height":1080,"packetsLost":0,"jitter":0.000455,"rtt":0.002,"limitedBy":"none","encoder":"OpenH264","hardware":false,"codec":"H264 42001f","targetBitrate":12000000,"estimate":13530780,"keyFrames":2,"resolutionChanges":0,"pli":1,"fir":0,"nack":0,"captureFps":61,"hugeFrames":2,"capture":{"surface":"window","width":1920,"height":1080}}
{"direction":"out","kind":"video","mid":"0","bitrate":11982064,"fps":39,"width":1920,"height":1080,"packetsLost":0,"jitter":0.000055,"rtt":0.002472,"limitedBy":"cpu","encoder":"OpenH264","hardware":false,"codec":"H264 42001f","targetBitrate":12000000,"estimate":20399589,"keyFrames":3,"resolutionChanges":0,"pli":1,"fir":0,"nack":0,"qp":20.7,"sendDelay":0,"encodeMs":18.5,"captureFps":40,"hugeFrames":2,"capture":{"surface":"window","width":1920,"height":1080}}
{"direction":"in","kind":"video","mid":"0","fps":57,"width":1920,"height":1080,"packetsLost":0,"jitter":0.004,"rtt":0.001,"layer":"1080p","framesDropped":0,"freezes":0,"freezeSeconds":0,"decoder":"FFmpeg","pli":1,"fir":0,"nack":0,"keyFramesDecoded":1}
{"direction":"in","kind":"video","mid":"0","bitrate":11997201,"fps":40,"width":1920,"height":1080,"packetsLost":0,"jitter":0.005,"rtt":0.002,"layer":"1080p","framesDropped":0,"freezes":0,"freezeSeconds":0,"decoder":"FFmpeg","pli":1,"fir":0,"nack":0,"jitterBufferMs":12.4,"decodeMs":5.3,"keyFramesDecoded":2}
{"direction":"out","kind":"video","mid":"0","bitrate":446204,"fps":30,"width":640,"height":480,"packetsLost":0,"jitter":0.000977,"rtt":0.00238,"limitedBy":"none","encoder":"OpenH264","hardware":false,"codec":"H264 42001f","targetBitrate":1500000,"estimate":2948307,"keyFrames":2,"resolutionChanges":0,"pli":0,"fir":0,"nack":0,"qp":12,"sendDelay":0,"encodeMs":1.2,"captureFps":29,"hugeFrames":0,"capture":{"width":640,"height":480}}
```

These are a first reading (counts and `captureFps`, with no means yet), a later reading of the share, the same two at the watcher, and the watcher's webcam. Every new field arrived, and the counts at the two ends agree: the one `pli` ProbeW sent is the one ProbeS received. In the lines the tabs sent, a picture sent's line is about 555 bytes and a picture received's about 405, roughly 110 and 60 bytes more than before. The daily estimate in `log.ts` moves from "some 500 bytes" a line to 600, and from 40 MB a day to 45, still far under the 0.5 GB. None of the new names is in `log.ts`'s never-logged keys, and none collides with a name the instance sets (`level`, `at`, `event`, `source`), which is what lost `level` in [Readings in the logs](05-readings-in-the-logs.md).

**What this run already shows** (software encoding, so not evidence about Windows): `captureFps` 40 next to `fps` 39 to 40, `limitedBy` "cpu" and `encodeMs` 18.4, and a 120 fps content window. So on this server the capture itself delivers only 40 fps, and the encoder is not dropping frames. That is exactly the distinction ticket 17 needs on MONSTRAO. `sendDelay` stayed at 0 at 12 Mbps. At the watcher, the jitter buffer held 12 to 14 ms and decoding took 5.3 ms a frame, with no freezes.

**The pull from Workers Logs.** The token in `.logs/cloudflare-token` had expired. Two requests for a new one timed out at 03:16 and 03:20 UTC. The owner gave one at about 20:00 UTC, but it had been made with an end date of 27 November, so it had already expired at 02:59:59 UTC on the 28th. A second one, active until 6 December, worked. `pnpm logs graeae-test 2026-11-28T03:11Z 2026-11-28T03:16Z` saved 228 events in `.logs/graeae-test-1795835460000-1795835760000.jsonl`.

- On ProbeS's share (10 lines), every new field for a picture sent is there as `.source.<field>`: `pli`, `fir`, `nack`, `hugeFrames` and `captureFps` on every line, and `qp` (20.5 to 22.7), `encodeMs` (15.6 to 18.5) and `sendDelay` (0) from the second line on.
- On ProbeW's watch (8 lines), `keyFramesDecoded` is there on every line, and `jitterBufferMs` (10.4 to 13.5) and `decodeMs` (5 to 5.4) from the second line on.
- ProbeW's webcam carries the fields for a picture sent too.
- The file holds no token and no invite code: the only matches for "invite" are the `invite.made` and `invite.used` events.
- The last line of the share, read as it stopped, has no `encoder` or `captureFps`, because the track had ended. That is expected.

**Clean-up.** This machine was already signed in as the owner, so no `/setup` was used. ProbeS and ProbeW were removed, and their browser profiles, invite files and signal file deleted. The virtual desktop was stopped. No other member, room or invite was touched, and no branch was made.
