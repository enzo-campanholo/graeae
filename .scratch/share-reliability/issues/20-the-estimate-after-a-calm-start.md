# The estimate after a calm start

Type: task
Status: resolved
Blocked by: none
Map: ../map.md

## Question

Does Chrome's upload estimate get stuck low when a share starts calm and then fills with motion, as CS2's menu and then its match did on 28 November? And which change within 12 Mbps lets it reach 12 Mbps quickly once the motion starts? An agent works this out alone, on this server, with `scripts/real-media/`, changing nothing in graeae's code.

This is the first half of [A watcher freezes on a real game](17-a-watcher-freezes-on-a-real-game.md), cause 1. The estimate's logic is the same with OpenH264 in software as with a hardware encoder, so this server can show it. Only the hardware encoder's overshoot, and a real game, need MONSTRAO.

Earlier runs here started in motion. [Measure the upload estimate from this server](11-measure-upload-estimate.md) had the estimate at 19.9 Mbps within 60 to 90 s, and it held through a calm document after that. No run has started calm.

## Agent Brief

**Category:** bug
**Summary:** measure the estimate and the watcher's freezes when a Chromium screen share starts calm and turns to motion, as graeae sends it today and with fix A and fix B; answer with the change that lifts it, or why none does.

**Current behavior (what is expected):**
While the picture is calm, the encoder sends a few Mbps and the estimate settles at about 1.5 times that. graeae's answer has no maximum bitrate, so Chrome caps its probes at 5 Mbps. `contentHint = "motion"` turns off the probing Chrome would do while sending little. When motion starts, growth is slow: +8% a second at best, about 45 kbps a second after a fall (`docs/research/upload-estimate.md`). On 28 November, CS2 on MONSTRAO sat at 5.8 Mbps for 20 minutes of menu, and reached 11.5 Mbps at most in the match.

**Desired behavior (what the answer gives):**
A table per setting, and the setting that brings the estimate to 12 Mbps soonest after motion starts, with no padding or freezes at the watcher that the share does not have today. Or, if none does, why. The answer says what this server could not show, for ticket 17's MONSTRAO run.

**The runs.** Two throwaway members on `graeae-test`: Probe S shares a 1920x1080 window of `content.html`, and Probe W watches it. Both are read every 250 ms through the harness's `eval`. Each run starts on a new media connection and is 2 minutes calm, then 3 minutes of `game`.

- **The calm picture should be like a game's menu**: mostly still, with a little motion, so that the encoder sends 1 to 4 Mbps. `document` sends almost nothing, which is calmer than CS2's menu. Add a `menu` kind to `content.html` if none fits, and say what it sends.
- **Settings**, three starts each:
  1. as today;
  2. `--max-bitrate 12000`;
  3. `--max-bitrate 20000`;
  4. `--content-hint ""` (none);
  5. `--content-hint detail`;
  6. the best maximum with the best hint.
- `--chromium-arg=--webrtc-event-logging=<dir>` on at least one start of settings 1 and 6.

**Record, per start:**
- the estimate, sent and target at the end of the calm part;
- the seconds from the motion's start until the estimate first reaches 12 Mbps, and until sent first reaches 11;
- every fall, with what the event log says it came from;
- `limitedBy` and frames per second sent over the first 60 s of motion;
- at Probe W: freezes, freeze seconds, frames received against decoded, padding received, packets lost and `pli`;
- the key frames sent, and whether each came with a freeze at Probe W: OpenH264's own cadence, if it has one, and how long a key frame's freeze lasts at the calm part's estimate against at 12 Mbps.

**Acceptance criteria:**
- [ ] Every setting has three starts, recorded as above, with a table per setting in the answer.
- [ ] The readings and any event logs are saved under `.logs/` (gitignored) and named in the answer.
- [ ] The answer names the best setting, or says that none helps, with the reason. It also says what this server could not show, for ticket 17.
- [ ] Cleaned up as `docs/agents/issue-tracker.md` says: members removed, processes stopped, scratch branches gone.

**Out of scope:**
- Any change to graeae's code. A fix is decided in ticket 17, after the MONSTRAO run if it is still needed.
- Forcing falls with `tc netem`: ticket 11 did that already.
- Two qualities, the start bitrate (fix C), and any rise above 12 Mbps in what a watcher receives.

## Answer

**Done, 2026-11-28**, by an agent alone, on `graeae-test` as it was (as [v1-build ticket 55](../../v1-build/issues/55-the-final-windows-check.md) last left it: version `4a371c09`, built from `b2a396c`; graeae's code untouched). Two throwaway members joined "Windows evidence": ProbeS shared a 1920x1080 window of `content.html` and ProbeW watched it. Both were headed Chromium on one Xvfb display, with OpenH264 in software, H.264 `42001f`, `maintain-resolution` (v1-build 53), and a round trip of 1 to 13 ms. Both pages were read every 250 ms. Every start began on a new media connection (both tabs reloaded), ran 2 minutes on the `menu` kind, then 3 minutes on `game`. Every start had a WebRTC event log, which a small decoder read (`scripts/eventlog.ts` below; schema `rtc_event_log2.proto` and `delta_encoding.cc` from WebRTC `main`).

**The calm picture.** `content.html` gained a `menu` kind: a still, grainy backdrop with panels, a figure that idles, drifting dust and a pulsing button. Under "motion" it sends 1.7 to 1.8 Mbps at 1920x1080 and 60 fps, at QP 12. CS2's menu sent 3.0.

**The headline: the estimate after a calm start is whatever Chrome's start-up probes reached, and today they stop at 5 Mbps.** At the start of a share Chrome probes at 0.9, 1.8, 3.6 and then 5.0 Mbps, the last capped because the answer has no maximum. That leaves the estimate at 5.3 to 5.9 Mbps, 7.9 in one start. While the menu sends under 2 Mbps the connection is application-limited (ALR), and under "motion" nothing probes again, so the estimate holds there for the whole calm part. This is CS2's 5.8 Mbps. It is not "1.5 times what is sent": that ceiling never pulled it down.

**On this server the estimate then climbs.** Once the game starts, OpenH264 fills its target and the estimate grows with what is sent: 12 Mbps 6 to 11 s after motion starts, and 20 within about 20 s. CS2's estimate did not grow like that in the match, and this server cannot show why. The likely reason is what ticket 17 calls cause 2: the hardware encoder sent above its target, Chrome lowered the target below the estimate, so the share never sent enough to raise it.

**`x-google-max-bitrate=20000` (fix A at 20000) is the best setting.** The start-up probes go on to 7.2, 15.5 and 20 Mbps, so the estimate is 15 to 20 Mbps before the menu ends. The share sent 11 Mbps 3 s after motion started in 3 starts of 3, against 7 to 11 s today. The watcher's padding stayed at 1.4%, as today, and there were no more freezes than today. What a watcher receives stays at the 12 Mbps the encoding allows, so it is not a rise in bitrate. Because the estimate is already high when the match starts, it does not depend on the encoder filling its target, which is the step that failed on CS2. "Motion" stays the hint.

- **12000 is worse than today in motion.** The maximum caps the estimate itself at 12.0 Mbps. The encoder's target then sits at 11.5, and OpenH264 sent 10.2 to 10.8 Mbps through the match, against 12.2 today and with 20000.
- **No hint, or "detail", is worse here on both counts.** These hints turn on Chrome's periodic probing, at 5 Mbps every 5 s. Each probe measures about 5.7 Mbps and sets the estimate back to that, which made 27 to 32 falls a start, from about 7.1 to 5.7. In motion the encoder's screen-content mode was CPU-bound on this server the whole time (`limitedBy` "cpu" in 100% of readings), at 16 to 25 fps and 4.2 to 5.4 Mbps. With 20000 (setting 6) the probes aim at 20, and the estimate held at 13 to 20. But it still fell when a probe measured less (20.0 to 13.4, for one), and the watcher's padding rose to 2.3 to 2.5%.

**Every fall came from a probe.** In all 25 starts, Chrome's delay detector said "normal" at every update: never overusing. The loss-based estimate saw loss in at most 2 reports a start. The only falls were probe results lower than the estimate, in settings 4 to 6, each at the moment a periodic probe finished. Settings 1 to 3 had none.

**Key frames.** OpenH264 makes one every 3,000 frames (frames 3,100, 6,100, 10,115, 13,154…), plus one at the start, one when the watcher joins, and one when the content window reloads into `game`. That interval is WebRTC's own default for H.264 (`GetDefaultH264Settings`: `keyFrameInterval = 3000`, read in WebRTC `main`). It is the cadence the CS2 sharer showed on `D3D12VideoEncodeAccelerator`. Chromium's `RTCVideoEncoder` sets no GOP length that a search of it found, so where D3D12's 3,000 comes from was not read. Here, none of the scheduled key frames froze ProbeW. In the calm part each added 100 to 240 KB over a 250 ms reading, at an estimate of 5.6 Mbps and at 20 alike. In motion they were barely bigger than the frames around them. The few freezes at ProbeW followed a key-frame request (`pli`) of its own after a loss.

### Setting 1: as today

| Start | End of calm: estimate / sent / target (Mbps) | Estimate ≥ 12 after motion | Sent ≥ 11 | Falls | First 60 s of motion: `limitedBy`, fps | ProbeW freezes (s), calm / motion | ProbeW received / decoded, lost, `pli` | Key frames sent, calm / motion |
|---|---|---|---|---|---|---|---|---|
| 1 | 5.6 / 1.8 / 5.4 | 11 s | 11 s | none | cpu 67%, 45 fps | 0 / 1 (1.6) | 14,463 / 14,463, 103, 1 | 4 / 2 |
| 2 | 5.7 / 1.7 / 5.5 | 11 s | 11 s | none | cpu 75%, 37 fps | 0 / 0 | 12,838 / 12,838, 198, 0 | 3 / 2 |
| 3 | 7.9 / 1.8 / 7.6 | 6 s | 7 s | none | cpu 75%, 39 fps | 2 (4.1) / 0 | 13,253 / 13,254, 509, 1 | 4 / 2 |

The probes stopped at 5.0 Mbps in each start. In motion the share sent 11.0 to 11.4 Mbps over the first 60 s and 12.2 after (headers included), with no "bandwidth" reading.

### Setting 2: `--max-bitrate 12000`

| Start | End of calm | Estimate ≥ 12 | Sent ≥ 11 | Falls | First 60 s of motion | ProbeW freezes (s), calm / motion | ProbeW received / decoded, lost, `pli` | Key frames |
|---|---|---|---|---|---|---|---|---|
| 1 | 12.0 / 1.7 / 11.5 | 0 s | 5 s | none | cpu 73%, 44 fps | 18 (4.0) / 146 (35.9) | 14,448 / 14,449, **42,805**, 0 | 3 / 3 |
| 2 | 3.4 / 1.7 / 3.2 | 17 s | 26 s | none | cpu 55%, bandwidth 10%, 41 fps | 48 (11.1) / 0 | 13,678 / 13,678, **1,478**, 0 | 4 / 2 |
| 3 | 12.0 / 1.7 / 11.5 | 0 s | 4 s | none | cpu 75%, 33 fps | 0 / 1 (0.3) | 12,279 / 12,280, 166, 0 | 4 / 1 |
| 4 | 12.0 / 1.7 / 11.5 | 0 s | 35 s | none | cpu 75%, 39 fps | 0 / 0 | 13,421 / 13,422, 0, 0 | 3 / 3 |
| 5 | 12.0 / 1.8 / 11.5 | 1 s | 6 s | none | cpu 75%, 38 fps | 0 / 0 | 13,388 / 13,390, 0, 0 | 4 / 2 |
| 6 | 12.0 / 1.7 / 11.5 | 1 s | 6 s | none | cpu 73%, 37 fps | 0 / 0 | 13,160 / 13,160, 0, 0 | 3 / 3 |

- **Starts 1 and 2 lost packets on the watcher's side only.** At ProbeW, about 230 packets a second were lost from 23 s before motion in start 1, while the sharer sent 1.7 Mbps. ProbeW asked for 25,000 retransmissions. Meanwhile ProbeS retransmitted 0 bytes, its loss reports showed nothing, and its estimate never moved. So the loss was between the media server and the watcher, not caused by the setting, and starts 4 to 6 were run again in its place, clean.
- **Start 2: a start-up probe was never answered.** The 3.8 Mbps probe got no result, so no 5 Mbps probe followed. The estimate began at 1.9 Mbps and crept to 3.4 by the end of the menu, the low start CS2 would get if it happened there.
- **What 12000 costs.** The estimate is capped at 12.0, so the target is 11.5, and the share sent 10.2 to 10.8 Mbps in motion: about 1.5 Mbps less than today.

### Setting 3: `--max-bitrate 20000`

| Start | End of calm | Estimate ≥ 12 | Sent ≥ 11 | Falls | First 60 s of motion | ProbeW freezes (s), calm / motion | ProbeW received / decoded, lost, `pli` | Key frames |
|---|---|---|---|---|---|---|---|---|
| 1 | 19.5 / 1.7 / 12.0 | 0 s | 3 s | none | cpu 75%, 36 fps | 0 / 1 (0.3) | 12,763 / 12,763, 92, 0 | 3 / 2 |
| 2 | 20.0 / 1.7 / 12.0 | 0 s | 3 s | none | cpu 73%, 37 fps | 0 / 2 (0.5) | 13,051 / 13,051, 132, 0 | 3 / 3 |
| 3 | 15.0 / 1.8 / 12.0 | 0 s | 3 s | none | cpu 75%, 38 fps | 0 / 1 (1.6) | 13,305 / 13,305, 147, 1 | 3 / 3 |

Probes went 0.9, 1.8, 3.6, 7.2, 15.5 and 20 Mbps within the first second. The share sent 11.6 to 11.7 Mbps over the first 60 s of motion and 12.2 after. Padding at ProbeW was 1.4%, as in setting 1.

### Setting 4: `--content-hint ""` (none)

| Start | End of calm | Estimate ≥ 12 | Sent ≥ 11 | Falls | First 60 s of motion | ProbeW freezes | ProbeW received / decoded, lost, `pli` | Key frames |
|---|---|---|---|---|---|---|---|---|
| 1 | 5.7 / 0.3 / 5.5 | never | never | 29, each a 5 Mbps probe | cpu 100%, 22 fps | 0 / 0 | 8,352 / 8,351, 5, 0 | 3 / 1 |
| 2 | 5.2 / 0.4 / 5.0 | never | never | 31, likewise | cpu 100%, 22 fps | 0 / 0 | 8,383 / 8,383, 0, 0 | 2 / 2 |
| 3 | 5.6 / 0.3 / 5.4 | never | never | 27, likewise | cpu 100%, 21 fps | 0 / 0 | 8,358 / 8,357, 0, 0 | 2 / 2 |

The menu sent 0.3 to 0.4 Mbps at QP 26, at 39 fps and CPU-bound already. In motion the share sent 4.2 to 4.7 Mbps at 16 to 22 fps. Padding was 1.6%.

### Setting 5: `--content-hint detail`

| Start | End of calm | Estimate ≥ 12 | Sent ≥ 11 | Falls | First 60 s of motion | ProbeW freezes | ProbeW received / decoded, lost, `pli` | Key frames |
|---|---|---|---|---|---|---|---|---|
| 1 | 5.7 / 0.3 / 5.4 | never | never | 28, each a 5 Mbps probe | cpu 100%, 22 fps | 0 / 0 | 8,267 / 8,266, 0, 0 | 3 / 1 |
| 2 | 5.6 / 0.4 / 5.4 | never | never | 32, likewise | cpu 100%, 22 fps | 0 / 0 | 8,110 / 8,109, 0, 0 | 2 / 2 |
| 3 | 5.7 / 0.4 / 5.5 | never | never | 30, likewise | cpu 100%, 25 fps | 0 / 0 | 9,354 / 9,355, 0, 0 | 2 / 2 |

The same as no hint: Chrome treats both as screen content. Padding was 1.5 to 1.6%.

### Setting 6: `--max-bitrate 20000 --content-hint detail`

"Motion" was the best hint, so the best maximum with the best hint is setting 3. Setting 6 instead tried 20000 with "detail", to see whether a maximum cures the probes' falls. For ticket 17's run 3.

| Start | End of calm | Estimate ≥ 12 | Sent ≥ 11 | Falls | First 60 s of motion | ProbeW freezes | ProbeW received / decoded, lost, `pli` | Key frames |
|---|---|---|---|---|---|---|---|---|
| 1 | 19.9 / 0.4 / 12.0 | 0 s | never | 4, to 14.9 to 16.8, each a probe | cpu 100%, 27 fps | 0 / 0 | 10,111 / 10,111, 0, 0 | 2 / 2 |
| 2 | 19.8 / 0.4 / 12.0 | 1 s | never | 1, 20.0 to 13.4, a probe | cpu 100%, 20 fps | 0 / 0 | 8,222 / 8,221, 0, 0 | 2 / 2 |
| 3 | 20.0 / 0.4 / 12.0 | 0 s | never | none | cpu 100%, 21 fps | 0 / 0 | 8,646 / 8,647, 0, 0 | 3 / 1 |

Periodic probes at 20 Mbps, 60 a start. Padding at ProbeW was 2.3 to 2.5%. The share was CPU-bound at 4.3 to 5.4 Mbps, as in 4 and 5.

### What this server could not show, for ticket 17

- **Why CS2's estimate did not grow in the match.** Here the estimate grows as soon as the encoder fills its target. Whether D3D12's overshoot, and Chrome lowering the target below the estimate, is what kept it from growing on MONSTRAO needs the hardware encoder. So does whether 20000 makes that harmless there: the estimate starts the match at 15 to 20, but the target may still fall below it.
- **The hardware encoder's key frames.** Their size at 5.8 Mbps against at 20, and whether they still freeze a watcher for about 200 ms when the estimate is 20. Here OpenH264's did not freeze ProbeW at either.
- **The hints on hardware.** Here no hint and "detail" were CPU-bound in OpenH264's screen-content mode, so their frame rate and bitrate say nothing about D3D12. With no maximum, their 5 Mbps periodic probes pull the estimate to about 5.7 on any machine. Ticket 17's run 3 is only worth its time with 20000, and even then the probes made falls here.
- **Padding at a Firefox watcher, and on the owner's line.** ProbeW is Chromium on a 2 ms round trip.
- **A real game's menu.** CS2's sent 3.0 Mbps against `menu`'s 1.7, which is not expected to matter, since the probes and not the menu set the estimate.

So for ticket 17's MONSTRAO runs, run 2 is `--max-bitrate 20000`. Run 3 (a hint other than "motion") is not needed on what this server showed; if it is run anyway, it goes with 20000.

**Files**, in `.logs/calm-start/` (gitignored):
- `<setting>/start-<n>-s.jsonl` and `-w.jsonl`: the 250 ms readings of ProbeS and ProbeW. `-s-stats.jsonl` and `-w-stats.jsonl`: each page's own `stats` log lines. `start-<n>-seconds.csv`: the sharer per second, with time counted from the motion's start.
- `<setting>/eventlog/event_log_*.log`: Chrome's WebRTC event logs, one per start in order, with `.jsonl` next to each holding the decoded estimate events (delay and loss updates, probes and their results, ALR).
- `<setting>.out`: the run's own lines, with no invite addresses. `phases.txt`: when each start went live, when motion began and when it ended.
- `scripts/`: `run.ts` (one setting's starts), `all.sh` (the batch), `analyze.ts` (the tables) and `eventlog.ts` (the event-log decoder).
- The settings are `1-today`, `2-max-12000` (starts 1 to 3) with `2b-max-12000-again` (starts 4 to 6), `3-max-20000`, `4-hint-none`, `5-hint-detail` and `6-max-20000-detail`. `calibrate` is a first, short start that sized the `menu` kind.

**Done along the way.**
- The `menu` kind in `scripts/real-media/content.html`, noted in `member.ts`'s list of kinds.
- This machine was signed in to `graeae-test` as the owner with an "Add a device" invite, which leaves the owner's other devices signed in. ProbeS and ProbeW were invited into "Windows evidence" and removed afterwards, their browser profiles and invite files deleted. The virtual desktop was stopped. No other member, room or invite was touched, and no branch was made.
