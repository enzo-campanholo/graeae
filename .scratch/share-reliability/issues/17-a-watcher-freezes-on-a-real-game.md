# A watcher freezes on a real game

Type: task
Status: resolved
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

> You are on MONSTRAO, my Windows desktop. In the graeae repo, run `git fetch origin`, check out `origin/v1-build`, and `pnpm install`. You take readings of a CS2 window share on `https://graeae-test.<subdomain>.workers.dev`. You decide nothing and change nothing in graeae's code.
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

**For the session here, once the branch is pushed.** Pull `pnpm logs graeae-test <first share start − 5 min> <last stop + 5 min>` a few minutes after the run, read each start with `pnpm evidence` (`scripts/evidence/read.ts`: freezes, the sharer's readings, loops, and each frame from the event log), and Linux A's readings in `.logs/real-game-<date>/linux-a/` with its `freezes --linux-a`. Then decide the fix or "leave it, because", with its build ticket, and resolve this ticket. Remove Win Chrome, Win Watcher, Win Spare and Linux A (`pnpm as-owner remove`), and cancel any invite not used.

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

**2026-11-28, the run handed over.** The owner said MONSTRAO is free. The prompt above is on origin as `5bf78d4`. Four invites into "Windows evidence" were made with `pnpm as-owner invite`, each in `.owner/invites/real-game-<name>`: Win Chrome, Win Watcher and Win Spare, given to the owner in chat inside the filled-in prompt, and Linux A. Linux A first ran from 20:19 UTC but stopped at 20:23, before any share, when the session that started it ended its turn: a background process outside the session's own tracked tasks does not outlive the turn. It runs again as a tracked task, `linux-partner.sh --no-share --minutes 118`, from 20:24:34 UTC until about 22:22, into `.logs/real-game-2026-11-28/linux-a-2/`, sampling every 1000 ms (the 2-hour limit of a tracked task; restarted into `linux-a-3` if the run outlasts it). The ticket stays `ready-for-human` until the MONSTRAO agent pushes its branch.

**2026-11-28, the MONSTRAO run read.** Pushed as `evidence/windows-2026-11-28` (`5b5ec72`), report `docs/evidence/windows-2026-11-28.md`: seven clean starts on a Spirit vs FURIA demo from tick 12748, Chrome 158.0.8127.89, RTX 5070 Ti, CS2 at `fps_max` 400. A first start was dropped because the console stayed on the picture. Everything the prompt asked for is there, and the event logs decode here with `eventlog.ts`. Linux A, re-read on the report's exact match windows (`.logs/real-game-2026-11-28/linux-a-2/`), agrees with Win Watcher in every start:

| Start | Settings | Win Watcher match freeze | Linux A match freeze | Size in the match | Pacer wait per packet |
| --- | --- | --- | --- | --- | --- |
| 01b | today | 14.4 s (4.8%) | 14.4 s (4.8%) | 1080p | 29 ms |
| 03 | today | 43.6 s (14.5%) | 44.6 s (14.9%) | 1080p | 111 ms |
| 02 | 20000 | 27.9 s (9.3%) | 29.3 s (9.8%) | 1080p | 63 ms |
| 04 | 20000 | 42.5 s (14.2%) | 43.3 s (14.5%) | 1080p | 86 ms |
| 05 | 20000, balanced | 13.4 s (4.5%) | 14.7 s (4.9%) | down to 360p | 22 ms |
| 06 | 20000, balanced | 11.3 s (3.8%) | 13.0 s (4.3%) | down to 540p | 22 ms |
| 07 | 20000, balanced, baseline | 6.8 s (2.3%) | 8.4 s (2.8%) | down to 360p | 9 ms |

- Both watchers freeze together, with almost nothing lost and the jitter buffer at about 60 ms. So the freezes start at the sharer: packets wait in Chrome's pacer (29 to 111 ms each at 1080p), and the frames arrive late.
- In 02-run2's event log the delay detector read "normal" in all 2,990 updates. Every fall came from a probe result of about 5 Mbps, every 5 s, as on this server (ticket 20). `--max-bitrate 20000` lifts the menu's estimate but does not keep it up in the match.
- What it does not settle: "balanced" cut the freezes by giving up 1080p, which the destination does not allow. Run 5 changes the codec and "balanced" together, so the codec's own effect is unknown. And two starts of one setting differ by up to 3 times (4.8% against 14.5%), so one or two starts cannot rank settings. The GPU sat at 93 to 98% throughout, with CS2 uncapped.

**2026-11-28, the second run's prompt.** Written to stand alone, for a fresh session on MONSTRAO; the invites are given in chat. Win Chrome and Win Watcher from the first run were removed, Win Spare's invite cancelled, and three new invites made into `.owner/invites/real-game-2-<name>`. Linux A rejoins with its first invite: `linux-partner.sh --no-share --minutes 118` from 22:09:53 UTC, until about 00:07, into `.logs/real-game-2026-11-28/linux-a-3/`. The first run's Linux A readings are in `linux-a-2/`.

> You are on MONSTRAO, my Windows desktop, in a fresh session. In the graeae repo, run `git fetch origin`, check out `origin/v1-build`, and `pnpm install`. You take readings of a CS2 window shared through graeae's test instance, `https://graeae-test.<subdomain>.workers.dev`, to find why a watcher's picture freezes during a match. You decide nothing and change nothing in graeae's code. You need nothing from any earlier session: everything is below or in the repo.
>
> **What is known.** An earlier run today is `docs/evidence/windows-2026-11-28.md` on the branch `origin/evidence/windows-2026-11-28` (read it with `git show origin/evidence/windows-2026-11-28:docs/evidence/windows-2026-11-28.md`). Copy its layout, its tables and its "Reading methods" exactly, so the two reports compare line for line. In short: with graeae's own settings, a 1080p60 CS2 share in H.264 high froze two watchers on separate machines for 5 to 15% of a 5-minute match, with almost no packets lost. Packets waited 30 to 110 ms each in Chrome's send queue. Chrome's upload estimate kept falling, each time after a probe measured about 5 Mbps, and never because of congestion. Lowering the size ("balanced") cut the freezes, but gave up 1080p, which is not allowed. This run asks whether H.264 baseline at full size freezes less than high, and whether a GPU with headroom does.
>
> **Rules.**
> - Never touch my own browser profiles: every browser you start gets its own user-data-dir. Delete them at the end.
> - Never write an invite address, a cookie or anything from `/setup` into a file you push. `member.ts` prints the invite address once when it joins: drop those lines.
> - Never share the entire screen. Share only CS2's window.
> - Keep sound quiet: CS2's own volume at 0.08, and mute the watcher's playback.
> - Never join an online CS2 server. Play the demo only.
>
> **Tools.** `scripts/real-media/member.ts` (`pnpm real-media`) drives one member in a real browser, typed or piped commands, one per line; its header lists every option and command. Set `GRAEAE_CHROMIUM=<path to chrome.exe>` to use the installed Chrome, and record its exact version. Each member joins with `--url <invite>` and `--name <label>`. The ones you need:
> - `--pick "<window title>"` makes the picker choose that window by itself.
> - `--codec H264:4200` offers H.264 baseline only.
> - `--max-bitrate 20000` adds `x-google-max-bitrate=20000` to the answer.
> - `--chromium-arg <flag>` passes a flag to Chrome, such as `--webrtc-event-logging=<folder>`.
> - `--webcam fake` gives a generated camera.
> - Commands: `share screen`, `stop screen`, `watch "<name>" screen`, `reload`, `sample <ms>` and then `unsample <file>` (every reading, one JSON a line), `statslines <file>`, and `eval <js>`.
>
> **The members**, in the room "Windows evidence". Each invite works once, and given the same invite again, `member.ts` rejoins with the same profile:
> - Win Chrome shares, in the installed Chrome: `<invite>`
> - Win Watcher watches, in Chrome: `<invite>`
> - Win Spare replaces either if its invite goes wrong: `<invite>`
>
> **Linux A** is in the room from my Linux machine. It watches Win Chrome's screen share by itself whenever one is live, and it records what it receives. It shares nothing. If it is not in the room, tell me once and go on without it.
>
> **CS2**, as in the earlier run:
> - Find the demo `spirit-vs-furia-m1-ancient.dem` on this disk (BLAST Rivals 2026 Season 2, Spirit vs FURIA, Ancient). The replay point is tick 12748, the end of freeze time in the first live round.
> - Start CS2 yourself with `steam.exe -applaunch 730 -console`, in fullscreen windowed at 1920x1080. The display is at 120 Hz. Graphics are Custom, 4x MSAA, V-Sync off and NVIDIA Reflex on. `fps_max` is 400 (menu cap 200) unless the run says otherwise. Volume is 0.08.
> - What worked before: a key bound to `playdemo` did not start playback from the main menu. Instead, open the console, type `playdemo spirit-vs-furia-m1-ancient` and close the console. Then seek with a bound key to `demo_gototick 12748`, at normal speed. Make sure the console is closed before the motion starts: an earlier start was thrown away because the console covered the picture. Go back to the main menu with `disconnect` between starts.
> - At the end, restore the display to 144 Hz and CS2's volume to 0.636002.
>
> **Each start**, timed in UTC and written down as it happens:
> 1. CS2 is on its main menu. Reload Win Chrome and Win Watcher, so each start opens new media connections.
> 2. In Win Watcher (started with `--webcam fake`), hold a camera open without sharing it, so that Chrome names its decoder: `eval navigator.mediaDevices.getUserMedia({ video: true }).then((s) => (window.__heldCamera = s, "held"))`.
> 3. Start `nvidia-smi --query-gpu=timestamp,utilization.gpu,utilization.encoder,utilization.decoder,memory.used --format=csv -l 1` into a file. Start `sample 250` in both members.
> 4. Win Chrome shares CS2's window (`--pick "Counter-Strike 2"`, or the window's exact title), with audio on as graeae has it. Win Watcher watches it.
> 5. 2 minutes on the menu, untouched. Then start the demo and seek to tick 12748. Write down the UTC second the motion began. Let it play for 5 minutes from then.
> 6. Stop the share. `unsample` both members, save Win Chrome's `statslines`, and stop `nvidia-smi`.
>
> Every start runs Win Chrome with `--chromium-arg=--webrtc-event-logging=<a folder of its own for that start>`.
>
> **The runs.** Eight starts, in this order: A, B, C, A, B, C, A, B. No other option than those named, so the size stays as graeae keeps it.
> - **A**: `--codec H264:4200`.
> - **B**: `--codec H264:4200 --max-bitrate 20000`.
> - **C**: graeae's own settings (no option), with CS2's `fps_max` at 144.
>
> **Record, per start**, in the same tables as the earlier report:
> - the menu's estimate, sent and target, and the seconds from the motion to estimate 12 Mbps and payload 11 Mbps;
> - in the match: the estimate's mean and peak, payload against target, the seconds above target, `limitedBy`, the frames sent against captured, the seconds under 50 fps sent, `hugeFrames`, and the mean send-queue wait per packet;
> - the encoder, codec and every size sent;
> - the GPU's load and its encoder's load, and every estimate fall over 15% in 2 s;
> - each key frame, and whether a `pli` or `fir` came just before it;
> - at Win Watcher, menu and match apart: freezes and freeze time, frames received, decoded and dropped, packets lost, `nack`, `pli`, key frames decoded, the mean jitter-buffer and decode time per frame, and the decoder.
>
> Then add one table that sets each run against the earlier report's Run 1 (graeae's own settings) and Run 2 (`--max-bitrate 20000`). Give each run's mean and range of Win Watcher's match freeze time.
>
> **The report.** On a branch `evidence/windows-2026-11-28-2` from `origin/v1-build` (add `-3` if it exists), write `docs/evidence/windows-2026-11-28-2.md`, holding:
> - the Windows build, GPU driver, Chrome version and CS2 build;
> - a start-times table (share start, menu cutoff, motion, share stop, in UTC), so that my Linux machine can match its readings;
> - the run tables, the comparison table, and a closing list of what could not be done and why.
>
> Beside it, put in `docs/evidence/windows-2026-11-28-2/`: the readings, the `statslines`, the `nvidia-smi` files and the raw WebRTC event logs, under 50 MB in all. Also put the scripts you wrote to drive CS2 and to compute the tables in `scripts/`, so that a later run can reuse them. Push the branch, open no pull request, and tell me in one line that it is pushed.
>
> **Clean up.** Quit CS2, close every browser you started, delete the user-data-dirs you made, and restore the display and volume. Leave the members on `graeae-test`.

**2026-11-28, the second run paused and resumed.** The MONSTRAO agent hit its usage limit after one complete start, which Linux A watched from 22:34:29 to 22:41:55 UTC; two earlier shares, 22:28:07 to 22:31:03 and 22:32:13 to 22:33:13, were cut short. The owner resumes it in the same session. Linux A was restarted at 22:49:59 UTC for 118 minutes, into `.logs/real-game-2026-11-28/linux-a-4/`. Stopping the old one lost its 1 s readings after 22:39:53, the last 2 minutes of that start: `linux-partner.sh` writes its samples every 10 minutes and not on a TERM. Its 15 s `stats` lines in Workers Logs cover those 2 minutes. To fix once nothing runs it: write the samples in its `stop`.

**2026-11-29, the second run read, and the cause.** Pushed as `evidence/windows-2026-11-28-2` (`14ed7fc`), report `docs/evidence/windows-2026-11-28-2.md`: eight clean starts, Chrome 158.0.8127.89, the same demo and tick, with the scripts that drove CS2 in `scripts/real-media/windows-cs2-*.mjs`. Linux A (`linux-a-3`, `linux-a-4`), re-read on its exact match windows, again agrees with Win Watcher:

| Start | Settings | CS2 `fps_max` | GPU | Win Watcher match freeze | Linux A match freeze | Loops (s) |
| --- | --- | --- | --- | --- | --- | --- |
| 01-a | baseline | 400 | 94% | 10.6 s (3.5%) | 10.3 s of 184 s (5.6%) | 5.0 |
| 04-a | baseline | 400 | 94% | 13.7 s (4.6%) | 12.8 s (4.3%) | 11.5 |
| 07-a | baseline | 400 | 95% | 15.3 s (5.1%) | 16.4 s (5.5%) | 7.3 |
| 02-b | baseline, 20000 | 400 | 95% | 14.1 s (4.7%) | 14.3 s (4.8%) | 8.3 |
| 05-b | baseline, 20000 | 400 | 94% | 21.9 s (7.3%) | 21.8 s (7.3%) | 12.7 |
| 08-b | baseline, 20000 | 400 | 93% | 9.9 s (3.3%) | 9.5 s (3.2%) | 5.7 |
| 03-c | today | 144 | 52% | 7.8 s (2.6%) | 7.8 s (2.6%) | 0 |
| 06-c | today | 144 | 51% | 4.1 s (1.4%) | 4.1 s (1.4%) | 1.3 |

A "loop" is a 1 s window in which the sharer encoded 6 frames or fewer while its capture gave 50 or more. The first run's starts at `fps_max` 400 with today's settings had 5.5 s and 20.7 s of loops; with 20000, 13.5 s and 20.5 s.

- **The freezes are loops at the sharer.** The sharer's event log (outgoing RTP, decoded with a scratch extension of `eventlog.ts`) and its 250 ms readings show the same pattern each time. Chrome encodes one frame of 600–800 KB at QP 16 while the encoder's target is 3–4 Mbps. The frame takes 0.4–0.9 s to leave the pacer, and libwebrtc's frame dropper drops the frames after it. The next frame is huge again, at about 2 encoded frames a second, for 1–5 s. The loop ends at QP about 50, then about 33. In 05-b, 1 frame in 100 left more than 480 ms after capture, the worst 1.9 s late; in 06-c that figure was 59 ms. Loop seconds track the watchers' freeze time in all 15 starts across both runs. Every loop had huge frames in the 2 s before it, and about half followed a key frame a watcher asked for. The delay detector read "normal" throughout, and encode time was about 5 ms a frame in every start.
- **Why the frame is huge** ([research](../../../docs/research/hardware-encoder-frame-spiral.md); its main claims checked against the source here). Chrome 158's `D3D12VideoEncodeAccelerator` runs Chrome's software `H264RateController` and gives the driver a constant QP for each frame. The H.264 delegate rebuilds that controller whenever the whole-number frame rate in `SetRates` changes (`d3d12_video_encode_h264_delegate.cc` on `branch-heads/8127`, around line 310). A new controller gives the next P frame the minimum QP, 16, and its HRD buffer is only 40 KB. Chromium commit `6c5ba76` (bug 572902679, on `branch-heads/8154`, Chrome 159) keeps the controller and updates it in place. It follows real frame times, sizes the buffer to 1 s of bitrate, and caps QP at 35 for display content. 159.0.8154.33/.34 has been stable on Windows since 24 November. MONSTRAO still ran 158.
- **What is still open.** Deep QP falls (10 or more between readings) are about as frequent capped (32–37 per match) as uncapped (41–59), so the busy GPU does not cause more resets. It decides whether a reset becomes a loop, and how is not yet known. Baseline against high at full GPU load is still not settled within one session. `--max-bitrate 20000` did not help.
- **Next: a third run on Chrome 159**, D (today's settings) and A (baseline) alternating, six starts, CS2 uncapped, with QP, loop and big-frame lines added to the tables. If 159 removes the loops, the answer is "leave it, because Chrome 159 fixes it", perhaps with a prompt to update for sharers on 158. The owner chose not to have the app hint at capping a game's frame rate. Win Chrome and Win Watcher from the second run were removed, Win Spare's invite cancelled, and three invites made into `.owner/invites/real-game-3-<name>`. Linux A runs from 00:31:46 UTC for 118 minutes into `linux-a-5/`. `linux-partner.sh` now writes its readings when stopped, a TERM included.

**2026-11-29, the third run read: Chrome 159 removes the loops.** Pushed as `evidence/windows-2026-11-28-3` (`54dee72`), report `docs/evidence/windows-2026-11-28-3.md`. MONSTRAO's Chrome updater held it on 158 (staged rollout), so the sharer ran portable Chrome for Testing builds: N is 159.0.8154.33 with today's settings, O is 158.0.8127.88 with today's settings, B is 159 with `--codec H264:4200`. Win Watcher stayed on the installed 158.0.8127.89. There were eight clean starts in the order N, O, N, O, N, O, B, B, all with CS2 at `fps_max` 400 and the GPU at 95–96%, on the same demo and tick. Linux A (`linux-a-7`) watched all eight. `freezes.ts`, `spiral.ts`, `qp.ts` and `enc.ts` here, on the report's motion windows, give the same numbers as the report:

| Start | Sharer | Win Watcher match freeze | Linux A match freeze | Loops (s) | QP falls of 10+ | Pacer wait per packet |
| --- | --- | --- | --- | --- | --- | --- |
| 01-n | 159 | 1.2 s (0.4%) | 1.5 s (0.5%) | 0 | 1 | 19 ms |
| 03-n | 159 | 2.2 s (0.7%) | 2.7 s (0.9%) | 0 | 0 | 16 ms |
| 05-n | 159 | 1.8 s (0.6%) | 2.0 s (0.7%) | 0 | 1 | 20 ms |
| 02-o | 158 | 4.2 s (1.4%) | 5.1 s (1.7%) | 0 | 41 | 6 ms |
| 04-o | 158 | 11.0 s (3.7%) | 11.6 s (3.9%) | 7.7 | 47 | 26 ms |
| 06-o | 158 | 4.5 s (1.5%) | 5.4 s (1.8%) | 0 | 42 | 7 ms |
| 07-b | 159, baseline | 0.8 s (0.3%) | 0.8 s (0.3%) | 0 | 156 | 22 ms |
| 08-b | 159, baseline | 1.5 s (0.5%) | 1.6 s (0.5%) | 0 | 136 | 22 ms |

- **The controller's reset is gone in 159.** In O, about 40 times a match, QP falls by 10 or more between two readings, down to 16, the mark of a rebuilt rate controller. In N it falls 0–1 times. There are no loops in N or B. O looped in 04-o, two loops of 3.2 s and 4.5 s (QP about 38, 230–270 KB a frame), which follow a key frame a watcher asked for and huge frames. In O the largest frame on the wire was 744–750 KB, and the worst frame delay was 0.75–1.7 s. In N they were 403–512 KB and 0.37–0.52 s. Win Watcher's mean match freeze is 1.7 s in N against 6.6 s in O, and 29 s in the first run's installed 158.
- **158 looped less today than in runs 1 and 2**: 7.7 s of loops in one start of three, against 5.5–20.7 s in every start before. That could be the Chrome for Testing build (`.88` against the installed `.89`) or chance. It does not change the reading. The QP falls, which are the cause, come at the same rate in O (41–47) as in runs 1 and 2 (41–59), and 159 removes them.
- **Baseline adds nothing on 159.** B freezes as little as N (0.8–1.5 s), but at 4.7 Mbps against 8.4, QP about 40 against 31, and a jitter buffer of 68–89 ms against 37–41. Its QP still swings by 10 or more about 140 times a match, at the cap of 51, yet without loops. So there is no reason to reverse ticket 14's H.264 high.
- **What 159 leaves**: 5–10 short freezes in a 5-minute match, 0.4–0.9% of it, with nothing lost, and no frame above 512 KB. N sends more than O (8.4 against 7.6 Mbps, above target for 107–112 s against 16–26 s), and its packets wait 16–20 ms in the pacer against 6–7 ms. That is below every start of runs 1 and 2. Encode time was about 5.1 ms a frame in every start.
- **The busy GPU's part is left unanswered.** Without the resets there is nothing for it to turn into a loop. On 159 at 95% GPU, freeze time is below what 158 gave with the game capped (1.4–2.6%).
- **Workers Logs** (`.logs/graeae-test-1795957800000-1795961700000.jsonl`, 13:10–14:15 UTC) show one failure. At 13:12:46, about 1 s after the first share went live, Linux A's pull was refused with `not_found_track_error`: the publisher was not sending yet. Its next watch, 5 s later, went live. `docs/media-server.md` records this refusal only for a track just closed (ticket 68), not for one just opened. It has nothing to do with freezes.
- **Cleanup.** Win Chrome (both profiles), Win Watcher and Linux A have been removed from `graeae-test`. No invite from the three runs is still open: each `cancel` got a 404. `owner.ts` reports any 404 as "did not know this device", which is wrong for `cancel`. Linux A was stopped with TERM after its last 10-minute chunk, which already covered the last share.

**2026-11-29, the owner's follow-up: 0 freezes, Chrome 158, Firefox.** The owner wants no freezes at all in normal play. They also asked whether Chrome 158 can be worked around, and whether Firefox works better. So the ticket stays open: "Chrome 159 fixes it" covers the loops but not the hitches that are left.

- **What the 1.2–2.2 s on 159 is.** It comes as 5–8 freezes of 0.18–0.5 s each in a match. 25 of the 26 freezes in the N and B starts had a huge frame (`hugeFrames`: 2.5 times the mean size or more) in the 1.5 s before the watcher counted the freeze. Only 3 had a key frame there, so WebRTC's periodic key frames are not the main cause (scratch `causes.ts` on the sharer and Win Watcher samples). Each N and B start counts one freeze in the first second of motion, where the loading screen turns into the match. That freeze is the test's own scene change. A frame of 200–500 KB takes 0.2–0.5 s to cross at 8–9 Mbps. Chrome counts a freeze once a frame is about 150 ms later than the frame rate allows, so a big P frame on a scene change (a camera cut, say) is one freeze. That is [inferred]: no picture was recorded.
- **Levers not yet tried for those freezes:**
  - Watcher side: `RTCRtpReceiver.jitterBufferTarget`, a playout delay at the watcher that would let a frame arrive up to that much later without a gap, at that much more delay for the share's picture and its sound. Whether it removes Chrome's freezes, and what it does in Firefox, is [unverified].
  - Sharer side: a higher bitrate shortens each large frame's delay. `--max-bitrate 20000` did not help on 158, but that was during loops.
- **Chrome 158.** `docs/research/hardware-encoder-frame-spiral.md` §5 ranks the page's options:
  - Offering only `42e01f` (software OpenH264) or VP8 avoids D3D12, at the CPU cost of 1080p60 in software next to a game.
  - `contentHint` "detail" may stop the resets through zero-hertz mode's constant frame rate. On 158 that uses about half the bitrate, it brings back periodic probing (ticket 20), and it is unproven.
  - `maxFramerate`, `frameRate` constraints, `degradationPreference` and the others do not reach the trigger.
  - 159 has been stable since 24 November, and Chrome updates itself, so a 158 workaround would serve sharers only until the rollout finishes.
- **Firefox.** It has no D3D12 encoder, so it cannot have this bug. But as a sharer it has no screen-share audio at all (`audio-capture.md` §3), and its encoders are software (`capture-rate-and-hardware-encode.md`). A Firefox watcher cannot negotiate H.264 Main or High, so it would need baseline. None of it has been measured on a game.

**2026-11-29, what causes the hitches left on 159** ([research](../../../docs/research/large-frames-chrome-159.md)). Each hitch is one P frame of 230–500 KB, against a median of 13.6 KB. Its packets leave the sharer spread over 170–445 ms, so the frame arrives that late, and Chrome counts a freeze once a gap reaches about 167 ms (the sharer's event log, scratch `rtp.ts EPISODES=1`). There are three stages:

- **The encoder (the gap is in Chrome).**
  - Chrome's D3D12 H.264 path picks one QP per frame from past frames and gives it to the driver as a constant QP. It never sets the driver's maximum frame size (`MAX_FRAME_SIZE`/`MaxFrameBitSize` appear nowhere in the 8154 delegates; checked here). It never re-encodes or drops a frame that came out too big.
  - After a calm stretch, QP sits near 16–22. The first frame of a scene cut then comes out huge [source; the QP link measured].
  - libvpx's real-time VP8/VP9 have exactly this handling. No Chromium bug or CL was found for it. Open CL 8870320 drops frames only after the buffer overflows.
  - No page setting reaches it: bitrate, frame rate, `contentHint`, the codec profile and `degradationPreference` don't [source]. Baseline at half the bitrate still made 390 KB frames [measured].
- **The pacer works as designed.** It sends at 1.1 × the estimate (`kDefaultPaceMultiplierWithSendSideBwe`, checked here), which fits the measured drain of about 12 Mbps. No page API changes it.
- **The watcher works as designed.** The jitter estimator clamps outliers, so it stays at about 37 ms and never makes room for them [source, measured].
- **The one page lever is a watcher delay.** It is `jitterBufferTarget` at a fixed 350–400 ms, set on **both** the share's video and audio receivers so the sound stays in sync. Set on video alone, Chrome realigns the audio at only 80 ms a second [source].
  - 350–400 ms covers every frame delay measured on 159 except two: 437 ms (05-n) and 519 ms (03-n). Those would still hitch, but shorter [inferred].
  - Whether Cloudflare's offer puts the share's audio and video in one sync group is [unverified]. It needs a Windows run.
- **Firefox:**
  - As a watcher it shares libwebrtc's receiver, so it should hitch on the same frames [inferred].
  - As a sharer it encodes with libvpx or OpenH264. libvpx has scene-cut handling, but whether Firefox enables it for a game is [unverified].

## Answer

**Resolved 2026-11-29.** The freezes have two causes, and neither is graeae's code or the watcher's machine.

- **On Chrome 158, the loops.** Chrome 158's D3D12 encoder rebuilds its rate controller whenever the whole-number frame rate changes, which gives QP-16 frames and frame-dropper loops. Chrome 159 fixes this (bug 572902679, `6c5ba76`). In the third run, the watcher froze for 1.2–2.2 s a match on 159, against 4.2–11.0 s on 158, with loops in only one 158 start. No workaround on 158 is worth building ([`hardware-encoder-frame-spiral.md`](../../../docs/research/hardware-encoder-frame-spiral.md), section 5). 159 is reaching users by itself, so there is no update hint.
- **On Chrome 159, what remains.** Single scene-cut frames of 200–500 KB, against a median of 14 KB, sent at 1.1 × the estimate, so they arrive 170–445 ms late ([`large-frames-chrome-159.md`](../../../docs/research/large-frames-chrome-159.md)). They are the cause of 15 of the 20 worst delays in the three 159 matches. The other 5 are runs of 60–130 KB frames sent while the estimate dipped.
  - The gap is in Chrome: its D3D12 H.264 path has no per-frame size cap and no scene-cut handling, which libvpx's real-time VP8 and VP9 have. It is fixable there, and no page setting reaches it. [A bug is drafted](../chromium-bug-d3d12-large-frames.md) for the owner to file.
  - Whether Chrome will fix it, and when, is unknown. CL 8870320, in review, drops overflowing frames but would not cap these.
- **What graeae does: [v1-build 69](../../v1-build/issues/69-a-screen-share-plays-a-little-behind.md).** A watched screen share plays a fixed delay behind, picture and sound together, under 500 ms. The value is the smallest that one MONSTRAO run finds removes the freezes. It hides the late frames from either cause. It does not make the encoder better, and it may not hide the very worst cut (519 ms) under 500 ms. It comes out once Chrome is fixed. The owner rejected sound out of sync and an adaptive delay.
- **Firefox**, from source and not measured on a game:
  - As a watcher, it uses the same libwebrtc receiver, so it should hitch on the same frames, and ticket 69's delay applies to it too.
  - As a sharer, it encodes with libvpx (VP9). libvpx has the scene-cut handling, but whether Firefox's settings turn it on for a game is unverified.
- **Left, noted in the comments above:**
  - one watch refused just after a share went live (`not_found_track_error`), unrelated to the freezes;
  - `pnpm as-owner cancel` reports every 404 as an unknown device.

**2026-12-03, follow-up on the drafted Chromium bug ([draft](../chromium-bug-d3d12-large-frames.md), [research](../../../docs/research/large-frames-chrome-159.md)).** Re-checked against Chromium `main`, Gerrit, and WebRTC:

- **Real, and broader than D3D12 H.264:** the mechanism is still present verbatim on `main` (`d3d12_software_rate_controller.cc` is byte-for-byte identical to M159) [source]. It is an emergent limitation of Chromium's SW-BRC-over-CQP hardware encoder design (`D3D12`, `MFVEA`, and `VA-API` all share `H264RateController` in CQP with no pre-encode pixel inspection or post-encode recode; libvpx's overshoot recode lives in its software encoders, not `VP9RateControlRTC`).
- **Draft corrected (`kCamera`, not `kDisplay`; component `Internals>Media>Video`):** graeae's `contentHint = "motion"` maps to `ContentHint::kFluid` → `is_screencast = false` → `ContentType::kCamera` (max QP 51, not 35) [source], confirmed by `01-n`/`03-n`/`05-n` reaching QP 44.7–48.6 and `07-b`/`08-b` reaching 51.0 [measured]. The spike affects both `kCamera` and `kDisplay` (both share min QP 16 and no per-frame cap).
- **Nobody upstream is working on it:** CL 8870320 (crbug 583357778, `Internals>Media>Video`) is still `NEW` with no review activity since 2026-11-29 and only drops pre-encode on `buffer_left == 0` (`kCamera`) or predicted HRD overflow (`kDisplay`), which will not catch unseen scene cuts. No other open Chromium or WebRTC CL targets scene cuts, recoding, or `MaxFrameBitSize` [doc].
- **Fix size and outlook:** a flag-gated single post-encode recode for `require_low_delay` in `D3D12VideoEncodeH264Delegate` (with QP logic in `H264RateController`) is a local ~80–150 LOC addition (+ tests) because `Encode()` currently syncs before committing the DPB; GPU scene-cut detection (~300–800 LOC) or leaving CQP for hardware CBR + `MaxFrameBitSize` would be architectural changes [source + inferred]. Filing the bug alone is unlikely to be fixed quickly unless framed around lower-bitrate WebRTC calls (0.5–1.5+ s stalls at 2–4 Mbps); asking OWNERS on the bug whether they would take a flag-gated single-recode CL is the best path if we want to push a fix.


**2026-12-04, the evidence branches are gone.** Before v0.1.0 the `evidence/windows-2026-11-2*` branches were deleted from the public repo. Their reports are in `docs/evidence/` (without the raw files, which also held a Windows username). The raw readings, WebRTC event logs and the CS2 scripts (`scripts/real-media/windows-cs2-*.mjs`, `windows-cs2.cfg`, `windows-refresh.ps1`) are in the owner's local git bundle `.logs/evidence-branches.bundle`. A later run that wants the scripts restores them with `git fetch .logs/evidence-branches.bundle` and checks them for personal details before committing.
