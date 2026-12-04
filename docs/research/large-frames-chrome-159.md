# What causes the freezes left on Chrome 159

Researched 2026-11-29 for `share-reliability/17`, from graeae `e5886bd`. The sources are Chromium
`refs/branch-heads/8154` (Chrome 159, head `dde125ae6a56`), the libwebrtc its DEPS pins (`a9a462f4232b`,
the head of webrtc `refs/branch-heads/8154`), libwebrtc `refs/branch-heads/8127` (Chrome 158, for the
receiver, which is the same apart from threading in `rtp_streams_synchronizer2.cc`), libvpx
`6f89cfbcc99f` (from DEPS), DirectX-Headers `07b94cba474b`, Gerrit, and the measured run
[`docs/evidence/windows-2026-11-28-3.md`](../evidence/windows-2026-11-28-3.md).
It builds on [`hardware-encoder-frame-spiral.md`](hardware-encoder-frame-spiral.md) and corrects one of its lines (below).

Link prefixes:

- **C159** = `https://chromium.googlesource.com/chromium/src/+/refs/branch-heads/8154/`
- **W159** = `https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/`
- **W158** = `https://webrtc.googlesource.com/src/+/refs/branch-heads/8127/`

Labels: **[source]** read in code at the pinned revision, **[doc]** stated in documentation or a bug,
**[measured]** from the evidence run's files, **[inferred]** reasoned from these and stated by none,
**[unverified]** an open gap.

## Answer

On Chrome 159 the loops are gone. The freezes that remain come from single scene-cut P frames of
200 to 500 KB. Chrome's D3D12 H.264 path has nothing that limits one frame's size. The pacer then
sends that frame at 1.1 times the bandwidth estimate, so it reaches the watcher 200 to 500 ms late.
The watcher's jitter buffer is about 37 ms and does not learn from such outliers, so the frame is
counted as a freeze. Of the three stages, only the first is a gap in Chrome: other real-time
encoders have the missing mechanism, Chrome's D3D12 path lacks it, and no bug or CL found upstream
targets it. The other two stages work as designed.

| # | Cause | Evidence | Page lever | Cost | Label |
|---|---|---|---|---|---|
| 1 | **The encoder has no per-frame size cap and no scene-cut handling.** Chrome chooses each frame's QP *before* encoding, from a model of past frames. It sends the driver one constant QP (CQP), with no max-frame-size flag, and never re-encodes. After a calm stretch QP has fallen toward the floor of 16, so the first frame of a cut comes out at whatever size that QP gives. | QP in the reading before a huge frame: median about 22, many at 16. Ordinary readings: median 32. 25 of 26 freezes follow a huge frame. B, at about half the bitrate, still makes 390 KB frames. | **None.** No bitrate, frame rate, `contentHint` or codec profile setting caps one H.264 frame. | — | source; QP link measured |
| 2 | **This is a missing mechanism, fixable in Chrome.** libvpx's real-time VP8 and VP9 detect a cut, then drop it or re-encode it at max Q. D3D12 has a `MaxFrameBitSize` that Chrome never sets. Open CL 8870320 adds dropping *after* the buffer overflows, which does not cap the spike. No bug or CL was found for the spike itself. | libvpx source, `d3d12video.idl`, Gerrit | **File a Chromium bug** with the event-log frame sizes. | Owner's time; a fix lands months later, if at all | source + inferred; "not filed" is unverified |
| 3 | **The pacer is behaving correctly.** It sends at 1.1 times the **bandwidth estimate**, with bursts of at most about 60 KB. A 400 KB frame at a 12 Mbps estimate takes about 270 ms. When the estimate dips to 5.5 Mbps, it takes about 580 ms. | goog_cc and pacer source. The measured drain of about 12 Mbps fits 1.1 times the estimate. | None that is safe. No page API sets the pacing factor or burst size. | — | source; the fit is inferred |
| 4 | **The watcher has no headroom.** A gap counts as a freeze when it is at least max(3 × mean, mean + 150 ms), about 167 ms at 60 fps. The jitter estimator clamps each delay sample to 3.5σ, so it never learns a 300 ms outlier. | Receiver source. Measured jitter buffer 37–39 ms; frame delay p99 221–241 ms, worst 370–519 ms. | **`jitterBufferTarget` on both the video and the audio receiver**, fixed at about 350–400 ms. | That much extra latency for every watcher | source; the size is inferred from measurements |

These levers are no-ops for the spike, from source. `maxBitrate`, `maxFramerate`,
`degradationPreference`, `priority`, `scaleResolutionDownBy`, `contentHint` "detail" and dropping to
baseline H.264 do not touch it. "detail" sets max QP 35 but keeps the floor of 16. B measured the
lower bitrate.

## Frame size: what bounds a frame on the D3D12 H.264 path [source]

- The delegate puts the driver in **CQP**. It builds `D3D12SoftwareRateController` with min QP 16
  (`kH264MinQuantizer`). Max QP is 35 (`kH264DesktopSWBRCMaxQuantizer`) for `kDisplay` and 51
  otherwise. See [C159 `d3d12_video_encode_h264_delegate.cc` 668–688](https://chromium.googlesource.com/chromium/src/+/refs/branch-heads/8154/media/gpu/windows/d3d12_video_encode_h264_delegate.cc#668)
  and [`mf_video_encoder_util.h` 114–119](https://chromium.googlesource.com/chromium/src/+/refs/branch-heads/8154/media/gpu/windows/mf_video_encoder_util.h#114).
- Each frame runs in this order: `ComputeQp`, then `SetCQP` with one QP for the whole frame, then
  encode, then `FinishFrame(payload_size)` after readback. See lines 541–558 and 870–874 of the same
  file. Intra refresh is `NONE` (line 789).
- The rate-control `Flags` are always 0 ([C159 `d3d12_video_encode_delegate.cc` 804–822](https://chromium.googlesource.com/chromium/src/+/refs/branch-heads/8154/media/gpu/windows/d3d12_video_encode_delegate.cc#804)),
  so the driver is never told a maximum frame size.
- D3D12 does have the means. `D3D12_VIDEO_ENCODER_RATE_CONTROL_FLAG_ENABLE_MAX_FRAME_SIZE` with
  `MaxFrameBitSize` exists in the CBR, VBR and QVBR configs but not in CQP. A driver advertises it
  with `..._SUPPORT_FLAG_RATE_CONTROL_MAX_FRAME_SIZE_AVAILABLE` (DirectX-Headers `d3d12video.idl`)
  [doc]. Whether NVIDIA's driver advertises it is [unverified].
- The software controller's HRD buffer is `max(bitrate/8, 40000)` bytes, one second of the bitrate
  ([C159 `d3d12_software_rate_controller.cc` 45–46](https://chromium.googlesource.com/chromium/src/+/refs/branch-heads/8154/media/gpu/windows/d3d12_software_rate_controller.cc#45)).
  The controller also sets `gop_max_duration` = Max, `fixed_delta_qp` = 0 and
  `ease_hrd_reduction` = false (lines 140–148). `HRDBuffer` only adds up frame bytes after they are
  made. Its 1.5× fullness cap applies only to desktop content ([`hrd_buffer.cc` 13–18](https://chromium.googlesource.com/chromium/src/+/refs/branch-heads/8154/media/gpu/hrd_buffer.cc#13)).
- [`H264RateController::EstimateInterFrameQP`](https://chromium.googlesource.com/chromium/src/+/refs/branch-heads/8154/media/gpu/h264_rate_controller.cc#385)
  takes a byte target from the buffer level and predicts QP from a size model fed by past frames.
  Its own comment says the estimate "can be inaccurate (scene change)". It uses max QP only once the
  buffer is already full. `ClipInterFrameQP` (line 786) lets QP fall by at most 1 a frame and rise
  by up to `max(last+3, (min+max)/2)`.
- **So nothing bounds a frame's bytes.** The controller cannot see a cut before it encodes one. A
  P frame after a cut comes out at whatever the current QP gives. At about 9 Mbps the buffer holds
  about 1.1 MB, so a 400 KB frame does not overflow it: no max QP and no drop follow, which matches
  the run [inferred].
- **Correction.** The previous research's [inferred] line, "bounded by the 1 s buffer and ±1 QP
  step", is wrong. The buffer bounds only the *target*, not the frame.
- **[measured]** In N's match windows, in `sharer-samples.jsonl`:
  - The QP of the reading just before each `hugeFrames` increment has a median of about 22, with
    many at 16.
  - Ordinary readings have a median of 32, and only 8–11% are at 22 or below.
  - So huge frames follow calm stretches where QP has sunk toward the floor.
  - Caveats: `hugeFrames` is relative (at least 2.5× the mean), and the readings are 250 ms apart.
- History:
  - CQP plus the software controller came in with `1dacd1ffcc` (2025-04-02, bug 40275246, whose
    motivation is per-frame QP control) [doc].
  - Nothing on `main` after `6c5ba76` changes the controller's handling of a cut.

### Upstream: missing, not broken

- **Precedent** [source]:
  - libvpx VP8: `vp8_drop_encodedframe_overshoot` (`vp8/encoder/ratectrl.c` 1489+, called from
    `onyx_if.c` 4017 under `rt_drop_recode_on_overshoot`) finds a cut from the prediction error,
    drops the frame and forces the next one to max Q.
  - libvpx VP9: real-time CBR detects a scene change before encoding and encodes it at max Q
    (`vp9_encodedframe_overshoot`, `vp9_ratectrl.c` 3253; `overshoot_detection_cbr_rt =
    FAST_DETECTION_MAXQ`, `vp9_speed_features.c` 645–651, 697–699).
  - Real-time encoders handle this case. Chrome's D3D12 H.264 path does not.
- **In flight** [doc]: [Gerrit 8870320](https://chromium-review.googlesource.com/c/chromium/src/+/8870320)
  (NEW, 2026-11-29), "Support encoder controlled frame dropping in D3D12 H.264", bug
  [583357778](https://issues.chromium.org/issues/583357778).
  - It makes the HRD 3× larger for non-camera sources.
  - For `kDisplay`, it drops a frame when the predicted size plus the error exceeds the room left.
  - It reports a trusted rate controller.
  - It predicts from the same model, so a cut the model does not foresee still comes out large. It
    turns an overflow into a drop instead of preventing the spike [inferred].
- **Not found**: no bug or CL about scene-change spikes, `MAX_FRAME_SIZE`, or re-encoding on
  overshoot (Gerrit queries). The issue tracker's search does not answer without sign-in, so
  whether a bug is filed is [unverified].
- **Fixable in Chrome, with very different scopes and acceptance odds** [source + inferred, updated 2026-12-03]:
  - **Single post-encode re-encode on overshoot (D3D12 H.264 only, ~80–150 LOC + tests; local addition, not an architecture change):** `D3D12VideoEncoderWrapper::Encode()` currently completes synchronously before `D3D12VideoEncodeH264Delegate::EncodeImpl()` commits the DPB (`reference_frame_manager_.ProcessMemoryManagementControlOperation`, line 589) or `svc_layers_->PostEncode(0)`. Checking `EncodedBitstreamWrittenBytesCount` right after encode and re-encoding once at a higher QP (computed in `H264RateController`, gated behind a `BASE_FEATURE` flag for `require_low_delay`) is a small addition. Trade-offs: adds one extra GPU encode on cuts (~5 ms on RTX 5070 Ti, higher on integrated GPUs), needs cross-vendor driver verification, and conflicts with future async-wait pipelining (WIP CL 7209735) and async `MFVEA`.
  - **Pre-encode scene-change detection into `H264RateController` (~300–800 LOC + GPU pass; moderate architecture change):** `H264RateController` never sees pixels and inputs live in GPU textures, so a lightweight GPU luma-diff / histogram pass plus plumbing into `H264RateController` is needed to work across `D3D12`, `MFVEA`, and `VA-API`.
  - **Hardware CBR/VBR with `MaxFrameBitSize` (~150–300 LOC plumbing; major behavioral change):** switching off CQP abandons `H264RateController` (temporal layers, desktop QP cap, `ReportsAverageQp()`, cross-vendor consistency) and depends on driver support, so upstream is very unlikely to adopt it.

  None of these is something a page can do.

### Follow-up check (2026-12-03, against Chromium `main` and Gerrit)

- **Content type correction (`kCamera`, not `kDisplay`)** [source + measured]: graeae sets `track.contentHint = "motion"` (`src/app/lib/media/browser.ts:113`), which Blink maps to `ContentHint::kFluid` (`media_stream_video_webrtc_sink.cc:57–58`) → WebRTC forces `options.is_screencast = false` (`pc/rtp_sender.cc:1659–1661`) → `VideoEncoderConfig::ContentType::kRealtimeVideo` (`webrtc_video_engine.cc:2404`) → `RTCVideoEncoder` passes **`ContentType::kCamera`** (max QP **51**, not 35) to D3D12 (`rtc_video_encoder.cc:2901–2907`). The `01-n`/`03-n`/`05-n` and `07-b`/`08-b` `sharer-samples.jsonl` confirm this: interval mean QP reached 44.7–48.6 in High and 51.0 in Baseline. The scene-cut spike itself happens in both `kCamera` and `kDisplay` (both share min QP 16, CQP, and no per-frame cap).
- **Emergent across Chromium's hardware SW-BRC stack, not D3D12 alone** [source]: `MFVEA` (`media_foundation_video_encode_accelerator_win.cc`) and `VA-API` (`h264_vaapi_video_encoder_delegate.cc`) use the same `H264RateController` over CQP, and `D3D12VideoEncodeAV1Delegate` / `MFVEA` VP9 & AV1 use `AV1RateControlRTC` / `VP9RateControlRTC` over CQP. None of Chromium's hardware SW-BRC encoders perform pre-encode pixel scene-cut detection or post-encode re-encoding — the libvpx overshoot recode cited above is in libvpx's full *software* VP8/VP9 encoders, not in its external `VP9RateControlRTC` wrapper.
- **Upstream status on 2026-12-03** [source + doc]:
  - `media/gpu/windows/d3d12_software_rate_controller.cc` on `main` is byte-for-byte identical to M159 (`8154`); no commits have landed since `6c5ba76982` (2026-11-11).
  - [CL 8870320](https://chromium-review.googlesource.com/c/chromium/src/+/8870320) ([crbug 583357778](https://issues.chromium.org/issues/583357778), component `Internals>Media>Video`) is still `NEW` with no review updates since 2026-11-29. Its patch confirms it drops pre-encode when `buffer_left == 0` (`kCamera`) or `pred_inter_frame_size > buffer_left` (`kDisplay`, with 3× HRD buffer), so it will not cap scene-cut spikes after calm stretches.
  - No other open CLs in Chromium (`media/gpu`, `media/gpu/windows`) or WebRTC target `MaxFrameBitSize`, overshoot recode, or scene-cut handling for `H264RateController` / D3D12.
- **Filing and acceptance outlook** [inferred]: the bug itself is valid, especially if framed around the broader WebRTC impact (at 2–4 Mbps, a 200–400 KB spike stalls the pacer for 0.5–1.5+ s), and belongs under `Internals>Media>Video`. On its own it is unlikely to be prioritized quickly by Chromium's team unless it visibly hits Cast, Meet, or Teams; a flag-gated single-recode CL (`require_low_delay`, QP logic in `H264RateController`) has a realistic path to landing if OWNERS sign off on the approach in the bug first.

## Pacing [source, W159]

- The pacing rate is `max(min_total_allocated_bitrate, loss_based_target)` × the factor. The factor
  is 2.5 before transport feedback and 1.1 after it ([W159 `goog_cc_network_control.cc` 55–58, 659–681](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/modules/congestion_controller/goog_cc/goog_cc_network_control.cc#659)).
  `kStrictPacingMultiplier` = 1.1. The `WebRTC-Video-Pacing` field trial can change the factor and
  the queue limit, which defaults to 2000 ms ([`video_send_stream_impl.cc` 98, 397–400](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/video/video_send_stream_impl.cc#397)).
- Burst: `send_burst_interval` is 40 ms, capped at 63 KB divided by the rate
  ([`network_types.h` 251](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/api/transport/network_types.h#251),
  [`pacing_controller.h` 89](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/modules/pacing/pacing_controller.h#89),
  `pacing_controller.cc` 375–378). `MaybeUpdateMediaRateDueToLongQueue` raises the rate only as the
  queue nears 2 s (706–727).
- Audio is not paced unless `WebRTC-Pacer-BlockAudio` is on (line 66), so the share's sound is not
  held behind a big frame.
- The rate follows the **bandwidth estimate**, graeae's `estimate`, not the encoder's target. N's
  measured drain (median about 12 Mbps, range 6.6–20) fits 1.1 × the estimate (mean 10.6–12,
  troughs about 5.5). N has about 47 falls of more than 15% in 2 s per match [measured; the fit is
  inferred].
- Sending 400 KB in under 150 ms needs about 21 Mbps [inferred]. Which Finch trials the run's Chrome
  had is [unverified]: `chrome://version` variations were not recorded.
- Page levers: none sets the factor or the burst. `x-google-min-bitrate` would raise the estimate's
  floor and the encoder's target together, which is risky on a weak uplink.

## Watcher: how a freeze is counted, and the delay that would hide it [source]

- **Freeze**: an inter-frame delay of at least `max(3 × avg, avg + 150 ms)`, averaged over 30 frames
  ([W159 `video_quality_observer2.cc` 169–177](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/video/video_quality_observer2.cc#169)).
  At 60 fps that is about 167 ms.
- **Jitter estimator** ([W159 `video/timing/jitter_estimator.cc`](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/video/timing/jitter_estimator.cc#236)):
  - The estimate is slope × (max − mean frame size) + noise. The max frame size decays by `kPsi`
    0.9999 a frame.
  - Each frame-delay sample is clamped to ±3.5σ (`kNumStdDevDelayClamp`) before the Kalman update.
  - So a rare 300 ms delay never enters the estimate. Measured mean jitter buffer: 37–39 ms.
    Leaving it to Chrome's own estimate does not work [source + measured].
- **`jitterBufferTarget`**:
  - Blink accepts 0–4000 ms and calls `SetJitterBufferMinimumDelay`
    ([C159 `rtc_rtp_receiver.cc` 155–169](https://chromium.googlesource.com/chromium/src/+/refs/branch-heads/8154/third_party/blink/renderer/modules/peerconnection/rtc_rtp_receiver.cc#155)).
  - Video sets `SetBaseMinimumPlayoutDelayMs` (`pc/video_rtp_receiver.cc` 251–259). The minimum
    delay is then max(frame min, base min, sync min) ([W159 `video_receive_stream2.cc` 1223+](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/video/video_receive_stream2.cc#1223)).
  - Audio sets NetEq's base minimum (`pc/audio_rtp_receiver.cc` 331–339).
- **A/V sync, settled**:
  - Setting the target on the video receiver alone does **not** delay the audio directly.
    `RtpStreamsSynchronizer` runs once every 1000 ms. Through `StreamSynchronization::ComputeDelays`
    it raises the audio's minimum delay to match a delayed video, by at most 80 ms per step
    (`kMaxChangeMs`) and only past a 30 ms difference
    ([W159 `stream_synchronization.cc` 22–26](https://webrtc.googlesource.com/src/+/refs/branch-heads/8154/video/stream_synchronization.cc#22)).
    So a 400 ms step leaves the sound ahead for about 5 s.
  - It does this only when the audio and video share a sync group, which is the first msid stream
    id in the media server's offer (`webrtc_video_engine.cc` 3206, `Call::ConfigureSync`). graeae's
    own `new MediaStream(tracks)` in `pull()` plays no part. Whether Cloudflare's offer groups them
    is [unverified].
  - **Set the same `jitterBufferTarget` on both receivers.** Each side then sits near the target,
    with or without a sync group, and no catch-up period follows [inferred].
- **Size of the delay** [inferred from measured per-frame delays in N]:
  - About 350–400 ms of target removes the counted freezes (p99 221–241 ms, with the 167 ms
    threshold on top of the normal gap).
  - About 520–550 ms would also hide the worst frame (519 ms), which is over the owner's 0.5 s.
  - So below 0.5 s, the worst cut of a match may still hitch, shorter than today.
- **Fixed, adaptive or Chrome's estimate**:
  - Chrome's estimate cannot anticipate an outlier, as shown above.
  - Fixed is the simplest choice. Find the smallest value by replaying N's per-frame arrival times
    against candidate targets (below).
  - Adaptive is possible: start low, raise the target after the watcher's own `freezeCount`
    increments, and decay it over minutes. Each change stretches both streams, and NetEq
    time-stretches the sound; how audible that is on game audio is [unverified]. It saves latency
    only on calm shares.
- The sender-side playout-delay RTP extension has no page API (one line, for completeness).

## Firefox, briefly

- **As watcher**: Firefox's receive path is libwebrtc's, with the same freeze rule, jitter estimator
 , so it would hitch on the same frames [inferred, from shared source;
  Firefox's libwebrtc revision not checked]. `jitterBufferTarget` is supported since Firefox 115
  (MDN browser-compat-data) [doc].
- **As sharer**: graeae gives Firefox VP9 or VP8 in libvpx software at 1080p30 and 6 Mbps. libvpx
  has the cut handling that Chrome's D3D12 H.264 lacks, but whether Firefox's settings enable it on
  a game is [unverified]. Firefox's pacer is libwebrtc's, so any big frame still drains at 1.1 × the
  estimate [inferred].

## What would settle the open points

1. **(existing data)** Replay N's per-frame arrival times (from the event logs and
   `watcher-samples.jsonl` in `01-n`, `03-n` and `05-n`) against a playout target of 0–550 ms. Count
   the gaps that are still at least 167 ms. This gives the smallest target that removes the counted
   freezes.
2. **(existing data)** For each frame over 150 KB in the event logs, compare its send time with
   1.1 × the estimate at that moment, and pair it with the QP of the nearest sharer sample. This
   confirms or breaks rows 1 and 3 frame by frame rather than in aggregate.
3. **(one Windows run)** Have the watcher log the media server's offer SDP (its `a=msid` lines). Set
   `jitterBufferTarget` to the value from check 1 on both receivers. Record the video `freezeCount`,
   the audio `jitterBufferMinimumDelay`, the video `jitterBufferMinimumDelay`, and a clap-test by eye
   for sync. Note `chrome://version`'s variations.
4. **(no run)** File the Chromium bug against D3D12 H.264 with 2's per-frame numbers. Whether one
   already exists is unknown.
