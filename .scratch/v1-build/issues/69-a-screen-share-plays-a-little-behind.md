# 69: A watched screen share plays a little behind, picture and sound together

**What to build:** each watcher plays a screen share's picture and screen audio a fixed delay behind, the same for both, so a late frame arrives before it is due instead of freezing the picture. Start at 400 ms. One MONSTRAO run then picks the smallest value that removes the freezes, under 500 ms. Webcam shares are not delayed.

**Why:** on Chrome 159, a watcher still froze for 1.2–2.2 s in a 5-minute match of CS2 ([A watcher freezes on a real game](../../share-reliability/issues/17-a-watcher-freezes-on-a-real-game.md)). The cause ([research](../../../docs/research/large-frames-chrome-159.md)):

- Chrome's D3D12 H.264 encoder has no per-frame size cap. The first frame of a scene cut after calm content comes out at 200–500 KB, against a median of 14 KB.
- The pacer sends it at 1.1 × the estimate, so it arrives 170–445 ms late. Every frame behind it waits.
- The watcher's jitter buffer stays at about 37 ms, so a gap of about 167 ms or more counts as a freeze.

The fix belongs in Chrome. A [bug is drafted](../../share-reliability/chromium-bug-d3d12-large-frames.md) for the owner to file. No sender setting caps one frame. The delay is the one lever a page has, and it costs latency. The owner set the limits:

- the sound stays in sync with the picture, so it is delayed too;
- the delay stays under half a second;
- the smallest value that removes the hitches wins;
- the change stays small, since the real fix is Chrome's. It is one constant, set in one place.

Each frame's lateness in the three 159 matches had a p99 of 221–241 ms and a worst of 370, 437 and 519 ms. About 350–400 ms should leave only the worst cut or two, and those hitch for less time than today. That is inferred from per-frame send times. The run measures it.

Spec: [Encoding and quality](../spec.md#encoding-and-quality).

Status: ready-for-human

Blocked by: none

- [x] **The delay (`src/app/lib/media/`).**
  - A constant `WATCH_DELAY_MS` (400 until the run below says otherwise), with a comment linking this ticket and ticket 17.
  - `pull()` in `browser.ts` sets `receiver.jitterBufferTarget = WATCH_DELAY_MS` on **both** receivers of a screen share, the video one and the audio one when there is audio. A webcam share's receivers keep `null`. `pull` learns the share's kind from `takePull` in `room-client.svelte.ts`, which has it on the `LiveShare`. `MediaClient.pull` and `fake.ts` take the same argument.
  - Set both receivers, not only the video one. With only the video delayed, Chrome moves the audio by at most 80 ms a second, and only when the media server's offer groups the two in one sync stream ([research](../../../docs/research/large-frames-chrome-159.md), "A/V sync, settled").
  - Set them right after `setRemoteDescription`, before the first frame. A reused transceiver must not keep a previous share's value: set it, or set it back to `null`, on every pull.
  - Guard with `"jitterBufferTarget" in receiver`. Firefox has it since 115.
- [x] **The log.** The watcher's `stats` line gives the received sound's mean `jitterBufferMs` too, as video's already does. Then a deployed run shows both sides sitting near the delay. Update `src/shared/log.ts`'s list and its daily estimate if the line grows.
- [x] **Tests on the fakes.** In the loopback (`test/loopback`, the real media client in Chromium):
  - after watching a screen share with screen audio, both receivers' `jitterBufferTarget` is `WATCH_DELAY_MS`;
  - after watching a webcam share, it is `null`;
  - after a webcam share reuses a transceiver that carried a screen share, it is `null` again;
  - a `stats` line carries the audio's `jitterBufferMs`.
- [x] **`scripts/real-media/`: a `delay <ms>` command.** It sets `jitterBufferTarget` on every receiver of the member's receiving connection, live, and `delay` with no value puts back graeae's own. `page.js` already wraps the connections for `sample`. The run below uses it to try values on one share without a new build.
- [x] **The spec.** Add a line to [Encoding and quality](../spec.md#encoding-and-quality) saying that a watched screen share plays `WATCH_DELAY_MS` behind, picture and sound together, and why (ticket 17), and that a webcam share does not.
- [x] **On `graeae-test`.** Deploy, then on this server: Linux A watches a `scripts/real-media/` share with sound. Its `stats` lines show video and audio `jitterBufferMs` both near the delay. Its `sample` shows `jitterBufferMinimumDelay` at the delay on both receivers. Log the media server's offer `a=msid` lines once, by hand, to record whether audio and video share a stream id. This tells whether Chrome's own A/V sync is in play. It does not change the build, since both receivers are set either way. *(The target delay sits at the delay, not the minimum: see the comment of 29 November.)*
- [ ] **The MONSTRAO run (`ready-for-human` for this step).** Write its prompt in this ticket's comments, from [ticket 17's prompt](../../share-reliability/issues/17-a-watcher-freezes-on-a-real-game.md#prompt-for-monstrao), with Linux A watching as there. The run:
  - one share of the same CS2 demo in Chrome 159, run 1 as today (no options);
  - Win Watcher replays the match from the marker four times, with `delay 0`, `250`, `350` and `450` in turn, 5 minutes each;
  - per value: freezes, freeze seconds, and the watcher's video and audio `jitterBufferMinimumDelay`;
  - a clap test by eye at the chosen value, for sync: a gunshot heard against its flash on screen;
  - `chrome://version`'s variations;
  - if `450` still freezes, one more pass at `500`;
  - each pass pushed as its own start folder, laid out as `scripts/evidence/read.ts` says (`timing.json` with the pass's `motionStart`, both members' samples, the event log), so `pnpm evidence freezes` and `frames` read it here.

  Then set `WATCH_DELAY_MS` to the smallest value with no counted freeze. If none clears them, use the value that leaves the fewest freeze seconds, and record that the worst cuts still hitch. Deploy, and comment here with the table.
- [x] **Firefox, only if it costs nothing extra.** A Linux Firefox watcher of a `scripts/real-media/` share reads back `jitterBufferTarget` as the delay on both receivers. This is recorded only, as Firefox off Windows is best effort.

**Out of this ticket:**

- An adaptive delay (start low, rise after a freeze, decay later). Every change stretches the sound, and it saves latency only on calm shares.
- Any sender change: bitrate, codec or frame rate. None caps a frame (ticket 17).
- A note to watchers about the delay.

Take the delay out once a Chrome fix lands for the drafted bug. Ticket 17 keeps the link.

## Comments

**2026-11-29, built and checked on `graeae-test`.** Commits `43600e8` and the one after it, on `v1-build`. `graeae-test` runs version `29272281-360c-4e8e-bc58-96cc89533c6a`, built from `43600e8`. The second commit touches only `scripts/` and docs.

- **What changed.**
  - `src/app/lib/media/watch-delay.ts` holds `WATCH_DELAY_MS` (400) and `watchDelay(kind)`. `kind` is `null` for a webcam share.
  - `BrowserMediaClient.pull(offer, kind, video, audio?)` sets `jitterBufferTarget` on each receiver right after `setRemoteDescription`, on every pull. `takePull` passes `share.kind`, and `fake.ts` takes the same argument.
  - A received sound's `stats` line gives `jitterBufferMs`. `log.ts`'s list and estimate say so.
  - `delay [<ms>]` is a `member.ts` command. `sample` records `jitterBufferTargetDelay` and `jitterBufferMinimumDelay`, and `pnpm evidence freezes` reads both, for the picture and the sound: `jbMs`, `targetJbMs` and `minJbMs`.
  - The spec has a line in Encoding and quality. `docs/media-server.md` has an entry for the offer.
- **The tests.** The loopback has three new journeys: a screen share with sound reads back `WATCH_DELAY_MS` on both receivers, and the sound's `stats` summary has a `jitterBufferMs`; a webcam share reads `null`; a webcam share on the screen share's reused section reads `null` again. `test/stats.test.ts` checks the sound's mean against a worked example. `pnpm test` passes: 545 Workers tests and 76 browser journeys.
- **On `graeae-test`** (`scripts/real-media/repro-69.ts`). A sharer shares a tab with a tone and its audio on, and Linux A watches it. The run has three phases of 40 s, each read over its last 30 s: graeae's own delay, then `delay 250` set live, then `delay` back. Chromium on Linux, two runs; the second run's readings, in ms:

  | Phase | Read back | Sound: mean, target, minimum | Picture: mean, target, minimum |
  | --- | --- | --- | --- |
  | graeae's own | 400, 400 | 395, 400, 40 | 380, 388, 15 |
  | `delay 250` | 250, 250 | 258, 250, 40 | 230, 238, 14 |
  | `delay` | 400, 400 | 394, 400, 40 | 380, 388, 16 |

  Workers Logs for 17:10–17:18 UTC (`.logs/graeae-test-1795972200000-1795972680000.jsonl`) has the watcher's `stats` lines at 392–397 ms for the sound and 376–381 ms for the picture under graeae's delay, both runs, and 258–266 and 230–231 under 250.
- **The ticket's minimum-delay expectation was wrong.** `jitterBufferMinimumDelay` leaves out what a page's `jitterBufferTarget` adds, so it shows what the network alone needs: 40 ms for the sound and 15 ms for the picture here, whatever the target [source: W3C webrtc-stats, measured]. `jitterBufferTargetDelay` and the mean delay sit at the target, and they are what `repro-69.ts` checks. On MONSTRAO the minimum still matters: it tells whether a value covers the frames that arrive late.
- **The offer gives the sound and the picture different stream ids.** In both runs, video `a=mid:0` and audio `a=mid:1` each had their own `a=msid`, with new ids each time. So Chrome's own A/V sync never pairs them, and only the equal targets keep the sound with the picture [measured]. Recorded in `docs/media-server.md`.
- **Firefox 160 on Linux** watched the same share (`repro-69.ts --firefox`, exit 0). It read back 400 on both receivers, 250 after `delay 250`, and 400 again. Its sound held 385–394 ms and its picture 387–388 ms, and its own `stats` lines agree [measured].
- **Cleaned up.** The sharer and both Linux A members were removed. Their invites were used, and their files deleted. The virtual display is stopped.
- **What is left.** The MONSTRAO run picks the value, under `## Not yet known` with its prompt. The clap test checks sync by ear and eye, which no agent can do. It moves to after the redeploy, at the chosen value, on any device but MONSTRAO, so the watcher's sound cannot loop back into the share. Linux A runs graeae's own 400 throughout, since `delay` reaches only Win Watcher. So it gives four more matches at 400 to set against Win Watcher's.

## Not yet known

**The value: one MONSTRAO run.** This takes about an hour on MONSTRAO.

- [ ] Let a session here push `v1-build`, since the prompt checks out `origin/v1-build`.
- [ ] Tell a session on this machine (MONSTRINHO) that MONSTRAO is free. That session:
  - makes four invites into "Windows evidence" with `pnpm as-owner invite` (Win Chrome, Win Watcher, Win Spare and Linux A), and gives the first three to you in chat;
  - starts Linux A as a tracked task: `scripts/real-media/linux-partner.sh --no-share --minutes 90 --url-file <Linux A's invite> --out .logs/real-game-<date>/linux-a`;
  - says when Linux A is in the room.
- [ ] Open a fresh agent on MONSTRAO, paste the prompt below with the three invites filled in, and say here when it has pushed.
- [ ] Then a session here reads each pass with `pnpm evidence freezes <pass>... --linux-a <dir>` and `frames`. It sets `WATCH_DELAY_MS` to the smallest value with no counted freeze. If none clears them, it takes the value with the fewest freeze seconds and records that the worst cuts still hitch. It deploys and comments here with the table, and removes the four members.

> You are on MONSTRAO, my Windows desktop, in a fresh session. In the graeae repo, run `git fetch origin`, check out `origin/v1-build`, and `pnpm install`. You take readings of a CS2 window shared through graeae's test instance, `https://graeae-test.cloudflare-item736.workers.dev`, to find how far behind a watcher must play a screen share so that its picture never freezes. You decide nothing and change nothing in graeae's code. You need nothing from any earlier session: everything is below or in the repo.
>
> **What is known.** Read `.scratch/v1-build/issues/69-a-screen-share-plays-a-little-behind.md` first, all of it, then the third earlier run's report: `git show origin/evidence/windows-2026-11-28-3:docs/evidence/windows-2026-11-28-3.md`. On Chrome 159, a 5-minute CS2 match still froze a watcher for 1.2–2.2 s. Chrome's encoder sometimes makes one frame of 200–500 KB on a scene cut, and that frame arrives 170–445 ms late. The instance now plays a watched screen share 400 ms behind, picture and sound together. This run tries 0, 250, 350 and 450 ms on one share, at Win Watcher only.
>
> **Rules.**
> - Never touch my own browser profiles: every browser you start gets its own user-data-dir. Delete them at the end.
> - Never write an invite address, a cookie or anything from `/setup` into a file you push. `member.ts` prints the invite address once when it joins: drop those lines.
> - Never share the entire screen. Share only CS2's window.
> - Keep sound quiet: CS2's own volume at 0.08, and mute the watcher's playback.
> - Never join an online CS2 server. Play the demo only.
>
> **Tools.** `scripts/real-media/member.ts` (`pnpm real-media`) drives one member in a real browser, through typed or piped commands, one per line. Its header lists every option and command. Set `GRAEAE_CHROMIUM=<path to chrome.exe>` to choose the Chrome. Each member joins with `--url <invite>` and `--name <label>`. The ones you need:
> - `--pick "<window title>"` makes the picker choose that window by itself.
> - `--chromium-arg <flag>` passes a flag to Chrome, such as `--webrtc-event-logging=<folder>`.
> - `--webcam fake` gives a generated camera.
> - The commands: `share screen`, `stop screen`, `watch "<name>" screen`, `sample <ms>` and then `unsample <file>` (every reading, one JSON a line), `statslines <file>` and `eval <js>`.
> - `delay <ms>` sets the watcher's delay live, on both the picture and the sound, and prints each receiver's `target`. `delay` alone puts back graeae's own, 400.
>
> The scripts the third run wrote for CS2 and its readings are on its branch. Bring them in with `git checkout origin/evidence/windows-2026-11-28-3 -- scripts/real-media/windows-cs2-capture.mjs scripts/real-media/windows-cs2-control.mjs scripts/real-media/windows-cs2-metrics.mjs scripts/real-media/windows-cs2-report.mjs scripts/real-media/windows-cs2-rtp.mjs scripts/real-media/windows-cs2.cfg scripts/real-media/windows-refresh.ps1`. Do not take that branch's `member.ts` or `page.js`: `v1-build`'s are newer and hold `delay`.
>
> **The members**, in the room "Windows evidence". Each invite works once, and given the same invite again, `member.ts` rejoins with the same profile:
> - Win Chrome shares: `<invite>`
> - Win Watcher watches: `<invite>`
> - Win Spare replaces either if its invite goes wrong: `<invite>`
>
> **Chrome.** Win Chrome must run Chrome 159. If the installed Chrome is still 158, use the portable Chrome for Testing 159.0.8154.33, as the third run did, with a profile of its own. Win Watcher uses the installed Chrome. Record both exact versions, and save `chrome://version`'s whole page for each, its variations included. Also record the GPU driver and the Windows build.
>
> **Linux A** is in the room from my Linux machine. It watches Win Chrome's screen share by itself, at graeae's own delay throughout, and it records what it receives. It shares nothing. If it is not in the room, tell me once and go on without it.
>
> **CS2**, as in the third run:
> - Use the demo `spirit-vs-furia-m1-ancient.dem`, from tick 12748.
> - Start CS2 yourself with `steam.exe -applaunch 730 -console`, in fullscreen windowed at 1920x1080. The display is at 120 Hz. Graphics are Custom, 4x MSAA, V-Sync off and NVIDIA Reflex on. `fps_max` is 400 (menu cap 200), and the volume is 0.08.
> - Open the console, type `playdemo spirit-vs-furia-m1-ancient` and close the console. Then seek to tick 12748 with a bound key (`demo_gototick 12748`), at normal speed. Make sure the console is closed before the motion starts.
> - At the end, restore the display to 144 Hz and CS2's volume to 0.636002.
>
> **The run: one share, four passes.**
> 1. CS2 is on its main menu. Start Win Chrome with `--chromium-arg=--webrtc-event-logging=<a folder of the run's own>`, and Win Watcher with `--webcam fake`. In Win Watcher, hold a camera open without sharing it, so that Chrome names its decoder: `eval navigator.mediaDevices.getUserMedia({ video: true }).then((s) => (window.__heldCamera = s, "held"))`.
> 2. Start `nvidia-smi --query-gpu=timestamp,utilization.gpu,utilization.encoder,utilization.decoder,memory.used --format=csv -l 1` into a file, and `sample 250` in both members.
> 3. Win Chrome shares CS2's window (`--pick "Counter-Strike 2"`, or the window's exact title), with audio on as graeae has it. Win Watcher watches it. Write down the UTC second the share went live (`shareStart`).
> 4. 2 minutes on the menu, untouched. Then start the demo.
> 5. **Four passes**, in this order: `delay 0`, `delay 250`, `delay 350`, `delay 450`. For each pass:
>    - In Win Watcher, run the `delay` command and keep its output in the report. Check that both targets read the value.
>    - Wait 20 s, so that the buffer settles.
>    - Seek to tick 12748. Write down the UTC second the motion began (that pass's `motionStart`), and let it play for 5 minutes from then.
>    - If Win Watcher's watch reconnected during the pass, run the same `delay` again, write down the UTC time, and play that pass again from the tick.
> 6. Save Win Watcher's `statslines` to a file. If any line for the received picture (`"direction":"in"`, `"kind":"video"`) in the `450` pass gives `freezes` above 0, add a fifth pass at `delay 500`.
> 7. Stop the share and write down `shareStop`. `unsample` both members, save Win Chrome's `statslines`, and stop `nvidia-smi`.
>
> **Laid out as `scripts/evidence/read.ts` says.** It is one share, but each pass is its own start folder: `docs/evidence/windows-<YYYY-MM-DD>/<NN>-delay-<ms>/`. Each folder holds:
> - `timing.json`, with the share's `shareStart` and `shareStop` and that pass's `motionStart`;
> - `sharer-samples.jsonl` and `watcher-samples.jsonl`, the whole share's readings;
> - `event-logs/` with the run's event log.
>
> Copy the same files into every folder: git stores an identical file once. Then run `pnpm evidence freezes <every folder>` and `pnpm evidence frames <every folder> --episodes` yourself.
>
> **Record, per pass**, in one table:
> - the `delay` output;
> - Win Watcher's freezes and freeze seconds in the match;
> - the picture's and the sound's jitter buffer, as `freezes` prints them: `jbMs` (waited), `targetJbMs` (aimed for) and `minJbMs` (what the network alone needed);
> - frames received, decoded and dropped, packets lost, `nack` and `pli`;
> - the worst frame lateness and the episodes over 100 ms late, from `frames`.
>
> **The report.** On a branch `evidence/windows-<YYYY-MM-DD>` from `origin/v1-build` (add `-2` if it exists), write `docs/evidence/windows-<YYYY-MM-DD>.md`. It holds:
> - the versions above, with `chrome://version`'s pages beside it;
> - the demo and tick;
> - the table;
> - the UTC times of the share and of every pass, so the Linux machine can pull its logs;
> - a closing list of what could not be done, and why.
>
> Put the start folders, the `statslines` and the `nvidia-smi` file beside it, under 50 MB in all. Push the branch, open no pull request, and tell me in one line that it is pushed.
>
> **Clean up.** Quit CS2, close every browser you started, and delete the user-data-dirs and any portable Chrome you added. Leave the members on `graeae-test`.

**Sync, once the value is deployed.** The owner, on any device but MONSTRAO (a phone will do): watch a screen share of a game or a video with sound. Pick a moment where a sound and its picture go together, such as a gunshot and its flash, or a clap. Say whether they go together.

**2026-11-29, the run handed over.** The owner said MONSTRAO is free. The prompt above is on origin as `e6fe008`. Four invites into "Windows evidence" are in `.owner/invites/69-<name>`: Win Chrome, Win Watcher and Win Spare, given to the owner in chat inside the filled-in prompt, and Linux A. Linux A runs as a tracked task, `linux-partner.sh --no-share --minutes 118`, from 19:01:57 UTC until about 21:00, into `.logs/real-game-2026-11-29/linux-a/`, and was in the room at 19:02:01. If the run outlasts it, it is restarted into `linux-a-2` with the same invite.
