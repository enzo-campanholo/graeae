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

Status: resolved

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
- [x] **The MONSTRAO run (`ready-for-human` for this step).** Write its prompt in this ticket's comments, from [ticket 17's prompt](../../share-reliability/issues/17-a-watcher-freezes-on-a-real-game.md#prompt-for-monstrao), with Linux A watching as there. The run:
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

**2026-11-29, the MONSTRAO run's prompt.** About an hour on MONSTRAO. These were the steps:

- [x] Push `v1-build`, since the prompt checks out `origin/v1-build`.
- [x] The owner tells a session on this machine (MONSTRINHO) that MONSTRAO is free. That session:
  - makes four invites into "Windows evidence" with `pnpm as-owner invite` (Win Chrome, Win Watcher, Win Spare and Linux A), and gives the first three to the owner in chat;
  - starts Linux A as a tracked task: `scripts/real-media/linux-partner.sh --no-share --minutes 90 --url-file <Linux A's invite> --out .logs/real-game-<date>/linux-a`;
  - says when Linux A is in the room.
- [x] The owner opens a fresh agent on MONSTRAO, pastes the prompt below with the three invites filled in, and says here when it has pushed.
- [x] A session here reads each pass with `pnpm evidence freezes <pass>... --linux-a <dir>` and `frames`. It sets `WATCH_DELAY_MS` to the smallest value with no counted freeze. If none clears them, it takes the value with the fewest freeze seconds and records that the worst cuts still hitch. It deploys, comments here with the table, and removes the four members.

> You are on MONSTRAO, my Windows desktop, in a fresh session. In the graeae repo, run `git fetch origin`, check out `origin/v1-build`, and `pnpm install`. You take readings of a CS2 window shared through graeae's test instance, `https://graeae-test.<subdomain>.workers.dev`, to find how far behind a watcher must play a screen share so that its picture never freezes. You decide nothing and change nothing in graeae's code. You need nothing from any earlier session: everything is below or in the repo.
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

**2026-11-29, the run handed over.** The owner said MONSTRAO is free. The prompt above is on origin as `e6fe008`. Four invites into "Windows evidence" are in `.owner/invites/69-<name>`: Win Chrome, Win Watcher and Win Spare, given to the owner in chat inside the filled-in prompt, and Linux A. Linux A runs as a tracked task, `linux-partner.sh --no-share --minutes 118`, from 19:01:57 UTC until about 21:00, into `.logs/real-game-2026-11-29/linux-a/`, and was in the room at 19:02:01. If the run outlasts it, it is restarted into `linux-a-2` with the same invite.

**2026-11-29, the run read: `WATCH_DELAY_MS` is 250.** Pushed as `evidence/windows-2026-11-29` (`f01d2e4`), report `docs/evidence/windows-2026-11-29.md`. The share was one CS2 window share from Chrome for Testing 159.0.8154.33, watched by Win Watcher in the installed Chrome 158.0.8127.89. The demo was replayed from tick 12748 five times, at `delay 0`, `250`, `350`, `450` and, since 450 still counted a freeze, `500`. Each pass's `delay` read back the value on both receivers. Linux A (`.logs/real-game-2026-11-29/linux-a/`) watched every pass at the deployed 400. MONSTRAO pushed with its pre-push hook skipped, since it has no `nix-shell`; the branch holds evidence only. `pnpm evidence freezes` and `frames` here give the report's numbers. Each match was 300 s:

| Delay at Win Watcher | Win Watcher freezes / s | at the seek | at a capture gap | on late frames | Linux A (400) freezes / s | Worst frame lateness | Picture buffer, sound buffer |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 0 | 6 / 1.6 | 1 | 0 | 5 (1.3 s) | 1 / 0.3 | 427 ms | 42, 32 ms |
| 250 | 1 / 0.3 | 1 | 0 | 0 | 1 / 0.3 | 402 ms | 227, 247 ms |
| 350 | 1 / 0.3 | 1 | 0 | 0 | 1 / 0.3 | 424 ms | 325, 360 ms |
| 450 | 2 / 0.5 | 1 | 1 | 0 | 2 / 0.5 | 356 ms | 426, 446 ms |
| 500 | 1 / 0.3 | 1 | 0 | 0 | 1 / 0.3 | 392 ms | 476, 500 ms |

- **What each freeze was.** Each freeze was placed by when the watcher's freeze counter rose in the 250 ms samples, set against the sharer's capture timestamps in its event log. The capture timestamps were read with a scratch script over `eventlog.ts`.
  - **At the seek.** Every pass counted one freeze of 0.28–0.31 s at both watchers, 0.5–1.5 s after its `motionStart`. At each seek the capture gave no frame for 278–289 ms, and the sharer sent 1–7 frames in that quarter second. CS2 stops drawing while `demo_gototick` seeks. The source had the gap itself, so no delay fills it [measured]. It belongs to the test, as the scene change at the start of each earlier run's motion did (ticket 17).
  - **At 19:32:19.** The capture gave no frame for 177 ms, in the middle of the match, and both watchers counted a freeze of 0.19–0.22 s. The sharer had nothing to send then. That is the game or the capture stalling, not the network [measured].
  - **On late frames, at 0 only.** The five freezes match the episodes of 239–499 KB frames, which left the sharer 301–427 ms late (19:17:01, 19:17:07, 19:18:40, 19:20:31, 19:20:36). Linux A, at 400, did not freeze at any of them [measured].
- **So 250 is the smallest value that removed every freeze the network caused.** It is what the ticket's rule picks. The freezes left are gaps in the picture the sharer captured, and they come at every value. At 250, 350 and 500 they total 0.3 s, all of it the seek.
- **The margin is thinner at 250.** This match's worst frames were 356–427 ms late, and 250 took a 402 ms frame without a freeze. Ticket 17's third run had one frame 519 ms late (03-n). Chrome counts a freeze once a frame is shown about 150 ms later than the frame rate allows. By that measure, 250 covers frames up to about 400 ms late, and 350 up to about 500 [inferred: one match, and the arithmetic, not a measured 519 ms frame]. So the worst cut of a rougher match may still hitch at 250, but for less time than with no delay. If that shows on a real evening, 350 is the next value to try.
- **The picture plays slightly ahead of the sound.** At each value, the picture's buffer sits 10–25 ms under the target, and the sound's sits at it. The same holds on Linux, in Chromium (231 against 244 ms) and in Firefox. So the picture leads the sound by about 15–20 ms [measured]. The owner's sync check below judges whether that shows.
- **Deployed.** `graeae-test` runs version `c2dcf137-edfd-415f-af4b-55ef04426b23`, with `WATCH_DELAY_MS` at 250. `repro-69.ts --try 400` on it, with Chromium on Linux, passed (exit 0, `.logs/repro-69-20261129T200426Z`):
  - both receivers read back 250, with the sound's mean at 244 ms and the picture's at 231;
  - `delay 400` moved them to 391 and 380 ms;
  - `delay` brought them back to 266 and 230 ms.

  The loopback passes at 250.
- **Cleaned up.** Win Chrome, Win Watcher, Linux A, and the deploy check's two members were removed from `graeae-test`. Win Spare's invite was cancelled, and every invite file deleted. Linux A was stopped with TERM at 20:00:21, after the share had ended at 19:42:17, and it wrote its last samples.

**2026-11-29, sync measured: the watcher's sound comes about 100 ms after its picture, at every delay.** The owner asked for a measurement in place of their flash-and-gunshot check. `scripts/real-media/sync-69.ts` makes one on `graeae-test` (`c2dcf137`, 250), with Chromium on Linux:

- Two virtual desktops, each with its own sound server. The sharer shares a tab of `content.html`'s new `sync` kind. It shows a white flash and a beep together once a second, with a quiet hum between, and plays it on its own speakers too.
- One ffmpeg records both desktops on one clock: the middle of the picture at 120 fps, and each desktop's sound a millisecond at a time.
- On each desktop, it reads where each beep starts against its flash. The sharer's own screen and speakers are the reference: the watcher's figure minus the sharer's takes out what the page and the recording add.
- `desktop.sh` now keeps each sound server off the session bus, so a second desktop's server can start.

Each row is one phase of 30–40 beeps, and every number is a median. "Sound after picture" is the watcher's figure minus the sharer's, and positive means the sound comes later. Run with the hum: `.logs/sync-69-20261129T210404Z` and `…210558Z`; the runs before the hum in `…203929Z`, `…205153Z` and `…205933Z`.

| Watcher's targets: picture, sound | Sound after picture | Sharer to watcher: picture, sound | Watcher's buffers, mean: picture, sound (+ its playout) |
| --- | ---: | --- | --- |
| 250, 250 (graeae now) | +95 ms (+82 to +111 without the hum) | 242, 337 ms | 230; 257 + 40 ms |
| 0, 0 (graeae before ticket 69) | +98 to +102 ms | 29–30, 128–131 ms | 2; 49–50 + 40 ms |
| 400, 400 | +74 ms (no hum) | 400, 474 ms | — |
| **250, 150** | **+0.4 ms** (−10 without the hum) | 244, 247 ms | 229; 165 + 40 ms |

- **This gap was there before this ticket.** At delay 0 the sound already came about 100 ms after the picture. The delay leaves it about the same [measured].
- **The 15–20 ms in the comment above was too small.** It compared the two jitter buffers alone. The sound also spends about 40 ms in playout after its buffer, which `media-playout`'s `totalPlayoutDelay` reports. Its buffer's mean sits 7–44 ms over its target (the most when the sound falls silent between beeps). The picture's buffer sits 10–20 ms under its own target. With the buffers and playout, the watcher alone accounts for about 70 of the 95 ms. The other ~25 ms is somewhere else on the way: the sharer's tab capture or the watcher's drawing [inferred].
- **Chrome's own A/V sync does not help here.** With `--group`, the media server's offer is rewritten so the sound and the picture share one stream id. At delay 0, Chrome then holds the picture to meet the sound, to within 1.5 ms. With a target on either receiver, it misses by −30 to +67 ms, and up to half the watcher's flashes go missing [measured, `…204253Z`, `…204516Z`, `…205014Z`].
- **A sound target 100 ms under the picture's lines them up on Linux.** The picture keeps its 250 ms against late frames, and the sound arrives 90 ms sooner than now. A sound early by more than about 45 ms is noticed sooner than one late by 100, and Windows' playout delay is unmeasured. So a fixed 100 ms could leave the sound early there [inferred, from ITU-R BT.1359's thresholds].
- **Cleaned up.** Sharer69 and Linux A were removed from `graeae-test`, their invite files deleted, and both desktops stopped.

**2026-11-29, sync rechecked and fixed: the gap was about half what the comment above says, and the watcher now steers the sound to just after the picture.** The owner asked whether the measurement was right, whether ticket 69 caused the gap, and for a fix that never plays the sound early. Details, runs and sources are in [the research](../../../docs/research/av-sync-watched-share.md), sections 8 and on.

- **The +95 overstated the gap by about 45 ms.** The reference was the sharer's own screen, and its content tab's beep is heard 15–20 ms before its flash shows. `scripts/real-media/sync-p2p.ts` has the watcher's Chromium play a WebM whose flash and beep are together. That file reads +13 to +26 ms on the watcher's desktop, which is d +41 to +49. Against it, the sound came about 45–58 ms late through Cloudflare at 250, and the fixed 150 above would have left it about 50 ms early [measured].
- **Ticket 69 did not cause it.** It was +98 to +113 at delay 0, as before. Shared straight from one Chromium to another, with no graeae and no Cloudflare, it was d +88 [measured].
- **Where it comes from.** At the watcher, the sound's jitter buffer holds more than the picture's, and its device adds about 40 ms. Chrome lines up sound and picture only within one stream, and Cloudflare's offer gives each its own, with no API field to change that. LiveKit, mediasoup and Janus keep them in one stream, so Chrome's lip sync does it [source].
- **Grouping was tried and dropped.** Rewriting the sound's `a=msid` to the picture's, then steering by `estimatedPlayoutTimestamp`, held on the direct path. Through Cloudflare, Chrome's own lip sync then raised the picture to 267–350 ms, and the steering followed it (`.logs/sync-69-20261129T222425Z`) [measured].
- **The fix (`watch-delay.ts`, `browser.ts`), revised in the next comment.** The offer is left as Cloudflare wrote it. The picture keeps `WATCH_DELAY_MS` and is never moved. The sound starts at 250 too, which is late and so safe. Each second, the tab reads the receiving connection's `getStats()` and works out how much longer the sound took than the picture over that second: its jitter buffer plus its device (`media-playout`) against the picture's jitter buffer (`soundAfterPicture`). It then moves the sound's `jitterBufferTarget` half way to `SOUND_AFTER_MS` (35) over the picture's (`soundDelay`), with a ±5 ms dead band and never more than 150 ms from 250. The 35 covers what the statistics cannot see, so the sound lands just after where a file's does. With no reading, the sound stays where it is. `test/watch-delay.test.ts` covers the two functions. The loopback checks that in Chromium the picture stays at 250 and the sound settles within 10 ms of 35 after it.
- **Measured on `graeae-test` (`06bf8ef2`), Chromium on Linux, three phases of 45 s (`.logs/sync-69-20261129T223424Z`).** The sound's target settled at 216–231, and the picture stayed at 250–268 ms from the sharer. The watcher's sound came +28 to +32 ms after its picture (median). Against the file, that is 2–19 ms late and never early [measured].

**2026-11-29, the steering at other delays, judged and reviewed.** The owner asked whether the fix holds if the delays were different, and for a judge and the two reviews. Details are in [the research](../../../docs/research/av-sync-watched-share.md), section 8.

- **The bounds followed 250, not the picture.** `soundDelay` kept the sound within 150 ms of `WATCH_DELAY_MS`. With the picture at 100, its floor went under 0, which the browser refuses and the tab swallowed. It now takes the picture's current `jitterBufferTarget`, and keeps the sound between `SOUND_UNDER_MOST_MS` under it (80, then 50 after the spec review below), never under 0, and `SOUND_OVER_MOST_MS` (150) over it. Everything else was already relative to the picture.
- **A judge called the fix acceptable with changes, so it now leans late.** Its alternative was to do nothing, since the gap was there before the ticket. The four changes:
  - a sound sooner than 35 moves all the way up at once, and a later one comes down half way;
  - the sound goes no more than `SOUND_UNDER_MOST_MS` under the picture;
  - a silent second (under -60 dBFS, from inbound-rtp `totalAudioEnergy`) is no reading, since over silence the sound's buffer holds more than it does once there is something to hear;
  - the comments and the research say what the loopback cannot check.
- **Chromium 158 reads a received sound as silent while nothing plays it unmuted.** So the steering holds while a watcher has the share muted. The loopback's earlier steering journeys had played the share muted, and steered on silence. They now play it unmuted, under `--autoplay-policy=no-user-gesture-required`.
- **The tests.** `test/watch-delay.test.ts` adds a silent and a heard second, the lean-late rule, and the bounds with the picture at 400, 50 and 0. The loopback steers with the picture at 100, 250 and 400: the picture stays where it is set, and over the last 5 s the sound is within 10 ms of 35 after it. A silent share gives no reading and leaves the sound at 250. The loopback cannot test the 35 itself, since it has no capture or screen.
- **Measured on `graeae-test` (`fda6593c`), Chromium on Linux, four phases of 45 s (`.logs/sync-69-20261129T232627Z`).** `delay` moved the picture live; the watcher's sound after its picture, median, in ms:

  | Picture's delay | Sound target at the end | Sound after picture (p10) | Against a file (+13..+26) |
  |---|---:|---:|---:|
  | 250 | 226 | +39 (+35) | +13..+26 |
  | 100 | 59 | +34 (+28) | +8..+21 |
  | 400 | 370 | +36 (+28) | +10..+23 |
  | 250 | 211 | +20 (+16) | −6..+7 |

  The picture held each delay (244, 117, 417 and 267 ms from the sharer, phase by phase), and the sound followed it within a few seconds. The run before the four changes (`cec8e452`, `…T231207Z`) gave +28, +30, +39 and +49 [measured].
- **At small delays the sound stays late.** Its buffer does not go under the network's minimum (about 40 ms here), and its device adds about 40. So with the picture much under 80 ms, the sound cannot reach 35 after it, and it comes later, the safe side [inferred].
- **The Standards review.** Its documented-standard points were fixed: among them, `Held` and `heldOf` became `ReceiverTotals` and `totalsOf`. Judgement calls left as they are: the stand-in's stream ids, `Run.steered` in the loopback repeating `steer`'s reading, the two one-line unsteer loops in `pull` and `drop`, `watch-delay.ts` holding both the delay and the steering, and the helpers repeated across the `real-media` sync scripts.
- **The Spec review found the floor too low.** With no steering the sound lands 45–58 ms after a file's, and each ms off its target moves it about a ms. So a wrong reading held at 80 under would have left it 25–40 ms early. `SOUND_UNDER_MOST_MS` is now 50, which leaves it about level with a file. Steered, it settled 24–41 under in the run above, so the new floor would not have bound there.
- **A browser that does not give the sound's level gets no reading.** Before, the silence check was skipped there, and the steering ran on silence. Now the sound stays at the picture's delay, late and so safe. Whether Firefox gives `totalAudioEnergy` is unchecked.
- **What the Spec review left open.**
  - *Late frames bend the reading.* `jitterBufferDelay` counts from a frame's arrival, so a scene cut's late frames are held less, though they play on time. That second the sound reads too late, and comes down about half the error, up to about 16 ms for a cut of ten frames 200 ms late at 60 fps, then goes back up. It is bounded by the floor, but unmeasured on a real game [inferred].
  - *Only the medians and only Linux.* In the last phase the p10 came about 10 ms before a file's upper bound. Windows stays open below.
  - *Not covered by a test:* a steered share's section reused by another share. The tab unsteers on `pull`, `drop` and the connection's shut. A leaked steer would get no reading anyway, since an ended sound plays nothing.
  - *Scope.* The body's "Out of this ticket: An adaptive delay" is about the picture's delay. The picture's is still one constant. The sound's steering is what the owner asked for in this round.
- **Not redeployed.** `graeae-test` runs `fda6593c`, with the floor at 80 and the silence check skipped where there is no level. In the run above neither came into play in Chromium.
- **Cleaned up.** Sharer69 and Linux A were removed from `graeae-test`, their invite files deleted, and both desktops stopped.

**2026-11-29, the sound overshot at the start of a watch; it now waits for its buffer.** The owner asked whether the sound is still smooth, with no sudden jumps. The loopback now records, each second, what the sound's receiver did to what it played (inbound-rtp `concealedSamples`, `insertedSamplesForDeceleration`, `removedSamplesForAcceleration`). Details are in [the research](../../../docs/research/av-sync-watched-share.md), section 8.

- **No jumps.** Chromium moves the sound's buffer to a new target by stretching or squeezing it, at up to 7.7% a second, and in no second of steering did it fill a gap [measured, loopback].
- **But it overshot, at the start of every watch.** As the buffer filled to 250, the reading lagged the target, and "too soon, all the way up" moved it up again each second. The sound went to 365, then to the 400 bound, and took 6 s to come back to 219. For those seconds it played about 8% slow, then about 6% fast, and up to about 150 ms late. With the picture moved to 400, it went to the 550 bound [measured, loopback, the committed `42243b5`].
- **The fix.** A second in which the sound was stretched or squeezed by more than 1% of it (`MOVING_ABOVE`) is no reading, since its buffer is still on its way. The sound now comes down from 250 to 217 without passing it. With the picture at 400 it goes up once, to 387, and stays; at 100 it comes down in steps to 69 [measured, loopback].
- **The tests.** `test/watch-delay.test.ts` adds a slowed second (7.7%, no reading) and a settled one (0.45%). The loopback's steering journeys now also check that no second fills a gap, and that the sound never goes over the higher of 250 and the picture's delay. Against `42243b5` that check fails (367 and 550); with the fix it passes.
- **Reviewed (Standards and Spec), and four points fixed.**
  - A browser that does not give `insertedSamplesForDeceleration`, `removedSamplesForAcceleration` or `totalSamplesReceived` would have skipped the wait, and overshot. It now gets no reading, as one without the sound's level does.
  - Both bounds held only on a reading, so a picture moved to 400 left the sound under 350 for as long as the wait lasted. They now hold every second.
  - The research doc's new claims carry their labels and the Chromium build; this comment's too. The repeated `(now.x ?? 0) - (then.x ?? 0)` in `soundAfterPicture` is one helper; a test's misnamed reading is `start`.
  - The loopback's comment claimed "never goes past where it is headed"; the check is a ceiling, the higher of 250 and the picture's delay, and now says so. Its gap check is a guard for the owner's question, not a test of the fix: it passed before the fix too.
- **Left as they are.** The picture's buffer also takes time to reach a delay moved by `delay`, which only real-media does; in graeae the picture never moves. The three optional pairs on `ReceiverTotals` and the loopback reading its counters apart from `totalsOf` are judgement calls. Nobody has listened for the stretching; at up to 7.7% for under a second at the start of a watch it is probably not heard [inferred].
- **Deployed and measured through Cloudflare.** `graeae-test` runs `81899207-a8d7-450e-bdd6-0b1f0c7e0768`. `sync-69.ts` now also records, each second from the watch, both targets and how many ms of the second's sound the watcher stretched, squeezed or filled in (`steering.json`). Chromium on Linux, four phases of 45 s (`.logs/sync-69-20261130T003559Z`), exit 0:

  | Picture's delay | Sound target at the end | Sound after picture, median (p10) | Against a file (+13..+26) |
  |---|---:|---:|---:|
  | 250 | 241 | +49 (+46) | +23..+36 |
  | 100 | 71 | +25 (+23) | −1..+12 |
  | 400 | 389 | +26 (+17) | 0..+13 |
  | 250 | 212 | +33 (+18) | +7..+20 |

  - At the start of the watch the sound came down 250, 243, 235, 224, 216 and stopped, with no overshoot.
  - No second had sound filled in.
  - While steering, the most stretched in a second was 33 ms (3%), and most seconds none.
  - The big stretches (up to 203 ms in a second) came only where real-media's `delay` set both receivers at once, and on the watch's first second, as the buffer filled to graeae's 250. Chrome does both by itself. In graeae the picture never moves.
  - In the first phase the sound wandered between 211 and 242, in steps of 5–8 ms, about 1% each. That is where its median came 23–36 ms after a file's. It was never before one [measured].
- **Cleaned up.** Sharer69 and Linux A were removed again, their invite files deleted, and both desktops stopped.

**2026-12-04, the evidence branches are gone.** Before v0.1.0 the `evidence/windows-2026-11-2*` branches were deleted from the public repo. Their reports are in `docs/evidence/` (without the raw files, which also held a Windows username). The raw readings, WebRTC event logs and the CS2 scripts (`scripts/real-media/windows-cs2-*.mjs`, `windows-cs2.cfg`, `windows-refresh.ps1`) are in the owner's local git bundle `.logs/evidence-branches.bundle`. A later run that wants the scripts restores them with `git fetch .logs/evidence-branches.bundle` and checks them for personal details before committing.

## Not yet known

- [x] ~~**Sync, at 250.**~~ Measured, in place of the owner's check: about 45–58 ms late against a file on Linux, as before this ticket (the comment above).
- [x] ~~**Whether the sound plays ahead of its own delay to meet the picture.**~~ The owner asked for a fix that never plays it early. The watcher now steers the sound to 35 ms over the picture by its own statistics. That measures level with a file or up to 36 ms late on Linux, at picture delays of 100, 250 and 400 (the three comments above).
- [ ] **Sync on Windows.** The statistics follow the device's delay. What they cannot see (the picture's capture and drawing against the sound's capture) is unmeasured on Windows. If it runs more than 35 ms there, the sound comes early by the difference. `sync-69.ts` needs two desktops of one machine, so on Windows it would need porting. The owner's flash-and-gunshot check on a Windows watcher would settle it by eye and ear. **2026-11-30: the owner resolved the ticket on the assumption that this holds, and will run the flash-and-gunshot check on a Windows watcher on 2026-12-01. If the sound comes early there, that reopens this as a new ticket.**

