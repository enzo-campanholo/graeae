# The media work put off from 0.1: two qualities, and a weak upload

Researched 2026-12-24 for `.scratch/road-to-1.0/issues/01-the-put-off-media-work.md`, from graeae
`6e386039`, against WebRTC branch-heads 8103, 8127 and 8154 (Chrome 157, 158 and 159),
Cloudflare's Realtime docs of 2026-12-21, and the logs kept on the owner's machine of two evenings
real members spent in graeae (2 and 13 December 2026).

Two experiments followed on the same day: a weak watcher on `graeae-test`, and a weak upload on this
machine alone. This machine has no GPU and encodes in software (Chromium 159.0.8154.107, OpenH264),
so neither says what a Windows hardware encoder does.

## Verdicts

| Ticket | As written | A smaller form | Before 1.0 |
|---|---|---|---|
| [29](../../.scratch/v1-build/issues/29-two-qualities-as-two-tracks.md), a second 720p track | **Leave.** It would work, but every sharer pays for a watcher nobody has seen | **After 1.0:** tell a watcher when their own connection cannot carry the share (S to M). A 720p track sent only while someone needs it (L) if a weak watcher turns up | One README line: the download a watcher needs (S) |
| [30](../../.scratch/v1-build/issues/30-weak-upload-signal.md), telling a weak upload apart | **The sign it asks for now exists** in Chrome 158 and later | **After 1.0:** switch the built rule back on, once its step back up is fixed and one Windows check passes (S to M) | Nothing |

**The switched-off code:** remove the two qualities (`TWO_QUALITIES`), after 1.0. Keep the step-down
(`STEP_DOWN`). [The list of what each touches](#the-switched-off-code) is below.

What decided it:

- Nobody in the two evenings on record had a link too weak to watch or to share.
- A watcher whose link is even slightly too small gets a still picture and broken sound, not a poorer
  picture, and nothing says why. A 720p track of 4 Mbps fixes it completely on a 6 Mbit link.
- Chrome's "bandwidth" reason now holds on a weak upload (18 of 18 readings at 3 Mbit) and is rare on a
  healthy one (5 of 863). But the built rule still steps back up under the cap.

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
[Cloudflare's blog](https://blog.cloudflare.com/cloudflare-calls-anycast-webrtc/)) **[doc]**. The
experiment below shows what follows: a picture that stands still, sound with a third of its packets
missing, and nothing on the page that says why.

### The experiment: a watcher on a weak link

Three members on `graeae-test`: one shared a moving 1600x806 tab, one watched on this machine's own
line, one watched with its download held (`tc netem`, a queue of 150 ms). Two runs, 0.5 GB watched in
all. The instance served the same build before and after. **[measured]**

| What was sent | Weak watcher's link | Weak watcher | Good watcher |
|---|---|---|---|
| 1080p setting, 10.5 Mbps | 10 Mbit | 82 of about 875 frames in 32 s; 18.5 s with none; 23,706 packets lost | All frames, no freeze |
| 1080p setting, 8 Mbps | 8 Mbit | 230 of about 710 frames in 30 s, frozen nearly throughout | All frames, one freeze of 0.2 s |
| 1080p setting, 10 Mbps | 6 Mbit | 7 frames in 47 s; 32 s with none, while 5.8 Mbps arrived | All frames, no freeze |
| 720p at 3.9 Mbps | 6 Mbit | **1,177 of 1,178 frames, no freeze, nothing lost** | The same |
| 720p at 3.9 Mbps | 3 Mbit | 31 of about 740 frames in 27 s | All frames, no freeze |

- **There is a cliff, not a slope.** A link 5% short of the share's rate already loses nine frames in
  ten. The media server goes on sending the full rate, and what it sends again for lost packets takes
  more of the link **[inferred from the 2,000 to 4,900 packets asked for again]**.
- **The sound goes too:** 466 audio packets lost in 31 s at 10 Mbit, 929 in 46 s at 6 Mbit. At 50
  packets a second that is 30% to 40% **[inferred rate]**.
- **The page shows a sharp, still picture** with no word on it. In a game that looks like a paused
  sharer.
- **The other watchers are hardly touched.** The weak watcher asked for key frames, and the sharer sent
  one about every 2 to 3 seconds (25 in 47 s). The good watcher lost nothing and the mean QP went from
  12 to 14 at most. This tab was easy to encode. A hard game at 12 Mbps would lose more sharpness to
  those key frames **[unverified]**.
- **A limit of the runs:** the held link was not released at the end of either run (a fault in my
  script), so how fast a picture recovers when a link does is not measured.

### The ticket's two open questions

- **Does the media server pad a track of one quality?** No. At 720p on a 6 Mbit link, bytes that were
  not media made up 1.6% of what arrived, the same as for the good watcher, and nothing froze
  **[measured, H.264 baseline from the software encoder]**. The padding that froze ticket 17's weak
  watcher belongs to simulcast.
- **How long does a move between two tracks freeze?** Not measured directly. In the two evenings, 24
  watches started on a receiving connection already open showed their first picture in 1.0 to 4.2 s,
  median about 1.5 s, the 250 ms delay included **[measured]**. So closing one track and then pulling
  the other would freeze for that long. Pulling the new one first and swapping when it shows would not
  need to freeze, but both would have to fit the weak link meanwhile, and by the table above they would
  not **[inferred]**. A step down would freeze for a second or more either way; the picture was
  already still.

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
| The watcher is told their own connection cannot carry the share | An explanation, to the one person affected, where today a still picture looks like the sharer's fault. Loss is a clear sign at the receiver: thousands of packets against none. Size S to M: a rule over the watcher's statistics, a line on the picture's tile, both catalogs, a journey | No scene on record, and a warning is the last resort (the map's bar). The best of these to build first. Risk: a false line during a short burst of loss, so it needs a run of readings |
| A 720p track sent only while someone needs it | A whole picture on links from about 4.5 to 12 Mbps **[inferred]**, and no cost to anyone while nobody needs it. Size L | The same code as the ticket, plus a request to the sharer's tab mid-share. Right shape if a phone on mobile data becomes ordinary |
| The sharer chooses 720p by hand | Nothing for one weak watcher: it softens the picture for all | "All numbers are fixed; neither the sharer nor the owner gets a setting" is the owner's decision (`.scratch/v1/issues/22-quality-adaptation.md`) |
| The README says what a watcher needs | It gives the upload to share (20 Mbps) but no download to watch. "Plan on at least 15 Mbps of download for each 1080p60 share you watch" says it. Size S, no risk. The 15 is 12 Mbps and some room **[inferred]** | Do it before 1.0, in both READMEs, with ticket 15's guides |
| Lowering the one quality for everybody | Works for a weak watcher | Gives up the reason graeae exists |

**What would change the verdict.** A `stats` file of an evening where a member's received screen share
loses more than about 2% for a minute or more at over 3 Mbps while the other watchers lose nothing. Or a
member asking to watch on mobile data.

## Ticket 30: telling a weak upload apart

**Who it helps.** A sharer whose upload carries less than about 12 Mbps, and everyone watching them.
Seen so far: nobody. The README asks for 20 Mbps, and says graeae does not adapt or warn.

**What they see today.** The sharer sees nothing. Chrome lowers the bitrate to what the upload
carries, so the picture gets blockier. When the encoder cannot go lower, Chrome drops frames, and the
share keeps its size (53). Watchers see a blocky and then a jerky picture, down to about 9 frames a
second at 3 Mbit (below), and nobody is told why.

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
- **It holds on a weak upload**, by the experiment below **[measured, software encoder]**.
- The other candidate signs did not survive. The estimate stays low on healthy uploads (above). A peak
  over 2 minutes separated ticket 18's two spells by one reading. With `x-google-max-bitrate=20000`
  Chrome's start-up probes do measure the line (15 to 20 Mbps before a calm start ends, ticket 20), but
  on Windows it did not keep the estimate up in the match (ticket 17's run 2).

### The experiment: a weak upload

A 1080p60 game-like picture sent from one page to another on this machine, 20 ms of round trip, no
Cloudflare. After 15 s the upload was capped (`tc netem`). First with the step-down only reporting,
readings from 8 s after the cap on **[measured]**:

| Cap | "bandwidth" | Sent / estimated, Mbps | QP | Captured / sent fps | The built rule |
|---|---|---|---|---|---|
| None (before each cap) | 2 of 16 | 4.6 to 7.8 / 7.5 to 10.6 | 33 to 41 | 58 / 49 | No step |
| 10 Mbit | 0 of 18 | 7.8 / 9.3 | 29 | 39 / 39 | No step, rightly |
| 5 Mbit | 13 of 19 | 2.8 / 3.8 | 42 | 37 / 23 | No step in 45 s |
| 3 Mbit | 18 of 18 | 1.6 / 2.6 | 42 | 60 / 9 | 720p after about 29 s |
| 2 Mbit | 18 of 18 | 0.9 / 1.6 | 42 | 60 / 4 | 720p after about 26 s |

Then with the step-down on, 75 s under the cap:

| Cap | At 1080p | At 720p | What the rule did |
|---|---|---|---|
| 5 Mbit | 47 fps, QP 42 | **57 fps, QP 34** | Stepped down after 28 s, then **back up 33 s later under the same cap**, to about 30 fps |
| 3 Mbit | 11 fps, QP 42 | **39 fps, QP 42** | Down to 720p after 26 s, then to 30 fps 41 s later. There Chrome sent 480 lines at a steady 30 fps, QP 32 or less |

- **Stepping down helps the watchers**, most of all where it matters most.
- **The step back up is still wrong.** At 720p the upload is enough, so "bandwidth" stops, so the rule
  takes the upload for healthy. Ticket 18 found the same. The wait doubles after each failed try, up to
  8 minutes, so it settles, but each try costs the watchers half a minute of a jerky picture and shows
  the sharer the note again.
- **What this cannot say about Windows.** OpenH264 stops at QP 42 and then drops frames, which is what
  makes "bandwidth" true. A hardware encoder may go to QP 51 first, and so stay smooth and blocky and
  say "bandwidth" later, or only at a lower cap **[inferred]**. Each cell is one run, and other work on
  the machine slowed some captures (39 and 37 fps).

**What it costs.** Upload, encoders and usage: nothing. Code: already written, about 250 lines of
`sending.ts` and its tests. The risk is the one that switched it off: a healthy share softened for
everyone, with a false note.

**Smaller forms.**

- **The same rule, switched back on**, now that its first condition means something. Beside the
  constant it needs a step up that does not trust calm at 720p: the smallest is one try and then no
  other for the rest of the share, or 8 minutes from the first failure. Files: `sending.ts`, its test,
  the weak-upload journey of `test/browser/notes.spec.ts`, spec 275, 276 and 547, line 58 of both
  READMEs. Size S to M. Risk: a healthy share softened for everyone, so not before the Windows check.
- **The note alone**, no step. It tells the sharer to close an upload or a second share. Same sign, less
  risk, and nothing to step back up. Its words would change: today they say what the share stepped to.
- **A choice of 720p for the sharer:** against the owner's decision, as above.

**What would change the verdict.** The Windows check below. Or the logs of an evening where a sharer's `limitedBy` says "bandwidth"
in most readings for a minute or more. `pnpm logs` holds that today, so nobody has to build anything to
find out.

## The switched-off code

### Two qualities: remove, after 1.0

`TWO_QUALITIES` guards simulcast, whose weak watcher the media server freezes for H.264 (ticket 17).
Neither ticket 29 nor any smaller form would use it: two tracks need two shares' worth of records and a
move between tracks, not `rid`s and `tracks/update`. Members see no difference, so 1.0 need not wait.
Size M. The risk is in the hand-over and the replacement of a connection, which carry the chosen
quality through. One gain beside less code: `browser.ts` reads every watched share's statistics every
2 seconds only for the "720p" mark, which cannot appear today **[source]**.

**Shared and the socket protocol**

| File | What goes |
|---|---|
| `src/shared/encoding.ts` | `TWO_QUALITIES`, `RIDS`, `rid`, the `twoQualities` option, the second quality. A plan then holds one quality |
| `src/shared/socket/watching.ts` | `QualityChoice`, `ChosenQuality`, `WatchingState.qualities`, the `quality` change and request, `isQualityChoice`, `qualityOf`, `withoutShare` |
| `src/shared/socket/shares.ts` | `twoQualities` on a listed share and on a start |
| `src/shared/socket/requests.ts` | the check of the `quality` request, `StartDetails.twoQualities` and its check |
| `src/shared/log.ts` | comments: `quality.set`, `quality.failed`, `quality.chosen`, `rid`, `layer`, the daily estimate |

A tab opened before the deploy still reads `watching.qualities` as a list (`qualityOf`, `withoutShare`,
the rebuilt stage), and nothing found in `room-client.svelte.ts` reloads it for a new version
**[source]**. So the instance should go on sending `qualities: []` for one release.

**The instance**

| File | What goes |
|---|---|
| `src/instance/shares.ts` | `qualities` on a share, `quality` on a watch, `requalified`, `qualities()`, `quality()`, `setQuality()`, the preferred quality in the pull, the hand-over and the replacement, both names in the SQL column lists, `toListed`, `newWatch` |
| `src/instance/instance.ts` | the `quality` request and the parts of the state and the start that carry it |
| `src/instance/media/layer.ts`, `cloudflare.ts`, `fake.ts`, `logged.ts` | `setQuality`, `preferred`, `simulcast()` |

**The columns.** Migration 0006 added `share.qualities`, `share.max_bitrate` and `watch.quality`, and
0009 made them again. Neither file may be edited. `max_bitrate` stays: the usage count needs it.
`qualities` and `quality` have defaults (1 and `'auto'`), so the code can stop naming them with no
migration. Leave them. Dropping them takes a new migration after 0010, tested on an instance with
earlier data, and gains nothing.

**The page**

| File | What goes |
|---|---|
| `src/app/lib/components/room/QualityChoice.svelte` | the whole file (61 lines) |
| `src/app/lib/components/room/StageTile.svelte` | `quality`, `lower`, the mark and its CSS |
| `src/app/pages/Room.svelte` | the same two on a tile (243 to 269, 751 and 752) |
| `src/app/lib/room-client.svelte.ts` | `choosing`, `restoring`, `quality()`, `chooseQuality()`, `Picture.received`, the listening for it, `twoQualities` in the start |
| `src/app/lib/media/client.ts`, `browser.ts`, `fake.ts`, `fake-control.ts` | `received`, `RECEIVED_EVERY_MS`, `twoQualities`, `receive` |
| `src/app/lib/media/encodings.ts`, `stats.ts` | `rid`; `receivedQuality` and the `layer` field of a `stats` line, which its `height` already tells |
| `src/app/lib/media/sending.ts` | the parts that sum or choose between two qualities |
| `src/app/lib/i18n/en.ts`, `pt-BR.ts`, `types.ts` | `room.stage.quality` |
| `src/app/app.css`, `src/app/lib/merge.ts` | `--tag`, `--tag-lh`, `--text-tag` and its line height, and the class name `merge.ts` and `test/merge.test.ts` know: only the mark uses them |

**Tests and scripts**

- Delete `test/quality.test.ts` (188 lines) and most of `test/browser/quality.spec.ts` (205). Its last
  journey (153) checks that the focus never goes to a control a small tile hides. The hidden control it
  uses is the quality choice, so keep the check with another control the small tile hides, if one is left.
- Edit `test/encoding.test.ts`, `sending.test.ts`, `stats.test.ts`, `handover.test.ts` (33 to 77, 216 to
  241), `watching.test.ts` (116, 207, 208), `presence.test.ts` (38), `steps.ts` (193 to 233),
  `test/browser/dropped.spec.ts` (111 to 162), `test/browser/notes.spec.ts`, `test/loopback/`
  (`loopback.spec.ts`, `observations.ts`, `page/scenarios.ts`), and `scripts/capture/journeys.capture.ts`
  (71 to 77).
- `test/migrations.test.ts` (164, 171 to 195): the two-qualities migration still runs on old instances, so
  its test stays, less what it checks through the protocol.

**The words:** `.scratch/v1-build/spec.md` 23, 75 to 77 (stories 41 to 43), 262, 266, 268, 272 to 275,
278, 454, 485, 545, 546. `DESIGN.md` 244 (Mark Tag) and 326. `docs/design/decided.md` 47. Ticket 29 gets
a comment that its simulcast base is gone.

### The step-down: keep

Its sign now works, it is one file with its tests, and it costs a member nothing while off. Set a limit:
if the Windows check fails, or nobody has made it by the release after 1.0, take it out. That touches:

- **Code:** `src/app/lib/media/sending.ts` (the steps, their thresholds, `heldByUpload`, `sendingRate`,
  `stepLimit`, the upload in `SharerNotes`; the 48 fps and software notes, `follow` and `NotesBoard`
  stay), `fake.ts` and `fake-control.ts` (`stepDown`), `OwnShare.svelte` (54, 57, 168 to 170),
  `src/app/sample/index.ts` (167 to 170), `noteUpload` and `noteUploadDismiss` in the three i18n files.
- **Tests:** `test/sending.test.ts` (the groups at 41, 61, 230 and 286, parts of 262 and 363), and
  `test/browser/notes.spec.ts` (the journey at 142; those at 271 and 325 use the upload note to fill the
  tile and need another).
- **Protocol and columns:** nothing.
- **Words:** spec 100 (story 63), 184, 275, 276, 353, 454, 547, and ticket 30. Line 58 of both READMEs is
  true today and stays.

## What only the owner could check

1. **The upload sign on Windows** (this decides ticket 30). Share a running game from Chrome with
   hardware encoding while a second device watches. Hold Chrome's upload with a tool such as NetLimiter,
   for 2 minutes each, at 10, 5 and 3 Mbit, and leave one whole match uncapped. The sharer's `stats` lines
   in `pnpm logs` then show whether `limitedBy` says "bandwidth" under the 5 and 3 Mbit caps and stays
   away in the match. No build is needed.
2. **A phone on mobile data watching a share** for a few minutes. The same `stats` lines give what it
   received and lost. This is the likeliest weak watcher, and nobody has been seen to try it.

## Looked at and found sound

- One weak watcher does not drag the others down: their frames kept coming in every run.
- Keeping the size on a Chromium screen share (53) holds under every cap: the rule's steps are the only
  thing that lowered it, until the last step hands the size back to Chrome.
- The rule's step down fired on no uncapped or 10 Mbit run, and at 720p the picture was better each time.
- Hardware encoder sessions and usage are no obstacle to a second track.

## Sources

- The two evenings: `.logs/graeae-1797044400000-1797228000000.jsonl` and
  `.logs/graeae-test-1796158800000-1796212800000.jsonl` in the owner's main checkout, not committed.
- Cloudflare: [simulcast](https://developers.cloudflare.com/realtime/sfu/features/simulcast/),
  [limits](https://developers.cloudflare.com/realtime/sfu/platform/limits/).
- [Why Chrome's upload estimate sits low](upload-estimate.md), [A better codec at 12 Mbps](codec-at-12-mbps.md),
  [the media server, as it behaves](../media-server.md).
- The experiments' scripts and readings are in `.logs/put-off-media/` of the worktree that ran them, not
  committed.
