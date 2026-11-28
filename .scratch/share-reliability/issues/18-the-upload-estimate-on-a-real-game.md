# The upload estimate on a real game

Type: task
Status: resolved
Blocked by: none
Map: ../map.md

## Question

On a real game, at full size and in hardware, why does Chrome's upload estimate stay at 5 to 10 Mbps for minutes, when the share could use 12? And does anything within 12 Mbps lift it?

**What the owner saw.** On 27 November the owner shared a real game window from Windows Chrome (`launcher-audio`, `t32-game`). The picture was sometimes "dramatically" lower in quality to keep it smooth, and blocky at the watcher.

**What the logs show** (`pnpm logs graeae-test 2026-11-27T22:50Z 2026-11-27T23:26Z`; the game share ran from 23:02 to 23:13 UTC, in 15 s readings):

| | Mean | Range |
| --- | --- | --- |
| Sent | 4.9 Mbps | 2.0 to 9.2 |
| Encoder target | 5.4 Mbps | 2.9 to 8.9 |
| Estimate (`availableOutgoingBitrate`) | 7.1 Mbps | 5.1 to 12.4 |

- It was at full size: `D3D12VideoEncodeAccelerator` in hardware, H.264 `64001f`, 1400x1080 (1920x1080 in the first minute), `limitedBy` "none", 0 packets lost, a 2 to 3 ms round trip, no resolution change. It sent 57 to 61 fps, except in 4 readings (11, 34, 50 and 15 fps), which may be the game's own rate.
- The encoder sent what it was given. The target followed the estimate. The estimate was lower than at the reading before in 19 of 43 readings, and passed 12 Mbps once in 11 minutes.
- So the share went out at well under half of its 12 Mbps for the whole game, which on real game content is blockiness.

**Against the earlier runs.** This is the first reading on a real game. With `content.html` on MONSTRAO, a hardware share at full size reached 12 Mbps 19 s after the start and came back within 2 to 8.5 s of every fall. All 186 falls there were probe results, with no overuse, loss or report from the media server, and fix A (`x-google-max-bitrate`) changed nothing ([Windows evidence run on MONSTRAO](09-windows-evidence-run.md)). The owner's real-game run planned there was never done. So what holds the estimate down is something a real game brings and `content.html` does not. Some candidates:

- the game loading the machine, so timing jitter in pacing or arrival reads as delay (cause 2 in [Why Chrome's upload estimate sits low](02-upload-estimate-sits-low.md));
- a second graeae tab on the same machine downloading the share;
- the hardware encoder's output on real content, burstier than on `content.html`;
- the key frames the watcher kept asking for ([A watcher freezes on a real game](17-a-watcher-freezes-on-a-real-game.md)).

**To find out**, on MONSTRAO with a real game (as in ticket 17), each run 10 minutes with `--chromium-arg=--webrtc-event-logging=<dir>`, sampled every 1000 ms:

1. As today, with the only watcher off the machine (Linux A on this server).
2. As today, with a second watcher on MONSTRAO as well, as the owner had it.
3. As run 1, with `--max-bitrate 20000` (fix A).
4. As run 1, with the game's frame rate capped at 60.

For every fall, record what the event log says it came from (a probe result, delay overuse, loss, or a report from the media server), and how long the estimate took to get back to 12 Mbps. Also record sent against target, and the key frames each fall follows, if any.

Answer with the cause, ranked if there are several, and whether a change within 12 Mbps lifts it. If one does, write the build ticket for `v1-build`. If none does, explain why to leave it. This needs MONSTRAO free and a real game, and shares ticket 17's session and prompt. It stays `ready-for-human` until then.

## Answer

**Folded into [A watcher freezes on a real game](17-a-watcher-freezes-on-a-real-game.md), 28 November.** The owner's CS2 share that evening, watched on a second machine, showed that the low estimate is part of what freezes the watcher. The share started calm (CS2's menu, 3 Mbps sent), and the estimate sat at 5.8 Mbps for 20 minutes. In the match it reached 11.5 at most, and the watcher froze 18 to 24% of the time with almost nothing lost. So this question and ticket 17's have one answer. Its runs are ticket 17's (with fix A and the content hint), after [The estimate after a calm start](20-the-estimate-after-a-calm-start.md) tries them on this server.
