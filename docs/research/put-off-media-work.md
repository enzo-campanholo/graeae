# The media work put off from 0.1: two qualities, and a weak upload

Researched 2026-12-24 for `.scratch/road-to-1.0/issues/01-the-put-off-media-work.md`, from graeae
`6e386039`, against WebRTC branch-heads 8103, 8127 and 8154 (Chrome 157, 158 and 159),
Cloudflare's Realtime docs of 2026-12-21, and the logs kept on the owner's machine of two evenings
real members spent in graeae (2 and 13 December 2026).

**Status: stage 1, on paper.** Stage 2 (experiments) is added below as it runs.

## Verdicts

| Ticket | As written | A smaller form | Before 1.0 |
|---|---|---|---|
| [29](../../.scratch/v1-build/issues/29-two-qualities-as-two-tracks.md), a second 720p track | No | Not now. If a member is ever seen on a link that cannot carry a share, a 720p track sent only while someone needs it | Nothing |
| [30](../../.scratch/v1-build/issues/30-weak-upload-signal.md), telling a weak upload apart | No | Not now. Chrome 158 gave its "bandwidth" reason a meaning that may be the sign the ticket lacked | Nothing |

Neither has a member it would have helped in the evenings on record. What decided it is in the next
section.

## What the evenings show

Each tab logs a `stats` line every 15 seconds. Two kept files hold real evenings: `graeae` (v0.1.0,
13 December) and `graeae-test` (build `f8a8169`, 2 December). The owner's tabs are told from the
friends' by round trip: about 2 ms against 19 to 28 ms.

**Watching** (screen shares, streams with data) **[measured]**:

| Who | Hours watched | Packets lost | Worst 15 s |
|---|---|---|---|
| Friends, 13 December, over 3 Mbps | 1.63 | 0.003% | 0.9% |
| Friends, 2 December, over 3 Mbps | 0.30 | 0.14% | 1.2% |
| Friends, 2 December, at 3 Mbps or less | 1.02 | 0.10% | 29% |

- No friend's link failed to carry a share. One took 9 to 11 Mbps for 97 minutes, with 34 freezes
  adding up to 8.3 s.
- The bad 15-second readings (2% to 29% lost) are one Firefox watcher receiving 0.1 to 0.8 Mbps. A
  720p quality would not have helped: the share was already far under 4 Mbps.
- On 2 December the freeze counter reached 9 to 10 minutes on one share, at two watchers alike, one of
  them the owner at 2 ms from the media server. The share was a mostly still desktop, whose capture
  gave 1 to 30 frames a second. The time without a new frame came from the sharer's side, not from a
  weak link **[inferred: both counters rose together, with the capture's rate]**.
- **The one phone seen has only shared its camera.** Nobody has yet watched on a phone where the logs
  could show it (build ticket 74).

**Sharing** (863 readings of shares at more than a webcam's rate) **[measured]**:

- 5 readings said `limitedBy` "bandwidth", never two in a row. The built rule needs 12 of 15 readings
  within 30 seconds.
- 15 had a mean QP of 35 or more, the sign of a visibly blocky picture. 9 sent under 80% of the frames
  captured.
- 315 had an estimate under 6 Mbps, on uploads that reached 20 Mbps in the same evening. So a low
  estimate still says nothing about the upload, as ticket 18 found.

**What this cannot say.** It is two evenings, three to four people, all but one device a desktop. It
says a weak link is rare in this group, not that it never happens.

## Ticket 29: a second, 720p quality

**Who it helps.** A watcher whose link cannot carry up to 12 Mbps: a phone on mobile data, or a
desktop on a bad line. Also someone who wants to spend less usage, or whose machine struggles with
several shares. Seen so far: nobody.

**What they see today.** The media server forwards the one quality whatever the watcher's link, as
its staff say ("There is no active bandwidth management",
[Cloudflare's blog](https://blog.cloudflare.com/cloudflare-calls-anycast-webrtc/)) **[doc]**. So they
lose packets and freeze, and graeae says nothing about why. Their key frame requests go to the
sharer, and each key frame goes to everyone watching. How much that costs the others is unmeasured
**[unverified]**.

**What it costs as written** (both tracks always sent):

- **Upload:** 4 Mbps more on every Chromium screen share, watched or not: 17.5 Mbps with a webcam,
  inside the 20 Mbps the README asks for but with less to spare. The sharers most likely to have a
  weak upload pay for it.
- **Encoder:** a second hardware encode for each share. Chrome on the owner's card gave 12 at once
  before falling back to software (build ticket 55), so sessions are not the limit. Ticket 17 saw no
  change in the game's frame rate with two encodes, on an RTX 5070 Ti only. Weaker cards are
  unmeasured.
- **The picture everyone sees:** two tracks share one upload estimate. That estimate sits at 5 to 6
  Mbps for long spells on healthy lines (above), so the 720p track would take bitrate from the 1080p
  one just when it is short **[inferred]**.
- **Usage:** it can only save. A watcher at 720p uses 1.8 GB an hour instead of 5.4.
- **Code:** two video tracks for one share in the start, the hand-over, the replacement of a
  connection, the close, the sweep and the usage count; a move between tracks mid-watch, which the
  instance has only for a hand-over; an "Auto" rule of graeae's own; a migration. Size L, in the parts
  of the code that took tickets 51 to 71 to get right. The simulcast code it would replace does not
  help: it moves a watcher by `tracks/update`, which only works within one track.

**What is known now that was not then.**

- Freezes at 1080p had other causes, all fixed since: Chrome 158's encoder (gone in 159) and late
  large frames (hidden by the 250 ms delay of ticket 69). Neither was a weak link.
- Every Chromium screen share now keeps its size and gives up frame rate (53), so the sharer's side
  never drops to 720 lines by itself.
- High profile (54) came back for one quality. Two tracks could each keep it **[unverified]**.
- The share-reliability map put a weak watcher out of scope: "a weak link is something wrong on the
  watcher's side".

**Smaller forms.**

| Form | What it gives | Why not now |
|---|---|---|
| The watcher is told their own connection cannot carry the share | An explanation, to the one person affected. Loss is a clear sign at the receiver, unlike at the sender. Size S to M | No scene on record. It gives them nothing to do but leave the share, and a warning is the last resort (the map's bar). It is the first thing to build if one is seen |
| A 720p track sent only while someone needs it | The full benefit, and no cost to anyone while nobody needs it. Size L | The same code as the ticket, plus a request to the sharer's tab mid-share. Right shape if a phone on mobile data becomes ordinary |
| The sharer chooses 720p by hand | Nothing for one weak watcher: it softens the picture for all | "All numbers are fixed; neither the sharer nor the owner gets a setting" is the owner's decision (`.scratch/v1/issues/22-quality-adaptation.md`) |
| Lowering the one quality for everybody | Works for a weak watcher | Gives up the reason graeae exists |

**What would change the verdict.** A `stats` file of an evening where a member's received screen share
loses more than about 2% for a minute or more at over 3 Mbps while the other watchers lose nothing. Or a
member asking to watch on mobile data.

## Ticket 30: telling a weak upload apart

**Who it helps.** A sharer whose upload carries less than about 12 Mbps, and everyone watching them.
Seen so far: nobody. The README asks for 20 Mbps, and says graeae does not adapt or warn.

**What they see today.** The sharer sees nothing. Chrome lowers the bitrate to what the upload
carries, so the picture gets blockier. When the encoder cannot go lower, Chrome drops frames, and the
share keeps its size (53). Watchers see a blocky and then a jerky picture, and nobody is told why.

**What is known now that was not then.**

- **"bandwidth" no longer means what ticket 18 measured.** Under "maintain-framerate" it came from
  WebRTC's quality scaler, which lowers the size when QP is high. That scaler runs only when the size
  may change (`IsResolutionScalingEnabled`,
  [`video_stream_encoder_resource_manager.cc`](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/video/adaptation/video_stream_encoder_resource_manager.cc#577)),
  so not on a Chromium screen share since ticket 53 **[source]**.
- **Since Chrome 158 it means dropped frames.** With one encoding and nothing scaled, WebRTC says
  "bandwidth" when at least 20% of frames were dropped for the bitrate
  ([`send_statistics_proxy.cc`](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/video/send_statistics_proxy.cc#1341),
  in 8127 and 8154, absent in 8103) **[source]**. That is damage a watcher can see, where the old
  reason only said the estimate was low.
- **It is rare on healthy uploads:** 5 readings of 863 (above) **[measured]**. So the false alarms that
  switched the step-down off should be gone, with no new sign needed.
- **Whether it holds on a truly weak upload is open.** With the upload held to 6 Mbps for 10 s, ticket
  11 read it 0% of the time (Chrome 157, still under "maintain-framerate") **[measured]**. Chrome may
  live with a high QP and drop nothing until the upload is much weaker **[inferred]**.
- The other candidate signs did not survive. The estimate stays low on healthy uploads (above). A peak
  over 2 minutes separated ticket 18's two spells by one reading. With `x-google-max-bitrate=20000`
  Chrome's start-up probes do measure the line (15 to 20 Mbps before a calm start ends, ticket 20), but
  on Windows it did not keep the estimate up in the match (ticket 17's run 2).

**What it costs.** Upload, encoders and usage: nothing. Code: already written, about 250 lines of
`sending.ts` and its tests. The risk is the one that switched it off: a healthy share softened for
everyone, with a false note.

**Smaller forms.**

- **The same rule, switched back on**, now that its first condition means something. One constant and
  the words around it. It needs the sign to hold under a cap, which can be tried without Cloudflare.
- **The note alone**, no step. It tells the sharer to close an upload or a second share. Same sign, less risk.
- **A choice of 720p for the sharer:** against the owner's decision, as above.

**What would change the verdict.** The logs of an evening where a sharer's `limitedBy` says "bandwidth"
in most readings for a minute or more. `pnpm logs` holds that today, so nobody has to build anything to
find out.

## The switched-off code

See the end of stage 2: whether `STEP_DOWN` stays depends on the experiment. `TWO_QUALITIES` guards
simulcast, which the media server freezes for H.264 and which neither ticket 29 nor any smaller form
would use, so it should go. The list of what that touches follows with stage 2.

## Sources

- The two evenings: `.logs/graeae-1797044400000-1797228000000.jsonl` and
  `.logs/graeae-test-1796158800000-1796212800000.jsonl` in the owner's main checkout, not committed.
- Cloudflare: [simulcast](https://developers.cloudflare.com/realtime/sfu/features/simulcast/),
  [limits](https://developers.cloudflare.com/realtime/sfu/platform/limits/).
- [Why Chrome's upload estimate sits low](upload-estimate.md), [A better codec at 12 Mbps](codec-at-12-mbps.md),
  [the media server, as it behaves](../media-server.md).
