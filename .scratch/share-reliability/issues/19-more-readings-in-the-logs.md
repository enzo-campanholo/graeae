# More readings in the logs

Type: task
Status: ready-for-agent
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
- [ ] Unit tests cover the new fields from two consecutive `RTCStatsReport`-shaped inputs, for a picture sent and a picture received. They check each mean and each cumulative count, a field left out when its divisor did not move, and a first reading with no previous one.
- [ ] `pnpm test`, `pnpm typecheck` and `pnpm lint` pass. The change is on `v1-build`.
- [ ] `graeae-test` runs it (`docs/agents/issue-tracker.md`, Closing a ticket).
- [ ] An agent runs one short `scripts/real-media/` share and watch on `graeae-test`, pulls its logs (CLAUDE.md, Logs; the owner's token by `request_secret` if it has run out), and checks that each new field arrives. The sample lines and the version deployed go in the answer, with the members removed afterwards.

**Out of scope:**
- Anything that changes what a share sends, or how it is encoded.
- Naming the decoder to a tab that is not capturing.
- The 15 s cadence, or any new event besides `stats`.
- Windows: the MONSTRAO run in ticket 17 reads these fields there.
