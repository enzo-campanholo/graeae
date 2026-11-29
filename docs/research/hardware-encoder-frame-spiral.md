# Why Chrome's D3D12 H.264 encoder spirals into huge frames and frame drops

Researched 2026-11-28 for `share-reliability/17` (a watcher freezes on a real game), from graeae
`5bf78d4`. The sources are Chromium `refs/branch-heads/8127` (Chrome 158, the build measured:
158.0.8127.89), `refs/branch-heads/8154` (Chrome 159, stable on Windows since 2026-11-24 as
159.0.8154.33/.34, from [chromiumdash](https://chromiumdash.appspot.com/fetch_releases?channel=Stable&platform=Windows&num=6))
and `main`, libwebrtc `refs/branch-heads/8127`, the Chromium issue tracker and Gerrit.

Link prefixes:

- **C158** = `https://chromium.googlesource.com/chromium/src/+/refs/branch-heads/8127/`
- **C159** = `https://chromium.googlesource.com/chromium/src/+/refs/branch-heads/8154/`
- **W** = `https://webrtc.googlesource.com/src/+/refs/branch-heads/8127/`

Labels: **[source]** is read in the code at the branch named; **[doc]** is stated in a commit
message, bug or documentation; **[owner measurement]** is the owner's Windows run described in the
ticket; **[inferred]** is reasoned from the sources but stated by none of them; **[unverified]** is
a gap that a Windows run must close.

## Summary

| Question | Answer | Label |
|---|---|---|
| 1. Who drops frames before encoding | libwebrtc's `FrameDropper` (a leaky bucket of 0.5 s of the target rate). It runs because Chrome's hardware wrapper reports `has_trusted_rate_controller = false`, and the D3D12 encoder never changes that. After a 600–800 KB frame at a 3–4 Mbps target it keeps about one frame in many for 1–2 s. The congestion-window pushback (on by default) drops at most every second frame, so it cannot explain 60 → 2 fps. | source; the split between the two is inferred |
| 2. Why a QP 16, 700 KB frame at a 3 Mbps target | In Chrome 158, `D3D12VideoEncodeAccelerator` does not use the driver's CBR. It runs Chrome's software `H264RateController` and sends the driver a constant QP for each frame. The H.264 delegate **throws that controller away and builds a new one every time the integer frame rate in `SetRates` changes**. A new controller's model predicts about 6 KB for a 1080p frame at QP 16, so the first frame after a reset gets the minimum QP, **16** (`kH264MinQuantizer`), and comes out at hundreds of KB. The 40 KB HRD buffer then overflows and the controller goes to QP 51 until it drains (the "QP ~50, then ~33" recovery). A gap between frames does not raise the budget: the controller's clock moves 1/fps per encoded frame, not by real time. | source (the arithmetic is inferred) |
| 3. Known bug | **Fixed in Chrome 159.** Chromium commit [`6c5ba76`](https://chromium-review.googlesource.com/c/chromium/src/+/8633916), bug [572902679](https://issues.chromium.org/issues/572902679) (Fixed), merged to M159 ([Gerrit 8827392](https://chromium-review.googlesource.com/c/chromium/src/+/8827392), 2026-11-17, before 159.0.8154.13): the controller is updated in place on a frame-rate change, follows real frame timestamps, holds 1 s of bitrate (not 40 KB), and caps QP at 35 for display content. | doc, source |
| 4. Why a busy GPU makes it worse | Capture on Windows already arrives in uneven gaps. With the GPU at 93–98% they are likely more uneven, so libwebrtc's ~3 s input-rate figure crosses an integer more often, and each crossing resets the controller. Encode time (5 ms) is not the cause. | inferred |
| 5. What the page can do | **Best: Chrome 159**, which friends get by updating; the page can check the version and ask. On 158, only software H.264 (offer `42e01f` alone) or VP8 avoids the D3D12 controller, at a large CPU cost. `contentHint` "detail" may avoid the resets (constant frame rate in zero-hertz mode), but it has costs and is unproven. `maxFramerate`, `applyConstraints({frameRate})`, `degradationPreference`, `priority` and `scaleResolutionDownBy` do not reach the trigger. | source plus inferred |

## 1. Who drops the frames

### The frame dropper is on for every Chrome hardware encoder

- `VideoStreamEncoder::MaybeEncodeVideoFrame` enables the dropper "iff frame dropping is not
  force-disabled, and rate controller is not trusted":
  `frame_dropping_enabled = !force_disable_frame_dropper_ && !encoder_info_.has_trusted_rate_controller`.
  A drop is counted as `DropReason::kMediaOptimization`
  ([W `video/video_stream_encoder.cc` 1990–2008](https://webrtc.googlesource.com/src/+/refs/branch-heads/8127/video/video_stream_encoder.cc#1990)) [source].
- It is force-disabled only by the `WebRTC-FrameDropper` field trial or for "screensharing with
  layers" (more than one temporal layer and `VideoCodecMode::kScreensharing`) (lines 1430–1435) [source].
- Blink's `RTCVideoEncoder` copies `has_trusted_rate_controller` from the media encoder's info
  ([C158 `rtc_video_encoder.cc` 3101](https://chromium.googlesource.com/chromium/src/+/refs/branch-heads/8127/third_party/blink/renderer/platform/peerconnection/rtc_video_encoder.cc#3101)).
  Before that it sets `has_trusted_rate_controller = false`, `is_hardware_accelerated = true` and
  `is_qp_trusted = true` (2594–2596) [source].
- `media::VideoEncoderInfo` defaults to `has_trusted_rate_controller = false`
  ([C158 `media/video/video_encoder_info.h` 73](https://chromium.googlesource.com/chromium/src/+/refs/branch-heads/8127/media/video/video_encoder_info.h#73)).
  `D3D12VideoEncodeAccelerator` sets the fps allocation, `reports_average_qp`, alignment and
  reference-buffer fields, and never sets it
  ([C158 `d3d12_video_encode_accelerator.cc` 736–761](https://chromium.googlesource.com/chromium/src/+/refs/branch-heads/8127/media/gpu/windows/d3d12_video_encode_accelerator.cc#736)) [source].

### How the dropper reacts to one huge frame

All from [W `modules/video_coding/utility/frame_dropper.cc`](https://webrtc.googlesource.com/src/+/refs/branch-heads/8127/modules/video_coding/utility/frame_dropper.cc) [source]:

- The bucket's level is `accumulator_max_ = target_kbps × 0.5 s` (`kLeakyBucketSizeSeconds`). Its
  fill is capped at 3 s of the target (`kAccumulatorCapBufferSizeSecs`).
- Each input frame leaks `target / input_fps`. Each encoded frame adds its size. A delta frame
  more than 3× the average delta frame is spread over `max(0.5 × fps, 5)` frames, about 30 at
  60 fps.
- While the bucket is above its level, `drop_ratio_` moves toward 1 (filter 0.9, or 0.8 above
  1.3× the level). `DropFrame` then drops `limit = 1/(1 − ratio) − 1` frames for each kept one,
  bounded by `incoming_frame_rate × 4 s`.
- **Worked example** [inferred]: target 3.5 Mbps gives a level of 1,750 kbit. A 700 KB frame is
  5,600 kbit, which leaks out in about 1.6 s at 3.5 Mbps. For about 1–1.5 s the bucket is above
  its level and the dropper keeps one frame in many. That fits "60/s captured, ~2/s encoded" and
  gaps of ~450 ms.

### The other drop paths, and why they are not the main one

- **Congestion-window pushback** is on by default: `QueueSize:350,MinBitrate:30000,DropFrame:true`
  ([W `rtc_base/experiments/rate_control_settings.cc` 32–33, 69–73](https://webrtc.googlesource.com/src/+/refs/branch-heads/8127/rtc_base/experiments/rate_control_settings.cc#32)).
  - The window is `target × (min RTT + 350 ms)`
    ([W `goog_cc_network_control.cc` 389–406](https://webrtc.googlesource.com/src/+/refs/branch-heads/8127/modules/congestion_controller/goog_cc/goog_cc_network_control.cc#389)),
    filled by bytes in flight. Pacer bytes count only under `WebRTC-AddPacingToCongestionWindowPushback`
    ([W `congestion_window_pushback_controller.cc`](https://webrtc.googlesource.com/src/+/refs/branch-heads/8127/modules/congestion_controller/goog_cc/congestion_window_pushback_controller.cc)).
  - Its drop is "at maximum … 1/2 frames" (`cwnd_frame_drop_interval_ ≥ 2`,
    [video_stream_encoder.cc 2443–2461](https://webrtc.googlesource.com/src/+/refs/branch-heads/8127/video/video_stream_encoder.cc#2443)) [source].
  - At a 1–7 ms RTT, bytes in flight stay far below a ~150 KB window, because a big frame waits
    in the pacer, not on the wire [inferred]. So it is not this path.
- **`EncoderPaused`**: the encoder target is zero only when the network is down or the caller
  pauses (lines 1681–1689) [source]. Not this either.
- **`DropDueToSize`**: this applies only to the first frames ("initial frame drop") [source]. Not this.
- **`queue_overload`**: a newer frame is already waiting on the encoder queue (`kEncoderQueue`,
  lines 1637–1661) [source]. With 5 ms encodes it is unlikely [inferred].
- **How long a huge frame takes to leave the pacer**: the pacing rate is 1.1× the target once
  transport feedback has arrived
  ([goog_cc_network_control.cc 55–58, 660–667](https://webrtc.googlesource.com/src/+/refs/branch-heads/8127/modules/congestion_controller/goog_cc/goog_cc_network_control.cc#55)).
  5,600 kbit at 1.1 × 5 Mbps takes about 1 s, which fits the measured 400–900 ms [inferred].

## 2. Why the hardware encoder makes a QP 16 frame

### Chrome 158: a software controller, rebuilt on every frame-rate change

- **Chrome picks D3D12 first.** `kD3D12VideoEncodeAccelerator` is enabled by default
  ([C158 `media/base/media_switches.cc` 1627](https://chromium.googlesource.com/chromium/src/+/refs/branch-heads/8127/media/base/media_switches.cc#1627)),
  and the factory tries D3D12 before Media Foundation
  ([C158 `gpu_video_encode_accelerator_factory.cc` 201–203](https://chromium.googlesource.com/chromium/src/+/refs/branch-heads/8127/media/gpu/gpu_video_encode_accelerator_factory.cc#201)).
  That matches `encoderImplementation` "D3D12VideoEncodeAccelerator" [source, owner measurement].
- **No driver rate control.** `RTCVideoEncoder` configures `Bitrate::ConstantBitrate`
  ([rtc_video_encoder.cc 2933](https://chromium.googlesource.com/chromium/src/+/refs/branch-heads/8127/third_party/blink/renderer/platform/peerconnection/rtc_video_encoder.cc#2933)).
  For constant or variable bitrate, with no more than 2 temporal layers, the H.264 delegate
  switches the driver to **CQP** and creates a software `H264RateController` with
  `hrd_buffer_size = 40000` bytes, `min_qp = kH264MinQuantizer` (16) and
  `max_qp = kH264MaxQuantizer` (51)
  ([C158 `d3d12_video_encode_h264_delegate.cc` 670–709](https://chromium.googlesource.com/chromium/src/+/refs/branch-heads/8127/media/gpu/windows/d3d12_video_encode_h264_delegate.cc#670);
  constants in [`mf_video_encoder_util.h` 114–119](https://chromium.googlesource.com/chromium/src/+/refs/branch-heads/8127/media/gpu/windows/mf_video_encoder_util.h#114)).
  Each frame's QP comes from that controller (lines 534–560) [source].
  - There is no Chrome feature for it on D3D12. `kMediaFoundationUseSoftwareRateCtrl` (on by
    default) applies only to the Media Foundation encoder [source].
  - Because of the CQP path, the driver's CBR/VBR fields (`TargetBitRate`, no VBV or QP-range
    flags) in [`d3d12_video_encode_delegate.cc` 704–780](https://chromium.googlesource.com/chromium/src/+/refs/branch-heads/8127/media/gpu/windows/d3d12_video_encode_delegate.cc#704)
    are not used for H.264 here [source].
- **The reset.** `UpdateRateControl`, called on every `SetRates`, does this: "if (framerate !=
  rate_controller_settings_.frame_rate_max) { // Frame rate has changed, resetting the rate
  controller … software_rate_controller_.emplace(...)". Otherwise it only updates the buffer's
  bitrate (lines 293–347) [source].
  - `RTCVideoEncoder` passes `round(framerate_fps)`
    ([rtc_video_encoder.cc 1383–1384, 1418](https://chromium.googlesource.com/chromium/src/+/refs/branch-heads/8127/third_party/blink/renderer/platform/peerconnection/rtc_video_encoder.cc#1383)) [source].
  - libwebrtc's `framerate_fps` is `GetInputFramerateFps()`. It is called on every bandwidth
    update and at least once a second (`kParameterUpdateIntervalMs = 1000`)
    ([video_stream_encoder.cc 1923–1940, 2507](https://webrtc.googlesource.com/src/+/refs/branch-heads/8127/video/video_stream_encoder.cc#1923)) [source].
  - Outside zero-hertz mode, that is a `RateStatistics` count of frames arriving over
    `kFrameRateAveragingWindowSizeMs = (1000/30)×90` ≈ 2.97 s
    ([W `video/frame_cadence_adapter.cc` 83–101](https://webrtc.googlesource.com/src/+/refs/branch-heads/8127/video/frame_cadence_adapter.cc#83);
    `frame_cadence_adapter.h` 39) [source].
  - So **whenever the measured input rate moves between, say, 59 and 60, the controller starts
    from nothing** [inferred from the three].
- **What a new controller picks** [arithmetic from source; inferred]:
  - In `Layer`, `long_term_qp_`, `last_frame_qp_` and `curr_frame_qp_` start at 0
    ([`h264_rate_controller.h` 244–266](https://chromium.googlesource.com/chromium/src/+/refs/branch-heads/8127/media/gpu/h264_rate_controller.h#244)).
    The size model starts at `kInitQPSize = 100000`, plus a correction of 0.3 × the frame budget
    ([`h264_rate_controller.cc` 30, 138–160, 253–262](https://chromium.googlesource.com/chromium/src/+/refs/branch-heads/8127/media/gpu/h264_rate_controller.cc#138);
    [`frame_size_estimator.cc`](https://chromium.googlesource.com/chromium/src/+/refs/branch-heads/8127/media/gpu/frame_size_estimator.cc)).
  - At 3.5 Mbps and 60 fps the budget is 7,292 bytes. The new HRD buffer is empty, so undershoot
    prevention raises the target to the full budget.
  - `InverseEstimate(7292, qp_prev = 0)` = QStep2QP(√(0.625 × 100000 / 5104)) ≈ **QP 15**.
  - `ClipInterFrameQP` does not limit the change when `last_frame_qp() == 0`, and then the layer
    clamp lifts it to **16**.
  - The model expects about 6 KB at QP 16. A 1080p game frame at QP 16 is hundreds of KB.
  - This is a P frame (no key frame is asked for), which matches "most huge frames are not key frames".
- **The recovery.** The 700 KB frame lands in a 40 KB HRD buffer.
  - For camera content (which "motion" gives) the buffer's fullness is not capped; the 1.5× cap
    is only for `kDisplay`
    ([`hrd_buffer.cc`](https://chromium.googlesource.com/chromium/src/+/refs/branch-heads/8127/media/gpu/hrd_buffer.cc)).
  - With the buffer full, `EstimateInterFrameQP` uses `max_qp` (51), and `ClipInterFrameQP`
    raises the minimum by 2 per frame and widens the range while frames overshoot
    (`h264_rate_controller.cc` 431–436, 820–851) [source].
  - It drains at the target rate per *synthetic* frame interval (next point), so about 90 encoded
    frames at 3.5 Mbps. That fits "QP ~50, then back to ~33" [inferred].
  - Without a reset, QP can fall by only 1 per frame (2 below 3 fps):
    `min_qp = last_frame_qp − 1` (lines 770–781) [source].
  - **So a jump from ~33 to 16 in one frame can only follow a reset** [inferred].
- **Timestamps.** The 158 delegate advances `rate_controller_timestamp_` by
  `1 s / frame_rate` after each encoded frame ("The next frame should be decoded at
  (1 / frame_rate) seconds later", lines 893–908) [source].
  - The controller is told a fixed frame rate, not real timestamps.
  - A 450 ms gap looks like one frame interval, so **the gap does not inflate the next frame's
    budget** in 158. The QP 16 comes from the reset, not the gap [inferred].

### Chrome 159: fixed

From [C159 `d3d12_software_rate_controller.cc`](https://chromium.googlesource.com/chromium/src/+/refs/branch-heads/8154/media/gpu/windows/d3d12_software_rate_controller.cc)
(identical on `main`) and
[C159 `d3d12_video_encode_h264_delegate.cc`](https://chromium.googlesource.com/chromium/src/+/refs/branch-heads/8154/media/gpu/windows/d3d12_video_encode_h264_delegate.cc) [source]:

- `UpdateRateControl` updates the layer settings and calls `SetBufferParameters` **in place**.
  Nothing recreates the controller on a frame-rate change.
- The HRD buffer is `max(bitrate/8, 40000)` bytes, which is 1 s of the target.
- `ComputeQp(metadata_.timestamp, …)` maps **real frame timestamps** to a monotonic timeline.
  Repeated or slightly older timestamps step one nominal frame; forward steps are capped at 5 min.
  - So in 159 a gap does drain the buffer and allows a bigger next frame.
  - That frame is bounded by the 1 s buffer and by the ±1 QP step [inferred].
- For `kDisplay` content, the maximum QP is `kH264DesktopSWBRCMaxQuantizer` (35); otherwise 51.
  The minimum stays 16. `gop_max_duration` is unbounded and `fixed_delta_qp = 0`.

## 3. Known bugs

- **[572902679](https://issues.chromium.org/issues/572902679)**, "Cast sender bitrate capped at
  ~2 Mbps with motion tuning…": status **Fixed**, labels `Merged-8154`, `Merged-159`.
  - The fix, commit `6c5ba76982b1` ("media/gpu/windows: Fix D3D12 H.264/H.265 software BRC for
    screen content", main@{#1741400}, 2026-11-11), lists the three faults [doc]:
    1. "The HRD buffer was fixed at 40000 bytes, which is 32 ms at 10 Mbps. One 1080p key frame
       or scroll frame overflows it, and the rate controller then pushes the following frames to
       max QP."
    2. Max QP 51 for display content.
    3. "The rate controller timestamp advanced by 1/framerate per frame instead of following the
       frame timestamps."
  - It also says it will "update HRD buffer parameters in place on frame rate changes instead of
    recreating the rate controller" [doc].
  - Merged to M159 as [Gerrit 8827392](https://chromium-review.googlesource.com/c/chromium/src/+/8827392)
    on 2026-11-17, so it is in 159.0.8154.13 beta (2026-11-18) and later, including stable
    159.0.8154.33/.34 [inferred from dates; the exact first build is unverified].
  - The bug was filed about static tab casting, not games. Its fix covers the reset that the
    loop needs [inferred].
- **[361446239](https://issues.chromium.org/issues/361446239)**, "Investigate frame-drop by
  dynamic bitrate-framerate change in H264 SW bitrate controller": Fixed. It is about the VA-API
  use of the same controller family dropping 10 frames in a row after `UpdateRates` [doc]. It shows
  the controller was known to misbehave on rate changes. It is not the D3D12 path.
- **[40695617](https://issues.chromium.org/issues/40695617)**, "WebRTC framesSent plummets…": an
  M84 report, now Fixed. "The input frame rate stays stable but the frames sent plummets and the
  huge frames sent increase rapidly", with hardware H.264 [doc]. Same symptoms, different code
  (the Media Foundation and CBP era).
- No WebRTC or Chromium bug was found that names D3D12 with game screen-share freezes or QP
  collapse. The search was not exhaustive (the issue tracker's search does not answer
  [unverified]).

## 4. Why a busy GPU makes it worse

- The trigger is the integer `GetInputFramerateFps()` changing (section 2).
- Capture on Windows already comes in uneven gaps: WGC hands over frames only on display
  refreshes, graeae asks for 120 fps so that 60 get through, and the polling leaves gaps of
  ~17 and ~35 ms (`docs/research/capture-rate-and-hardware-encode.md` §1.4).
- A ~2.97 s count near 59.5 or 60.5 crosses an integer often [inferred].
- At 93–98% GPU, WGC and the compositor may miss more refreshes [inferred, not measured]:
  - each miss moves the count
  - more crossings mean more resets, and each reset can start a loop
- The capped game (GPU ~51%) gives steadier capture, so fewer crossings. That fits loops of 0–1.3 s
  against 5–21 s [inferred].
- Encode time (~5 ms either way) argues against encoder queueing as the cause [owner measurement].
- Not ruled out: the GPU delaying the D3D12 readback, which would show up in `totalEncodeTime`
  (it does not), and capture timestamps bunching [unverified].

## 5. What a page can change (stock Chrome, no flags)

Ranked by how realistic each option is.

| # | Change | What the source says it does to this loop | Cost | Verdict |
|---|---|---|---|---|
| 1 | **Chrome 159.** Check `navigator.userAgentData` / UA major ≥ 159 and ask 158 sharers to update. | Removes the reset, the 40 KB buffer and the synthetic clock (section 2) [source]. | None for graeae beyond a check and a message. | **Do this first.** Confirm with one run (section 6). |
| 2 | **Software H.264**: offer only `42e01f` (packetization-mode 1) | Blink's hardware list has no `42e0xx` while `PlatformH264CbpEncoding` is off (`codec-at-12-mbps.md` §1), so libwebrtc's OpenH264 encodes it. The owner saw this happen (ticket 17). OpenH264 has its own rate control and drops frames itself [source, owner measurement; how it handles a game is unverified]. | OpenH264 at 1080p60 and 12 Mbps on the CPU while a game runs; lower efficiency than hardware. | 158-only fallback, if 159 cannot be required. |
| 3 | **VP8** (libvpx, software) | Avoids D3D12. libvpx VP8 is a trusted rate controller only under the `trust_vp8` field trial ([rate_control_settings.cc](https://webrtc.googlesource.com/src/+/refs/branch-heads/8127/rtc_base/experiments/rate_control_settings.cc)) [source]. | Same CPU concern, and VP8 is weaker at 12 Mbps. | Worse than 2. |
| 4 | `contentHint` "detail" / "text" (or none: a display track is a screencast by default) | `is_screencast` → `ContentType::kScreen` ([W `pc/rtp_sender.cc` 1646–1660](https://webrtc.googlesource.com/src/+/refs/branch-heads/8127/pc/rtp_sender.cc#1646); [`webrtc_video_engine.cc` 2403–2410](https://webrtc.googlesource.com/src/+/refs/branch-heads/8127/media/engine/webrtc_video_engine.cc#2403)). That gives zero-hertz mode when the source's min fps is 0 and its max is above 0. There `GetInputFrameRateFps()` returns the **constant `max_fps_`** ([frame_cadence_adapter.cc 534–537, 1009–1022](https://webrtc.googlesource.com/src/+/refs/branch-heads/8127/video/frame_cadence_adapter.cc#534)), so the 158 reset would stop. The VEA also gets `kDisplay` ([rtc_video_encoder.cc 2895–2901](https://chromium.googlesource.com/chromium/src/+/refs/branch-heads/8127/third_party/blink/renderer/platform/peerconnection/rtc_video_encoder.cc#2895)), which caps the HRD fullness at 1.5×. | `max_fps_` is the track's max `frameRate`, which graeae sets to 120. The 158 controller would then budget each frame at bitrate/120 on a clock that moves 1/120 per frame, so it uses about half of 12 Mbps at 60 fps [inferred]. On 159, `kDisplay` caps QP at 35, so heavy motion overshoots into frame drops. It also brings back periodic ALR probing (`upload-estimate.md`). Whether Chrome's display source reports min fps 0 is [unverified]. | Test only, on 158. Not worth it once 159 is out. |
| 5 | Pace frames to exactly 60 with `MediaStreamTrackProcessor` → `VideoTrackGenerator` | A steady 60 keeps the 2.97 s count at 60 [inferred]. | A copy per frame, extra latency, more code and GC churn in the sharer's tab; the generator track is not a screencast. | No. |
| 6 | `x-google-max-bitrate` (and `x-google-min-bitrate`) in the answer | Does not touch the reset. A higher target drains a huge frame from the pacer faster and lets the frame dropper leak faster, so loops get shorter [inferred from section 1]. `upload-estimate.md` already recommends the max for probing. | See `upload-estimate.md` (min-bitrate is risky on weak uploads). | Mitigation only. |
| 7 | `maxFramerate` 30, `applyConstraints({frameRate: 60})` | The input rate is still a jittery measurement, so integer crossings and resets remain [inferred]. A 60 cap gives ~57.8 fps (capture research). | Lower frame rate. | No. |
| 8 | `degradationPreference` "balanced" / "maintain-framerate", `scaleResolutionDownBy` | The frame dropper and the reset do not depend on them [source]. A resolution change reconfigures the encoder; tickets 09 and 11 saw shares fall to software at small sizes. | Known regressions. | No. |
| 9 | `scalabilityMode` "L1T2" | Disables the frame dropper only for screensharing with layers (section 1) [source]. Needs `contentHint` "detail". The controller then runs with 2 layers, and D3D12 L1T2 support and Cloudflare forwarding are [unverified]. | Unknown. | No, not without its own investigation. |
| 10 | `priority` / `networkPriority` | They set DSCP and the bitrate share between senders; neither reaches the encoder's rate control or the dropper [inferred]. | — | No effect. |

## 6. How a later Windows run can confirm it

Run the same uncapped CS2 match twice on the RTX 5070 Ti, once in Chrome 158.0.8127.x and once in
159.0.8154.33 or later, with the same 250 ms getStats sampling and event log.

- **For the mechanism on 158**: each huge frame should be the first frame after an integer change
  of the input rate.
  - From `media-source.frames`, compute the trailing-2.97 s count, which is libwebrtc's input fps,
    and round it.
  - In `outbound-rtp`, a reading where `qpSum/framesEncoded` falls to about 16 should come right
    after that number changes. `hugeFramesSent` should rise in the same reading, with
    `keyFramesEncoded` flat.
  - The event log's outgoing RTP should show one frame (one RTP timestamp, marker bit) of
    600–800 KB after the gap.
  - The readings after should show QP near 51 that falls by 1–2 per frame.
  - `framesEncoded` should fall against `media-source.frames` while `targetBitrate` stays at 3–4
    Mbps, and `totalPacketSendDelay/packetsSent` should rise.
- **For the fix on 159**:
  - QP never falls more than about 2 between readings
  - `hugeFramesSent` near the capped run's figure or lower
  - loop seconds near 0
  - watchers' `freezeCount` and `totalFreezesDuration` down to the capped run's 1.4–2.6% or less
- **For a 158 fallback**, if 159 cannot be required: run option 2 (`42e01f` alone) and read
  `encoderImplementation` (expect "OpenH264"), the CPU load, `framesPerSecond` and freezes. If that
  is not worth it, run option 4 and check `framesEncoded` against the bitrate sent (for the half
  budget at a 120 fps track).

## Recommendation for graeae

1. **Treat Chrome 159 as the fix.**
   - Before changing any encoder setting, run the section 6 A/B to confirm the loop is gone on
     159.0.8154.33 or later.
   - If it is, have the sharer's page read the Chrome major version. On 158 or older on Windows,
     log it (`capture.track` or a new `encoder` field) and ask the sharer to update Chrome.
   - Keep the current hardware H.264 settings, `contentHint` "motion" and "maintain-resolution".
2. **Add `x-google-max-bitrate`** as `upload-estimate.md` recommends. It also shortens any loop
   that is left [inferred].
3. **Only if friends cannot update**: offer `42e01f` alone on Windows Chrome 158 to force
   OpenH264, after a run shows the sharer's CPU and the game can carry it. Do not switch
   `contentHint` for this reason.
4. On 159, watch `hugeFramesSent` and the QP readings already in the logs (ticket 19's fields). The
   new 1 s buffer and real timestamps let a frame after a gap be large by design [inferred]. If
   freezes remain, the next suspect is the frame dropper reacting to those frames (section 1).

## Unverified

- That the 158 resets line up with integer changes of the input rate in the owner's run (section 6
  tests it).
- That the 159 fix ends the loop on a game, and which 159 build first holds the merge.
- Whether Chrome's display-capture source reports min fps 0 (zero-hertz mode) and what it does
  with `contentHint` "detail" and a 120 fps track.
- How OpenH264 behaves at 1080p60 and 12 Mbps beside a game.
- Whether busy-GPU capture timing is more uneven than capped timing (it can be read from
  `media-source.frames`).
