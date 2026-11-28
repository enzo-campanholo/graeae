# A watcher freezes on a real game

Type: task
Status: ready-for-human
Blocked by: none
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

## Prompt for MONSTRAO

Written 28 November, from this file and the comments below; it replaces the run list above where they differ (run 3 is dropped, as ticket 20 found). Nothing in it waits on anything but the owner.

**The owner's part:**
- [ ] Tell a session on this machine (MONSTRINHO) that MONSTRAO is free, and for about how long (the run takes about 1.5 hours, 2 at most). That session makes three invites into "Windows evidence" (Win Chrome, Win Watcher, Win Spare) with `pnpm as-owner invite`, gives them in chat, and starts Linux A: `scripts/real-media/linux-partner.sh --no-share --minutes 150 --url-file <Linux A's invite> --out .logs/real-game-<date>/linux-a`. It says when Linux A is in the room.
- [ ] Open an agent on MONSTRAO and paste the prompt below, with the three invites filled in.
- [ ] Answer it once if it asks for a demo (below), and say here when it has pushed.

> You are on MONSTRAO, my Windows desktop. In the graeae repo, run `git fetch origin`, check out `origin/v1-build`, and `pnpm install`. You take readings of a CS2 window share on `https://graeae-test.cloudflare-item736.workers.dev`. You decide nothing and change nothing in graeae's code.
>
> **Read first:** `.scratch/share-reliability/issues/17-a-watcher-freezes-on-a-real-game.md` (all of it: what the 28 November logs showed and the causes you are testing), then the section "Instructions for the MONSTRAO agent" of `.scratch/share-reliability/issues/09-windows-evidence-run.md` for its Rules and Tools, which hold unchanged. The instance runs build `ebe5090`. Record Chrome's exact version, the GPU driver and the Windows build.
>
> **The members**, in the room "Windows evidence"; each invite works once:
> - Win Chrome shares, in the installed Chrome: `<invite>`
> - Win Watcher watches, in Chrome: `<invite>`
> - Win Spare replaces either if its invite goes wrong: `<invite>`
>
> **Linux A** is in the room from my Linux machine, in Chromium on Linux. It watches Win Chrome's screen share by itself whenever one is live and records what it receives, and it shares nothing. If it is not in the room, tell me once and go on without it.
>
> **CS2.** Find a demo first (`*.dem` under Steam's `steamapps\common\Counter-Strike Global Offensive\game\csgo\`, or anywhere on the disk). If there is none, ask me, once, to download one (CS2's Watch tab, Your Matches, or any match from HLTV) and tell you where it is; if I cannot, I play the match myself, and the report says so. Never join an online server. Start CS2 yourself (`steam.exe -applaunch 730 -console`), in fullscreen windowed at 1920x1080 as on 28 November, with the game's own volume low. Record `fps_max` and the graphics preset, and keep them the same for every start. To start the demo from the main menu at a moment you choose, bind a key in the console (`bind F8 "playdemo <name>"`) and press it from a script; then go to one fixed tick at the start of a live round (`demo_gototick`), the same tick in every start, so every start plays the same motion. Record the demo and the tick. Return to the main menu (`disconnect`) between starts.
>
> **Each start**, timed in UTC and written down as it happens:
> 1. CS2 is on its main menu. Reload Win Chrome and Win Watcher, so each start opens new media connections.
> 2. In Win Watcher, hold a fake camera open without sharing it, so that Chrome names its decoder: start it with `--webcam fake` and run `eval navigator.mediaDevices.getUserMedia({ video: true }).then((s) => (window.__heldCamera = s, "held"))`.
> 3. Start `nvidia-smi --query-gpu=timestamp,utilization.gpu,utilization.encoder,utilization.decoder,memory.used --format=csv -l 1` into a file, and `sample 250` in both members.
> 4. Win Chrome shares CS2's window (`--pick "Counter-Strike 2"`, or the window's exact title), audio on as graeae has it. Win Watcher watches it.
> 5. 2 minutes on the menu, untouched. Then press the key, and once the demo is at the tick, let it play for 5 minutes. Write down the UTC second the demo's motion began.
> 6. Stop the share. `unsample` both, save Win Chrome's `statslines`, stop `nvidia-smi`.
>
> Every start runs Win Chrome with `--chromium-arg=--webrtc-event-logging=<a folder of its own for that start>`.
>
> **The runs**, in this order: 1, 2, 1, 2, then 4 and 5 only if their condition holds.
> - **Run 1, as today**: no `fixes.js` option.
> - **Run 2**: `--max-bitrate 20000`.
> - **Run 4**: run 2's option with `--degradation balanced`, two starts, only if in either start of run 2, during the match, Win Chrome sent under 50 fps in more than 10% of its seconds while `captureFps` was 55 or more, or a watcher froze for more than 2% of the match.
> - **Run 5**: the better of run 2 and run 4 (the fewer freeze seconds at the watchers) with `--codec H264:4200` (baseline), one start, only if in any start of run 2 or 4, Win Watcher sent 3 or more `pli` with its packets lost unchanged.
>
> **Record, per start**, in a table per run:
> - at the end of the menu: the estimate (`availableOutgoingBitrate`), sent and target; the seconds from the motion's start until the estimate first reaches 12 Mbps, and until sent first reaches 11;
> - every fall of the estimate by over 15% in 2 s, with its size, and how long it took to come back;
> - in the match: sent against target, the seconds sent was over target, `limitedBy`, `fps` against `captureFps` (frames the capture gave but Chrome did not send), `hugeFrames`, and the mean `sendDelay` per packet;
> - each key frame Win Chrome made, and whether a `pli` or `fir` it received came just before it;
> - at Win Watcher: freezes and freeze seconds (menu and match apart), frames received against decoded, dropped, packets lost, `nack`, `pli`, `keyFrames`, mean jitter-buffer and decode time per frame, and the decoder;
> - the GPU's load and its encoder's load in the match.
>
> **The report.** On a branch `evidence/windows-<YYYY-MM-DD>` from `origin/v1-build` (add `-2` if it exists), `docs/evidence/windows-<YYYY-MM-DD>.md`: the versions above, the demo and tick, a table per run, the UTC times of every start (share start, motion start, share stop) so that the Linux machine can pull its logs, and a closing list of what could not be done and why. Beside it, in `docs/evidence/windows-<YYYY-MM-DD>/`: the readings, the `statslines`, the `nvidia-smi` files and the raw WebRTC event logs (the Linux machine decodes them), under 50 MB in all; if over, leave out the readings at 250 ms first and say so. Push the branch, open no pull request, and tell me in one line that it is pushed.
>
> **Clean up.** Quit CS2, close every browser you started, and delete the user-data-dirs you made. Leave the members on `graeae-test`.

**For the session here, once the branch is pushed.** Pull `pnpm logs graeae-test <first share start − 5 min> <last stop + 5 min>` a few minutes after the run, decode each event log with `.logs/calm-start/scripts/eventlog.ts`, and read Linux A's readings in `.logs/real-game-<date>/linux-a/`. Then decide the fix or "leave it, because", with its build ticket, and resolve this ticket. Remove Win Chrome, Win Watcher, Win Spare and Linux A (`pnpm as-owner remove`), and cancel any invite not used.

**Not in the run, on purpose.** A watcher on the owner's second machine (Linux A is the watcher on another machine, at no cost to the owner), a Firefox watcher (Firefox froze on 28 November as Chrome did, and decodes the same stream), and a hint other than "motion" (ticket 20).

**Tools added for it, 28 November.** `sample` (`scripts/real-media/page.js`) now also reads, for a sent picture, frames sent, `hugeFrames`, packets, the pacer's summed wait, the `pli`/`fir`/`nack` received and the capture's own rate, and for a received one, jitter and the summed jitter-buffer and decode times: ticket 19's fields, every 250 ms instead of every 15 s. `linux-partner.sh --no-share` watches and shares nothing.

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

They are read from the pulled logs as `.source.<field>`. Ticket 19 checked that they arrive in Workers Logs. The owner's log token is in `.logs/cloudflare-token` until 6 December.
