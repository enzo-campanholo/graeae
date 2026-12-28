# Keeping a watched share's sound with its picture

Researched 2026-11-29 for build ticket 69, from graeae `068448b`. The sources are libwebrtc
`refs/branch-heads/8154` (Chrome 159, head `a9a462f4232b`) and `refs/branch-heads/8127` (Chrome 158,
head `fb1c41a93d92`; `video/stream_synchronization.cc` and `modules/video_coding/timing/timing.cc`
are the same in both), Chromium `refs/branch-heads/8154` (head `90000bdc416f`), Cloudflare Realtime's
docs and OpenAPI spec as served on that day, LiveKit `v1.13.11`, mediasoup-client `3.26.0`,
lib-jitsi-meet `v2270.0.0+7c42d726`, Janus `v1.4.4`, ITU-R BT.1359-1, EBU R37-2007 and ATSC IS-191.
The measured runs are `sync-69.ts` runs in `.logs/sync-69-20261129T*/results.json`, which are
gitignored. The run folders are named below by their time.
It extends [`large-frames-chrome-159.md`](large-frames-chrome-159.md) and corrects its "A/V sync, settled" bullets (below).

Link prefixes:

- **W159** = `https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/`
- **C159** = `https://chromium.googlesource.com/chromium/src/+/refs/branch-heads/8154/`

Labels: **[source]** read in code at the pinned revision, **[doc]** stated in documentation,
**[measured]** from a run's files, **[inferred]** reasoned from these and stated by none,
**[unverified]** an open gap. Here "d" is the watcher's sound-after-picture minus the sharer's.
Positive d means the sound is late.

## Answer

The watcher's sound came 10–60 ms after its picture, against a video file Chrome plays on the same
desktop. It did so before ticket 69 and without graeae or the media server: at the watcher, the
sound's jitter buffer and device hold it longer than the picture's buffer holds the picture.
Chrome lines the two up only within one stream, and the media server gives each its own. graeae
leaves the offer as it is. Each second the watcher sets the sound's `jitterBufferTarget` from its
own statistics, so the sound lands just after the picture, leaning late. The picture's delay is
never moved. Through the media server, on Linux, the sound's median then lands level with a
file's or up to 36 ms after it, at picture delays of 100, 250 and 400 ([section 8](#8-what-graeae-ships-the-sound-steered-from-the-watchers-statistics)).
Windows is unmeasured.

### The first answer, superseded

What follows was written before the file reference. Its fixed K was measured against the
sharer's own screen. There the content tab's beep is heard about 18 ms before its flash shows,
where a file's comes 13–26 ms after it. Against a file, K = 100 makes the sound about 50 ms early.

Chrome's A/V sync and `jitterBufferTarget` do not combine well. Sync's corrections are extra
minimum delays that start at 0. Chrome combines them with the page's target by **max()**, not by
adding them. So a correction does nothing until it climbs past the target, and it climbs about
20 ms every 2 s. It then stops anywhere within a ±30 ms dead band. That is why the grouped runs
with a target on both receivers landed at +51..+67 ms and −30 ms and not near 0. When sync moves the
picture's minimum back down, Chrome drops the frames that are now late, which can drop a 100 ms
flash.

| Option | What it gives | Risks |
|---|---|---|
| **Ungrouped, sound target = picture target − K** (the recommended fix, once K is measured on Windows) | K = 100 on Linux measured d = +0.4 ms and −10 ms. This is a page-only change with no SDP munging, and it holds from the first frame. | K is the gap between the platform's audio and video paths, so it can differ on Windows or with another output device. Too large a K makes the sound early, the more noticeable direction. K must not exceed the smallest natural lag of any platform the friends use. |
| Ungrouped, equal targets (today) | Measured d = +82..+111 ms on Linux. This is under BT.1359's detectability (sound 125 ms late) and inside its acceptability (185 ms). | It is over EBU R37's 60 ms and ATSC's 45 ms. |
| Grouped (remote msid munged), target on the picture only | Chrome syncs the sound to the picture with NTP from the sender reports. This also corrects the sharer's capture offset on any platform. | The sound is about 110 ms early for the first 10–20 s of every watch. It settles anywhere within ±30 ms, and it relies on sender reports. It also means munging every remote offer. **Not measured.** |
| Grouped, targets on both (the `--group` runs) | Measured d = −30..+67 ms with flashes missing. | Do not use. |
| Grouped, no targets | Measured d = −1.5 and −1.4 ms. | There is no freeze margin, which reopens ticket 69. |

What to do first: run `sync-69.ts` with equal targets ungrouped on the Windows sharer and watcher.
That gives Windows' natural lag, and K must not exceed it. If the Windows and Linux lags are within
about 20 ms of each other, ship the ungrouped option with that K. If not, measure the grouped option
with the target on the picture only before choosing it [inferred].

## 1. How sync combines with `jitterBufferTarget`

- **The target**:
  - Blink takes 0–4000 ms and calls `SetJitterBufferMinimumDelay` [source]
    ([C159 `rtc_rtp_receiver.cc` 147–169](https://chromium.googlesource.com/chromium/src/+/refs/branch-heads/8154/third_party/blink/renderer/modules/peerconnection/rtc_rtp_receiver.cc#147)).
  - libwebrtc turns that into the channel's base minimum playout delay. It is re-applied when the
    SSRC changes [source]
    ([W159 `pc/video_rtp_receiver.cc` 251](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/pc/video_rtp_receiver.cc#251),
    [`pc/audio_rtp_receiver.cc` 331](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/pc/audio_rtp_receiver.cc#331)).
- **Picture**:
  - The minimum delay is **max(frame minimum, base minimum, sync minimum)**, not their sum [source]
    ([W159 `video_receive_stream2.cc` 1223](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/video/video_receive_stream2.cc#1223)).
  - The target delay is max(minimum, jitter + decode + 10 ms render delay) [source]
    ([W159 `timing.cc` 66](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/modules/video_coding/timing/timing.cc#66)).
  - The render time is now + clamp(current delay, minimum, maximum), and the current delay snaps
    down when the target drops [source]
    ([`timing.cc` 163, 197](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/modules/video_coding/timing/timing.cc#163)).
- **Sound**:
  - NetEq's effective minimum is max(sync minimum, base minimum clamped to its upper bound). Its own
    adaptive target is then raised to that minimum (`Clamp`) [source]
    ([W159 `delay_constraints.cc` 31, 99](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/modules/audio_coding/neteq/delay_constraints.cc#31)).
- **Sync**:
  - `RtpStreamsSynchronizer` ticks every 1000 ms. It calls `ComputeDelays` and then sets the sync
    minimum on the sound, then on the picture [source]
    ([W159 `rtp_streams_synchronizer2.cc` 90–174](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/video/rtp_streams_synchronizer2.cc#90)).
  - Each move is (average difference)/2, clamped to ±80 ms. The average is a 4-tap filter that is
    **reset to 0 after every move**, and no move is made while it is under 30 ms [source]
    ([W159 `stream_synchronization.cc` 22–26, 80–93](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/video/stream_synchronization.cc#80)).
  - So after a move the filter needs about two ticks to pass 30 again. At a steady 100 ms error a
    move is about 20 ms every 2 s. The 80 ms clamp only matters above about 640 ms [inferred].
  - When the picture is later, sync first removes extra delay from the picture, else adds it to the
    sound; the reverse when the sound is later [source]
    ([`stream_synchronization.cc` 95–123](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/video/stream_synchronization.cc#95)).
  - `SetTargetBufferingDelay` is never called on this branch, so sync's base is always 0 and it knows
    nothing of `jitterBufferTarget` [source: `rg` over the tree finds only its definition].
- **What each side reports as its "current delay"** [source]:
  - Picture: `TargetVideoDelay()`. This is a target, not the frames' real delay, and it does not
    include the compositor
    ([W159 `video_receive_stream2.cc` 939](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/video/video_receive_stream2.cc#939)).
  - Sound: NetEq's filtered buffer level plus the audio device's `PlayoutDelay`
    ([W159 `channel_receive.cc` 1167–1192](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/audio/channel_receive.cc#1167)).
  - Both are totals, so the target is part of what sync sees.
- **Sender reports**:
  - Sync uses the sender reports [source]. The relative delay is (picture receive − sound receive)
    − (picture NTP capture − sound NTP capture) for the latest packet of each
    ([`stream_synchronization.cc` 35–63](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/video/stream_synchronization.cc#35)).
  - NTP is estimated from at least 2 sender reports per stream
    ([W159 `rtp_to_ntp_estimator.cc`](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/rtc_base/rtp_to_ntp_estimator.cc)).
  - So grouping also removes the sharer's capture offset between sound and picture. That fits
    grouped 0/0 going from d ≈ +100 to −1.5 [inferred from measured].
  - Using only the latest packet makes large, late H.264 frames add noise [inferred].
- **Why the targeted grouped runs missed** [inferred from the above, checked against measured]:
  - At 250/250, the sound is about 90 ms late, so sync raises the picture's sync minimum from 0.
    That has no effect until it passes 250, which an awk model of `ComputeDelays` puts at about 26 s.
    The model settles at −27 after about 40 s. Each phase of `sync-69.ts` lasts 45 s.
  - The measured picture latency rose from about 245 to 261–378, and d was +51..+67 ms
    (`204253Z`, `204516Z`, `205014Z`). That fits a correction that had passed the target and not
    finished.
  - The model's stopping point is anywhere within ±30 ms. With noise it can overshoot, as `204516Z`'s
    −30 did.
  - The picture's minimum can also get stuck. When sync removes the picture's extra delay and it
    reaches 0, `new_video_delay_ms` keeps the last value (`last_ms`) and does not drop to 0 [source:
    [`stream_synchronization.cc` 125–139](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/video/stream_synchronization.cc#125)].
    That could keep the picture high (377.8 ms in `204516Z`) [inferred]. The run files do not record
    sync's state [unverified].
- **The missing flashes** (24 and 19 of 40 in `204516Z`) [measured]:
  - When the minimum drops, the render times move earlier. A frame past its render time that is not
    the last one decodable is fast-forwarded (dropped) [source]
    ([W159 `frame_decode_timing.cc` 45–51](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/video/frame_decode_timing.cc#45)).
  - That explains drops after the delay-0 step, when the 100 ms flash falls among the dropped frames
    [inferred].
  - Drops at a steady 378 or 261 ms are not explained [unverified].

## 2. Grouped with a target on the picture only

The **[inferred]** points come from the source above and the model. The model uses the measured
natural offset, with the picture at about 245 ms and the sound at about 135 ms.

- **The start**:
  - Sync starts 1 s after `ConfigureSync`. Each tick returns early in any of these cases [source]
    ([`rtp_streams_synchronizer2.cc` 90–156](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/video/rtp_streams_synchronizer2.cc#90)):
    - either stream has no sender-report NTP yet (fewer than 2 reports);
    - either stream has had no new packet since the last tick;
    - the relative delay is over 10 s;
    - the difference is inside the dead band.
  - How often Cloudflare sends reports is [unverified].
- **Convergence** [inferred]:
  - The sound starts about 110 ms early. Sync raises the sound's sync minimum about 23 ms every 2 s.
  - Nothing changes until that minimum passes NetEq's own level (about 50 ms). The model stops at +26
    ms early after about 18 s.
  - The picture's minimum stays at the target, because sync only adds to the sound in this direction.
    So no frames should be fast-forwarded [inferred; not measured].
- **Can the sound end early?** Yes, by up to about 30 ms, and by more until it converges [inferred].
- **Caps** [source]:
  - Each side is capped at base + 10 s.
  - NetEq rejects a minimum above 75% of its packet buffer. Sync then cuts the sound's extra delay
    to 90% (`ReduceAudioDelay`)
    ([`delay_constraints.cc` 53, 108](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/modules/audio_coding/neteq/delay_constraints.cc#108),
    [`rtp_streams_synchronizer2.cc` 167–169](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/video/rtp_streams_synchronizer2.cc#167)).
- **Gives up** [source]:
  - Sync gives up when there are no sender reports, an invalid estimate or a relative delay over
    10 s.
  - A still screen with no new picture packets pauses it but keeps its last values.
- **Restarts** [source + inferred]:
  - Each new pull is a new SSRC, so the synchronizer is rebuilt and the early-sound start repeats
    ([W159 `call.cc` 1207](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/call/call.cc#1207)).
  - While sync climbs, NetEq time-stretches the sound to fill its buffer. Whether that is audible on
    game sound is [unverified].

## 3. Moving only the sound, or making the picture the master

- No API makes the picture the master. `ComputeDelays` is symmetric, and its only inputs are the two
  syncables [source].
- A page can move only the sound with the ungrouped option, sound target = picture target − K
  [measured]:
  - K = 100 on Linux gave d = +0.4 ms (`210558Z`, picture 244 ms, sound 247 ms) and −10 ms
    (`210129Z`).
  - Today's code sets the sound's target in [`watch-delay.ts`](../../src/app/lib/media/watch-delay.ts).
- **Size of K**:
  - The natural lag at 0/0 is +98..+113 ms (sound latency 128–138, picture 24–35) [measured].
  - It is mostly the receiver's audio path: NetEq starts at 80 ms
    ([W159 `delay_manager.cc`](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/modules/audio_coding/neteq/delay_manager.cc)),
    plus the audio device's playout delay, against a picture of about 30 ms [inferred].
  - The audio device's playout delay is platform-specific, so the Windows K is [unverified].
  - A conservative K of 50–60 would leave the sound 40–50 ms late on Linux. That is inside EBU's 60
    and BT.1359's 125, and at ATSC's 45 [inferred].
- **An adaptive alternative**:
  - When grouped, both inbound-rtp stats carry `estimatedPlayoutTimestamp` [source]
    ([`rtp_streams_synchronizer2.cc` 180–204](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/video/rtp_streams_synchronizer2.cc#180),
    [W159 `rtc_stats_collector.cc` 513, 700](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/pc/rtc_stats_collector.cc#513),
    [C159 `rtc_stats_report.cc` 201](https://chromium.googlesource.com/chromium/src/+/refs/branch-heads/8154/third_party/blink/renderer/modules/peerconnection/rtc_stats_report.cc#201)).
  - Ungrouped, they are absent, because the timestamp is set only by the synchronizer [source].
  - A page could compute K from the jitter-buffer stats plus `media-playout`'s `totalPlayoutDelay`.
    That misses the sharer's capture offset, and Chrome's support for that stat was not checked
    [unverified].

## 4. Munging the remote msid

- Chrome's SDP munging check runs only in `setLocalDescription`. A rewritten remote offer is parsed
  like any other [source]
  ([W159 `sdp_offer_answer.cc` 3067–3070](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/pc/sdp_offer_answer.cc#3067)).
  No spec text on remote rewriting was checked.
- The sync group is `stream_ids[0]`, taken when the receive stream is added [source]
  ([W159 `webrtc_video_engine.cc` 3200](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/media/engine/webrtc_video_engine.cc#3200),
  [`webrtc_voice_engine.cc` 2544](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/media/engine/webrtc_voice_engine.cc#2544)).
  `ConfigureSync` pairs the first picture in a group with that group's sound
  ([`call.cc` 1207–1233](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/call/call.cc#1207)).
- **Renegotiation** [source]
  ([W159 `pc/channel.cc` 958–1046](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/pc/channel.cc#958)):
  - A stream whose SSRC is still present is not re-added. So a new msid on the same SSRC keeps the
    old group.
  - A new SSRC is added under its new msid and re-runs `ConfigureSync`.
  - Each graeae pull brings new ids ([`docs/media-server.md`](../media-server.md), the screen-share
    bullet), so every offer that adds a share would have to be rewritten.
- graeae builds its own `MediaStream` in `pull()`, so `event.streams` changing should not matter
  [inferred].

## 5. Cloudflare

- Cloudflare's Realtime docs and changelog (2022-09-27 to 2026-09-30) say nothing about msid, stream
  ids, lip sync, RTCP or sender reports [doc]
  ([llms.txt](https://developers.cloudflare.com/realtime/llms.txt),
  [changelog](https://developers.cloudflare.com/realtime/sfu/changelog/)).
- The API's track object has location, mid, sessionId, trackName, bidirectionalMediaStream, kind and
  simulcast. It has no stream-id field [doc]
  ([OpenAPI](https://developers.cloudflare.com/realtime/static/realtime-api-2024-05-21.yaml)).
- The connection-patterns page builds `new MediaStream([event.track])` for each track [doc]
  ([connection patterns](https://developers.cloudflare.com/realtime/sfu/get-started/connection-patterns/)).
- `cloudflare/realtime-examples` and `cloudflare/meet` have no msid or lip-sync handling [source:
  grep of their default-branch tarballs].
- Grouped 0/0 synced within 1.5 ms. So sender reports with consistent NTP reach the watcher
  [inferred from measured]. Whether Cloudflare forwards the sharer's reports or makes its own is
  [unverified].
- A GitHub issue search was rate-limited [unverified].

## 6. Other SFUs

| SFU | Stream id it gives a subscriber | Source |
|---|---|---|
| LiveKit v1.13.11 | Participant id + `\|` + source group. Screen share and its audio share `screen`, and camera and microphone share `camera`, so a screen share's sound is grouped on purpose. It is used when protocol > 9. | [source] [`pkg/rtc/utils.go` 49–66](https://github.com/livekit/livekit/blob/v1.13.11/pkg/rtc/utils.go#L49), `subscribedtrack.go` 124–127 |
| mediasoup-client 3.26.0 | The app's `streamId`, else the producer's msid, else the RTCP CNAME. Its docs say libwebrtc syncs one audio with one video per stream, and give the example of camera with microphone. | [source] `src/handlers/Chrome111.ts` ~933–950, [doc] [mediasoup-client API, "About streamId"](https://mediasoup.org/documentation/v3/mediasoup-client/api/) |
| lib-jitsi-meet v2270.0.0 | Each remote source has its own msid (`remote-video-N`, `remote-audio-N`). | [source] `modules/xmpp/JingleSessionPC.ts` 2818–2848 |
| Janus v1.4.4 | The `use_msid` subscriber option (off by default) sets the publisher's id as the stream. | [source] `src/plugins/janus_videoroom.c` 1061, 3312–3314, 3672–3676 |

So the SFUs that group do it the way the grouped option would. None of them pairs grouping with a
`jitterBufferTarget` [inferred; only `cloudflare/realtime-examples`' `pipecat-voice-agent` sets the
target, on audio alone].

## 7. Thresholds

Here positive means the sound is early, which is the broadcast convention.

| Source | Sound early | Sound late | What it covers |
|---|---|---|---|
| ITU-R BT.1359-1 (1998) | +45 detectable, +90 acceptable | −125 detectable, −185 acceptable | Viewers watching a newsreader's lips [doc] ([PDF](https://www.itu.int/dms_pubrec/itu-r/rec/bt/R-REC-BT.1359-1-199811-I!!PDF-E.pdf)) |
| EBU R37-2007 | ≤ 40 | ≤ 60 | End to end, at 50% of observers [doc] ([PDF](https://tech.ebu.ch/docs/r/r037.pdf)) |
| ATSC IS-191 (2003) | ≤ 15 | ≤ 45 | At the encoder inputs. It found BT.1359 "inadequate" for DTV [doc] ([archived PDF](https://web.archive.org/web/20120321084955/http://www.atsc.org/cms/index.php/standards/document-download/doc_download/47-is-191-relative-timing-of-sound-and-vision-for-broadcast-operations)) |

- Today's +95 ms lag is detectable only past BT.1359's −125, so it is not detectable there. It is
  outside EBU and ATSC [inferred].
- An early sound is noticed at about a third of the late threshold, so a K that overshoots costs more
  than one that falls short [inferred from BT.1359].
- These tests used speech. For a game's sharp sounds, such as shots, the thresholds may be tighter
  [unverified].

## 8. What graeae ships: the sound steered from the watcher's statistics

Added later on 2026-11-29, after three more sets of runs: `sync-p2p.ts` (`.logs/sync-p2p-20261129T*`),
and `sync-69.ts` with the two fixes in turn (`…T221024Z`, `…T222425Z`, `…T223424Z`).

**The reference.** `sync-p2p.ts`'s `file` variant plays a WebM whose flash and beep are together,
in the watcher's Chromium on the same desktop. It reads the watcher's sound 13–26 ms after its
picture across runs. That is what the recording and the desktop add to sound and picture that
are together. On the sharer's own desktop, the content tab's beep is heard 15–20 ms *before* its
flash shows. So d for a file is +41..+49, not 0. The "+95" through Cloudflare was about +50 against a file,
and K = 100 left the sound about 50 ms early [measured].

**The control.** `sync-p2p.ts` shares the tab from one Chromium straight to another, with no graeae
and no media server, and the sound in its own stream as the media server offers it. With no
targets, d = +88. With both at 250, the sound came 10–28 ms after a file's. So the lag is Chrome's,
before and without ticket 69. At the watcher, the sound's jitter buffer holds 7–44 ms over the
picture's and its device adds about 40 ms. The sharer's capture adds the rest [measured; the last
inferred].

**Grouped, steered by Chrome's estimate: dropped.** The tab rewrote the sound's `a=msid` to the
picture's. Each second it moved the sound's target half way to a margin behind the picture, by
`estimatedPlayoutTimestamp` (picture minus sound). Directly, it held: a margin of 15 left the
sound 11 ms early to 2 ms late against a file, and 25 left it 5–11 ms late. Through Cloudflare,
grouping brought in Chrome's own lip sync, which reads the lag differently. With a margin of 25,
its corrections climbed past the picture's 250, the picture's latency rose to 267–350 ms, and the
sound's target followed it to 333 (`…T222425Z`, second phase). That is the max() of section 1,
with a second controller behind it [measured; why Chrome reads it differently, inferred].

**Ungrouped, steered by the receivers' statistics: shipped.** The offer stays as the media server
wrote it, so Chrome's lip sync never runs. Each second the tab reads the receiving connection's
`getStats()`. It takes the sound's mean `jitterBufferDelay` per emitted sample plus the
`media-playout` device delay, and the picture's mean `jitterBufferDelay` per frame, over the
second before (`soundAfterPicture`). It then moves the sound's `jitterBufferTarget` toward
`SOUND_AFTER_MS` = 35 over the picture's (`soundDelay`), with a ±5 ms dead band. The picture's
target is never touched. The 35 covers what the statistics cannot see: the picture's capture,
encoding, decoding and drawing took 15–35 ms longer than the sound's capture. With it, the
sound's median lands just after a file's, not before it. Through Cloudflare (`…T223424Z`,
three phases of 45 s, Chromium on Linux, the first version of the steering):

| Phase | Sound target | Watcher's sound after picture, median (p10) | Against a file (+13..+26) | d | Picture, sharer to watcher |
|---|---:|---:|---:|---:|---:|
| 1 | 231 | +32 (+27) | +6..+19 | +48 | 251 ms |
| 2 | 216 | +31 (+14) | +5..+18 | +52 | 250 ms |
| 3 | 229 | +28 (+11) | +2..+15 | +43 | 268 ms |

The sound's target settles 20–35 ms under the picture's and stays there, and the picture holds its
250 [measured].

**Leaning late.** An outside review of that first version found ways a wrong reading could still
bring the sound in early. `soundDelay` now leans late in four ways [source]:

- A sound sooner than 35 after goes all the way up at once. A later one comes down only half
  way each second.
- It goes no more than `SOUND_UNDER_MOST_MS` (50) under the picture's target. Unsteered, at the
  picture's target, the sound lands 45–58 ms after a file's, and each ms off its target moves it
  about a ms. So a wrong reading that holds it at the bound leaves it about level with a file.
  (The first bound, 80, would have left it 25–40 ms early; the spec review caught it.) Steered,
  it settles 24–41 under, inside the bound. It may go up to `SOUND_OVER_MOST_MS` (150) over,
  since late is the safer side.
- Both bounds follow the picture's target as it is, so `delay <ms>` and any other
  `WATCH_DELAY_MS` keep the sound with the picture. It is never set under 0, which the browser
  refuses.
- A second whose sound is silent (mean square under `SILENT_BELOW`, −60 dBFS, from inbound-rtp
  `totalAudioEnergy` over `totalSamplesDuration`) is no reading. Over silence, as when the sharer
  turns their screen audio off, the sound's buffer holds more than it does once there is
  something to hear. Steering on silence would bring the next gunshot in early. Chromium also
  reads a sound that nothing plays unmuted as silent, so a watcher who mutes the share stops the
  steering until they unmute.

Without a reading (before the first second, over silence, or in a browser without the
statistics, the sound's level among them), the sound stays where it is. It starts at the picture's target, where it has always
come after the picture. Without `media-playout`, the device delay counts as 0, and the sound lands
later, not earlier. A browser without `jitterBufferTarget` is not steered at all (the check in `steer`) [source].

Two automatic tests cover this. The loopback (`test/loopback`) checks what only a browser shows: at
a picture delay of 250, Chromium's real statistics reach the steering and move the sound's target,
first put at 350, inside its bounds, and the picture's target stays at 250. (Until 2026-12-27 it
started at 250, where the sound is sometimes already 30 to 40 ms after the picture and is rightly
left alone.) With the sharer's sound off, the
sound stays at 250. `test/watch-delay.test.ts` checks where the loop goes, with the real
`soundAfterPicture` and `soundDelay` around a model of Chromium's sound buffer
(`test/steered-watch.ts`), at picture delays of 100, 250 and 400. After a steady picture the sound
settles within 10 ms of 35, and its target never passes the higher of 250 and the picture's. With late
frames it comes at most 15 ms sooner than its aim, but for a picture at 400 whose every second is late.
The model's numbers are from Chromium 159, so neither test would notice a new build that settles
differently. Until 2026-12-24 the loopback itself checked the settling, at 100, 250 and 400. It failed
on a busy machine, where late frames bend the reading (below)
([diagnosis](../../.scratch/flaky-sound-tests/diagnosis.md)). Neither test can check the 35 itself;
only `sync-69.ts` measures that.

**The sound moves smoothly.** In the loopback (Chromium 158.0.8127.88 on Linux), Chromium moved
the sound's buffer to each new target by stretching or squeezing what it played, at up to 7.7%
of a second's samples (`insertedSamplesForDeceleration`, `removedSamplesForAcceleration`), and
no second of steering had a gap filled in (`concealedSamples` 0) [measured]. Filling gaps is
for packets that are missing, so a new target should never cause it, on any build [inferred,
from the counters' definitions in W3C webrtc-stats]. Nobody has listened for the stretching.
The first version did overshoot. While the buffer was still on its way, the reading lagged the
target, so "too soon, all the way up" moved it up again each second. At the start of every
watch, as the buffer filled to 250, the sound went to 365, then to the 400 bound, and took 6 s
to come back to 219. For those seconds it played about 8% slow, then about 6% fast, and up to
about 150 ms late. Now a second in which the sound was stretched or squeezed by more than 1%
(`MOVING_ABOVE`) is no reading. The sound then comes down from 250 to 217 without passing it,
and at a picture delay of 400 goes up once, to 387, and stays [measured, loopback]. Once there,
Chromium stretches about 0.5% now and then [measured, loopback]. A browser that does not give
the counters gets no reading, as one without the sound's level does, so it stays late rather
than overshoot. On a real network Chromium also stretches by itself; while it does so above 1%,
the sound holds where it is, never early, and no log line says so [inferred]. Both bounds now
hold every second, with a reading or without, so a picture moved to 400 takes the sound to 350
at once.

Through Cloudflare (`graeae-test` `81899207`, `.logs/sync-69-20261130T003559Z`, its
`steering.json`), the sound came down from 250 to 216 at the start of the watch without passing
it, and no second had sound filled in. Steering stretched at most 33 ms of a second, about 3%,
and most seconds nothing. The phases' medians against a file were +23..+36 at 250, −1..+12 at
100, 0..+13 at 400 and +7..+20 at 250 again. In the first phase the target wandered 211–242 in
steps of 5–8 ms [measured].

Late frames bend the reading. `jitterBufferDelay` counts from a frame's arrival, so the frames of
a scene cut that arrive late, the ones the delay is for, are held less, though they play on the
same schedule. In that second the picture's mean drops and the sound reads later than it is, so
it comes down half the error, and goes back up the next second. A cut of ten frames 200 ms late
at 60 fps reads about 33 ms too late, and moves the sound about 16 ms sooner for a second, never
past the bound [inferred: arithmetic; `sync-69.ts` shares a calm tab and has no late frames].
On a machine kept busy by 8 spinning processes, the loopback's frames came late in the same way: the
picture's reading fell by up to about 30 ms in a second while its frames were shown at most 9 ms later,
and the sound's target followed the reading [measured, Chromium 159, loopback;
[ticket 02](../../.scratch/flaky-sound-tests/issues/02-late-frames-move-the-sound.md)].

Through Cloudflare, with the picture's delay set live by `delay <ms>` (Chromium on Linux):

| Picture's delay | Sound target at the end | Watcher's sound after picture, median (p10) | Against a file (+13..+26) | Picture, sharer to watcher |
|---|---:|---:|---:|---:|
| 250 | 226 | +39 (+35) | +13..+26 | 244 ms |
| 100 | 59 | +34 (+28) | +8..+21 | 117 ms |
| 400 | 370 | +36 (+28) | +10..+23 | 417 ms |
| 250 | 211 | +20 (+16) | −6..+7 | 267 ms |

That is `graeae-test` `fda6593c`, `.logs/sync-69-20261129T232627Z`, four phases of 45 s. The run
before the four changes above (`cec8e452`, `…T231207Z`) gave +28, +30, +39 and +49 in the same
phases. The picture holds whichever delay it is given, and the sound follows it within a few
seconds. The sound's median comes level with a file's or up to 26 ms after it, never clearly
before it [measured].

Open: Windows. The statistics follow its device delay, whatever it is. What they cannot see,
the picture's capture, decoding and drawing against the sound's capture, is unmeasured there. If
it is more than 35 ms on Windows, the sound comes early by the difference. `sync-69.ts` on a
Windows sharer and watcher would settle it [unverified].

## Correction to `large-frames-chrome-159.md`

Its "A/V sync, settled" bullets say sync raises the sound "by at most 80 ms per step", so that a
400 ms step "leaves the sound ahead for about 5 s". That is wrong [source]:

- A move is half a filtered average that resets after each move. That is about 20 ms every 2 s at
  these sizes.
- The move is combined by max() with the target, so it does nothing until it climbs past it.
- Convergence takes 20–40 s and stops anywhere within ±30 ms.

Its advice to set equal targets on both receivers holds. But equal targets leave the natural
~100 ms lag (against the sharer's screen; about 50 against a file) in place [measured]. They do not "sit near the target" together.

## What would settle the open points

- **Sync on Windows**: `sync-69.ts` needs two desktops of one machine, so on Windows it needs
  porting, or the owner's flash-and-gunshot check on a Windows watcher. If what the statistics
  cannot see is more than `SOUND_AFTER_MS` there, the sound comes early by the difference.
