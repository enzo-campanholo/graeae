# Draft: a Chromium bug on D3D12 H.264's scene-cut frames

Written 2026-11-29 for [A watcher freezes on a real game](issues/17-a-watcher-freezes-on-a-real-game.md), from [What causes the freezes left on Chrome 159](../../docs/research/large-frames-chrome-159.md). The owner files it at <https://issues.chromium.org/issues/new> and adds the link to ticket 17.

Before filing:

- Search the tracker for "D3D12 H264 scene change", "MaxFrameBitSize" and "overshoot". The research could not search it signed out, so a bug may already exist. If one does, add a comment with the table below.
- Decide whether to attach one start's WebRTC event log (`01-n`, `03-n` or `05-n` on `origin/evidence/windows-2026-11-28-3`). It holds packet times and sizes only, with no names or addresses. Without it, the table below is the evidence.
- Component: `Internals>Media>Encoders` (cc `Blink>WebRTC>Video`). Type: Bug.

---

**Title:** D3D12 H.264 encoder (WebRTC, `kDisplay`) has no per-frame size limit: scene cuts after calm content produce 200–500 KB P frames that freeze the receiver

**Chrome version:** 159.0.8154.33 (Official Build) (64-bit)
**OS:** Windows 11 Pro 26H2, build 26300.9974
**GPU:** NVIDIA GeForce RTX 5070 Ti, driver 621.24 (32.0.16.2124)
**Encoder reported by `getStats`:** `D3D12VideoEncodeAccelerator`, H.264 High (`64001f`), `powerEfficientEncoder: true`

**What happens**

A WebRTC screen share of a game window (`getDisplayMedia`, 1920×1080, track `contentHint = "motion"`, `maxBitrate` 12 Mbps, `maxFramerate` 60, `degradationPreference: "maintain-resolution"`) is encoded at a median 13.6–15.6 KB a frame. After a few seconds of calm content, the first P frame of a scene cut comes out at 200–500 KB, 15 to 35 times the median. The pacer sends it at about 1.1 × the bandwidth estimate (about 12 Mbps), so its packets leave over 170–445 ms. Every frame behind it waits, and the receiver counts a freeze (`freezeCount`) once a gap reaches about 167 ms at 60 fps.

In three 5-minute matches of the same CS2 demo, the receiver froze for 1.2, 2.2 and 1.8 s. Nothing was lost on the network. The receiver lost no packets and asked for a key frame once in the three matches (PLI 0, 0 and 1). The sender's 6 key frames per match were its periodic ones.

Frames over 150 KB per 5-minute match, from the sender's WebRTC event log (outgoing RTP, grouped by RTP timestamp):

| Match | Median frame | Frames over 150 KB | Their mean size | Largest | Spread of their packets, median / p90 | Drain rate, median |
|---|---|---|---|---|---|---|
| 1 | 13.6 KB | 13 | 249 KB | 397 KB | 164 / 247 ms | 12.6 Mbps |
| 2 | 15.4 KB | 20 | 257 KB | 433 KB | 164 / 411 ms | 14.0 Mbps |
| 3 | 15.6 KB | 13 | 288 KB | 503 KB | 193 / 325 ms | 12.8 Mbps |

Single frames, UTC on 2026-11-29 (the time the frame's last packet left):

| Time | Frame | Spread of its packets | How late the last frame of the episode left |
|---|---|---|---|
| 13:19:24.301 | 397 KB | 246 ms | 323 ms |
| 13:19:35.175 | 310 KB | 298 ms | 318 ms |
| 13:33:59.515 | 433 KB | 327 ms | 370 ms |
| 13:35:49.802 | 395 KB | 411 ms | 437 ms |
| 13:35:54.706 | 368 KB | 443 ms | 519 ms |
| 13:46:52.083 | 503 KB | 372 ms | 418 ms |
| 13:46:57.854 | 419 KB | 325 ms | 437 ms |
| 13:48:24.141 | 434 KB | 225 ms | 301 ms |
| 13:50:21.226 | 447 KB | 210 ms | 318 ms |

The sharer's `getStats` every 250 ms: the mean QP of the reading just before each `hugeFramesSent` increment has a median of about 22, with many at 16. Ordinary readings have a median QP of 32. So the huge frames follow calm stretches where QP has fallen toward the floor. Halving the bitrate (H.264 baseline at about 6 Mbps) still made 390 KB frames.

**What we expected**

A real-time encoder should bound a single frame to a small multiple of the per-frame budget, or recover within a frame, as libvpx does for VP8 and VP9 in real-time mode:

- VP8: `vp8_drop_encodedframe_overshoot` (`vp8/encoder/ratectrl.c`, under `rt_drop_recode_on_overshoot`) detects the cut, drops the frame and re-encodes the next one at max Q.
- VP9: real-time CBR detects a scene change before encoding and encodes it at max Q (`vp9_encodedframe_overshoot`, `overshoot_detection_cbr_rt = FAST_DETECTION_MAXQ`).

**Why, from the 8154 source**

- `D3D12VideoEncodeH264Delegate` runs the driver in CQP with `D3D12SoftwareRateController` (min QP 16, max QP 35 for `kDisplay`): `media/gpu/windows/d3d12_video_encode_h264_delegate.cc` 668–688.
- Each frame: `ComputeQp`, then `SetCQP` with one QP, then the encode, then `FinishFrame(payload_size)` after readback (lines 541–558, 870–874). The rate-control `Flags` are always 0 (`d3d12_video_encode_delegate.cc` 804–822). Nothing re-encodes or drops a frame that came out too large.
- `H264RateController::EstimateInterFrameQP` predicts QP from a model of past frames. Its own comment notes that the estimate "can be inaccurate (scene change)". `ClipInterFrameQP` lets QP fall 1 a frame. The HRD buffer is one second of the bitrate (`d3d12_software_rate_controller.cc` 45–46), so a 400 KB frame at about 9 Mbps does not overflow it, and nothing reacts.
- D3D12 has `D3D12_VIDEO_ENCODER_RATE_CONTROL_FLAG_ENABLE_MAX_FRAME_SIZE` with `MaxFrameBitSize` (CBR, VBR, QVBR), which Chrome never sets. Whether this driver advertises `..._RATE_CONTROL_MAX_FRAME_SIZE_AVAILABLE` was not checked.

**Possible fixes** (any one would do):

1. Re-encode a frame whose size exceeds a cap (for example 3–4 × the per-frame target) at a higher QP. The cost is one extra GPU encode, on cuts only.
2. Where the driver supports it, use CBR or VBR with `MaxFrameBitSize`.
3. Run a cheap scene-change test (for example a frame-difference or luma-histogram check) before choosing QP, and raise QP for that frame.

**Related**

- Bug 572902679 (fixed in 159 by `6c5ba76`): the rate controller was rebuilt when the integer frame rate changed, which gave QP-16 frames and frame-dropper loops on 158. 159 removes those loops. This bug is what remains.
- CL [8870320](https://chromium-review.googlesource.com/c/chromium/src/+/8870320) (bug 583357778), "Support encoder controlled frame dropping in D3D12 H.264". It drops a frame once the predicted size overflows the HRD buffer. It predicts from the same model, so it does not appear to catch a cut the model did not foresee, and it would not cap these frames.

---

Not in the draft, on purpose: the room, the instance's address and any member's name.

Not every hitch on 159 is a frame like these. Of the 20 worst sending delays in the three matches, 15 contain a frame over 150 KB. The other 5 are runs of 60–130 KB frames sent while the estimate dipped. The fix asked for here would remove most of the freeze time, not all of it.
