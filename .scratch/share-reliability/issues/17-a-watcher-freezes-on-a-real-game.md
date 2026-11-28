# A watcher freezes on a real game

Type: task
Status: ready-for-human
Blocked by: 19
Map: ../map.md

## Question

Why does a watcher freeze, and see a blocky picture, when a member shares a real game from Windows Chrome? And what change within 12 Mbps stops it? The answer is a decided fix, with its build ticket on `v1-build`, or a "leave it, because". This ticket also holds [The upload estimate on a real game](18-the-upload-estimate-on-a-real-game.md), folded in on 28 November: the low estimate is part of what freezes the watcher, so the two have one answer.

It is a bug, and it is on graeae's side. It is not the watcher's machine and not the line: on 27 November it showed on a watcher on the same machine as the game, and on 28 November it was worse on a watcher on a separate machine. In both runs almost no packets were lost.

## What the owner saw

- **27 November** (`launcher-audio`, `t32-game` in `scripts/owner-checks.sh`): a real game window shared from Windows Chrome, watched in Brave on the same machine. The picture "kept pretty smooth" but had hitches and blockiness, at the watcher only. The sharer's own preview looked fine. Sometimes the quality dropped "dramatically" to keep it smooth.
- **27 to 28 November**: CS2 shared from Windows Chrome on MONSTRAO and watched on a second Windows machine. The hitches and blockiness were "worse than I thought".

## What the logs show

### 28 November, CS2, the watcher on another machine

`pnpm logs graeae-test 2026-11-27T23:20Z 2026-11-28T00:08Z`. The share ran from 23:35:44 to 00:05:17 UTC. Firefox 160 watched it from 23:36:13 to 00:00:29, and then Chrome on the same second machine until 00:03:09.

**The sharer.** `D3D12VideoEncodeAccelerator` in hardware, H.264 high `64001f`, a 1920x1080 window kept at 1920x1080, 0 packets lost, a 1 to 4 ms round trip. Size and hardware were right throughout. The bitrate was not. In 15 s readings:

| | Readings | Sent | Encoder target | Estimate (`availableOutgoingBitrate`) | Sent above target | `limitedBy` "bandwidth" |
| --- | --- | --- | --- | --- | --- | --- |
| Calm, 23:36 to 23:55 (probably the menu) | 80 | 3.0 Mbps | 5.4 | 5.8 (6.8 at most) | 0 | 0 |
| In the match, 23:55:40 on | 38 | 4.5 Mbps | 4.6 | 6.7 (11.5 at most) | 18 | 4, at 19, 11, 11 and 16 fps |

In the match, the target fell well below the estimate in some readings: 3.3 against 7.0 Mbps, 2.7 against 5.7.

**The watchers.**

| | Watched | Freezes | Freeze time | Packets lost | `nack` | `pli` | Frames dropped |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Firefox, calm | 23:36 to 23:55 | 17 | 4.0 s (0.3%) | 74 | 20 | 1 | 0 |
| Firefox, in the match | 23:55:27 to 00:00:27 | 131 | 54.4 s (18%) | 21 | 8 | 0 | 0 |
| Chrome, in the match | 00:00:34 to 00:03:02 | 63 | 34.9 s (24%) | 0 | 0 | 10 | 131 |

Jitter reached 37 ms in Firefox and 44 ms in Chrome in the match, against about 2 ms while calm. Neither watcher's decoder is named (`stats` names it only to a tab that is capturing too).

**Key frames.** While calm, the sharer made one key frame every 54 s, 21 between 23:36:14 and 23:55:14, which is about 3,000 frames at the 55 to 56 fps it sent. The only watcher asked for 1 in all that time. At least 8 of the 21, and probably 10, came in the same 15 s as a freeze of 180 to 215 ms. That is most of the calm part's freezes. Once the Chrome watcher joined, key frames went from 29 to 40 in under 4 minutes, close to its 9 requests, which it made with nothing lost.

### 27 November, the watcher on the same machine

`pnpm logs graeae-test 2026-11-27T22:50Z 2026-11-27T23:26Z`, the share 23:02 to 23:13 UTC. Same encoder and codec, at 1400x1080. Sent 4.9 Mbps on average against an estimate of 7.1 (5.1 to 12.4), which fell in 19 of 43 readings and passed 12 Mbps once. Brave, visible throughout, froze 301 times, 90.5 s in all (14%), dropped 527 frames, asked for 38 key frames, and lost 3 packets.

## The causes, most likely first

1. **The estimate stays pinned near what the calm picture needs, and the match starts from there.** While the picture is calm the encoder sends about 3 Mbps, and Chrome's estimate grows to at most 1.5 times what is sent plus 10 kbps (`docs/research/upload-estimate.md`). Probing is the fast way up, and graeae holds it back twice:
   - The media server's answer gives no maximum bitrate, so Chrome caps every probe at 5 Mbps. The MONSTRAO event logs showed probes "aimed at 5 Mbps" ([Windows evidence run on MONSTRAO](09-windows-evidence-run.md)).
   - `contentHint = "motion"` turns off the probing Chrome does while sending little.

   So the match got 3 to 5 Mbps for 1080p60, and the estimate fell back after each climb. Fix A (`x-google-max-bitrate` in the answer) was judged to change nothing on MONSTRAO. But that run used `content.html`, which never has a calm stretch and was at 12 Mbps after 19 s. A calm start was never tried.
2. **At that bitrate, the encoder overshoots and Chrome drops frames.** In the match the hardware encoder sent above its target in 18 of 38 readings. Chrome then lowered the target below the estimate. Because a screen share keeps its size and gives up frame rate first (v1-build ticket 53), it dropped frames. The watchers' freezes came with almost nothing lost and with high jitter: frames that went out late or not at all. Inferred: nothing logged shows Chrome's pacer queue, or frames dropped before sending.
3. **A key frame about every 3,000 frames freezes the watcher for about 200 ms** at this bitrate. It is either the hardware encoder's own key-frame interval (inferred from the cadence; not read in Chromium's source) or the media server asking for key frames. The sharer's `stats` line does not carry the requests it receives, so the logs cannot tell.
4. **The Chrome watcher asked for key frames with nothing lost.** Unexplained. It may be the decoder failing on H.264 high under the media server's `42e01f` label, or a jitter-buffer timeout.

**Ruled out as the main cause:** the game and the watcher competing for one GPU (ticket 17's earlier lead), since the watcher on a separate machine froze more. Also ruled out: loss on the line, and the sharer's capture or encoder falling to software.

## To find out

Ticket 19 adds the readings this run needs to the logs. Ticket 20 tries the calm start and the fixes on this server first, where the estimate's logic is the same with software encoding. Then on MONSTRAO with CS2:

- The agent starts CS2 itself. Each run spends 2 minutes in the menu and then 5 in a match. For the same motion each time, play back a match demo (`playdemo`). If no demo is to hand, the owner plays, and the answer says so.
- graeae's own settings, plus only the run's change. Every run has `--chromium-arg=--webrtc-event-logging=<dir>`.
- Two watchers: Linux A on this server (`scripts/real-media/`, run by a session here at the time the owner gives), and a Chrome on a machine other than MONSTRAO if the owner has one free. Otherwise use a second browser on MONSTRAO, with a fake webcam capture in that page so that its decoder is named.

The runs:

1. As today.
2. Fix A: the maximum bitrate that ticket 20 found best (12000 or 20000).
3. Fix A with the content hint that ticket 20 found best (none or "detail"), if it found one better than "motion".
4. Only if 2 and 3 still drop frames in the match: the best of them with `degradationPreference` "balanced".
5. Only if a Chrome watcher still asks for key frames with nothing lost: the best run with `--codec H264:4200` (baseline).

For each run, record:

- the estimate at the end of the menu, and how long after the match starts it first reaches 12 Mbps;
- every fall, with what the event log says it came from;
- sent against target, and frames dropped at the sharer;
- each key frame, and whether a watcher asked for it;
- at each watcher: freezes, freeze seconds, packets lost, `nack`, `pli`, frames dropped and the decoder;
- the GPU's load (`nvidia-smi`).

A session here writes the prompt under **Prompt for MONSTRAO**, as [Windows evidence run on MONSTRAO](09-windows-evidence-run.md) did, once 19 and 20 are resolved and the owner says the desktop is free. If ticket 20 already settles the fix on this server, this run only confirms it on a real game before the build ticket is written.

The owner's part: say when MONSTRAO is free, paste the prompt, and play the match if there is no demo.

## Comments

**2026-11-28, from [The estimate after a calm start](20-the-estimate-after-a-calm-start.md).** On this server, the estimate after a calm start is whatever Chrome's start-up probes reached: 5.3 to 7.9 Mbps today, since they stop at 5 Mbps, held through the menu. It then climbs to 12 Mbps 6 to 11 s after the motion starts, because OpenH264 fills its target. So cause 1 is real, but the failure to grow in the match is not reproduced here; it points at cause 2. For the runs above:

- **Run 2 is `--max-bitrate 20000`.** The probes take the estimate to 15 to 20 Mbps before the menu ends, and the share sent 11 Mbps 3 s after motion started, in 3 starts of 3, with no more padding or freezes at the watcher. 12000 caps the estimate itself at 12, and sent about 1.5 Mbps less than today in motion.
- **Run 3 is not needed.** No hint and "detail" turn on probing at 5 Mbps every 5 s, and each probe set the estimate back to about 5.7. With 20000 the probes still made falls, and padding rose from 1.4% to 2.4%. If it is run anyway, it goes with 20000.
- **Cause 3: the key-frame cadence is WebRTC's.** OpenH264 here also makes one every 3,000 frames: WebRTC's default `keyFrameInterval` for H.264. Here they froze nothing, at 5.6 Mbps or at 20. Whether D3D12's key frames, at the same cadence, freeze a watcher less at 20 Mbps is for the MONSTRAO run.
- **Every fall here was a probe result.** Chrome's delay detector never reported overuse in 25 starts.

**2026-11-28, from [More readings in the logs](19-more-readings-in-the-logs.md).** `graeae-test` runs version `102e84a7` (build `ebe5090`). Each `stats` line now also gives, for a picture sent: the `pli`, `fir` and `nack` it received, `hugeFrames`, `captureFps`, and the reading's mean `qp`, `encodeMs` and `sendDelay`. For a picture received it adds `keyFramesDecoded` and the means `jitterBufferMs` and `decodeMs`. For the runs above:

- **Cause 3:** a key frame the sharer made with its `pli`/`fir` unchanged since the last reading came from the encoder itself, not from a watcher.
- **Cause 2:** `captureFps` against `fps` tells frames the capture never gave (`limitedBy` "cpu" with the two equal, as on this server) from frames Chrome did not send. `sendDelay` is the pacer's queue alone (WebRTC's `time_in_send_queue`), so anything above 0 means packets waited. `hugeFrames` counts frames far over the target's size.
- **Cause 4:** a freeze with high `jitterBufferMs` points at the jitter buffer, and one with high `decodeMs` at the decoder.

**First check of this run:** the logs it pulls carry these fields as `.source.<field>`. Ticket 19 checked them only as the tabs sent them, because the log token had expired and the owner was not there to give a new one.
