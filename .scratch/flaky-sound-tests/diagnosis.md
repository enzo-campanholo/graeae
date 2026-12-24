# Why the steered-sound tests fail some of the time

Diagnosed 2026-12-24 at `23288481`, on Chromium 159.0.8154.107, on the owner's Linux machine (8 cores).
The tests are the three in `test/loopback/loopback.spec.ts` that call `expectSteered`. Nothing in
`src/` or `test/` was changed. Each claim is **proved** (measured here, or read in code), **inferred**
or **unknown**.

**The recommendation is done**, in [ticket 01](issues/01-steered-sound-tests-that-fail-on-a-busy-machine.md).
The report speaks of the tests as they were at `23288481`, but for corrections marked "Corrected". The
product's weakness is [ticket 02](issues/02-late-frames-move-the-sound.md).

## Answer

**The tests fail when the machine is busy, because the picture's statistic goes wrong then, and the
steering follows it.** With 8 processes spinning, the real spec failed 6 of 6; with none, it passed 6
of 6 [proved]. The picture itself hardly moves: frames that arrive late wait less in the buffer and are
still shown nearly on time, but `jitterBufferDelay` counts only the wait [proved].

It is mostly the test's fault: it asks for steadiness that the rule never had on a busy machine.
There is also a small, real weakness in the product: on a busy machine, or in a game's scene cuts, the
sound is moved when it need not be. It stays inside the bounds ticket 69 set.

**Recommendation: delete two of the three tests, cut the third down to what only a browser can show,
and move the settling and overshoot checks to a deterministic Vitest test.** Leave the product as it
is in that change.

| Runs | Passed |
|---|---:|
| Real spec, nothing spinning (load 9.8 falling to 1.3) | 6 of 6 |
| Real spec, 8 spinning (load 6.6 to 10.0) | **0 of 6** |
| Recorder, idle (busy 10–14%) | 14 of 14 |
| Recorder, 8 spinning (busy 100%) | **1 of 8** |
| Recorder, 8 spinning, only the picture's statistic held steady | **6 of 6** |

The recorder (`record.ts`) runs the same scenarios, flags and tracing as the spec, with a script in the
page that notes every reading and every target set. `runs.log` has a line for each run, but not the first
two idle ones.

## 1. What makes a run fail, second by second

Three things add up.

**a. The sound does not go where its target says** [proved]. Chromium leaves its sound buffer alone
from its target up to about 27 ms over it, plus whatever the arrivals jitter, and reports it in 10 ms
steps. With the steering switched off and the target stepped by 5 ms (`hold:` runs), a target of 230 gave
229 ms coming up and 249 ms coming down. The code is `ExpectedPacketAvailable` in NetEq's
`decision_logic.cc` (branch 8154): the low limit is the target, the high limit is the target plus the
largest recent arrival delay plus 20 ms.

**b. So the target never rests, even when idle** [proved]. The rule leaves the sound alone from 30 to
40 ms after the picture. That is 10 ms wide, the size of one step. The reading sits near 39, creeps past
40, and the target walks down 3 ms at a time with no effect, until the buffer drops a step and reads 29;
then the target walks back up. Idle readings ran from 26.3 to 42.4 in the last 12 s. The test allows 25
to 45, so the best case has **1.3 ms to spare**.

Idle, `250 #3`, passes. The sound moves one step, and the picture's reading stays within 4 ms:

| Second | Sound held | Picture held | Reading | Target then |
|---:|---:|---:|---:|---:|
| 16 | 239 | 229.8 | 39.0 | 217 |
| 17 | 239 | 226.6 | 42.4 | 213 |
| 18 | 229 | 229.0 | 29.9 | 218 |
| 19 | 229 | 229.5 | 29.5 | 224 |
| 21 | 229 | 229.8 | 29.2 | 230 |

**c. On a busy machine the picture's reading swings, and the reading with it** [proved]. Loaded,
`400 #1`, fails with 21.4 from its aim. The sound held 390 for 15 s and did nothing wrong. In second 26
the picture read 20 ms low:

| Second | Sound held | Picture held | Frames | Reading | Target then |
|---:|---:|---:|---:|---:|---:|
| 24 | 390 | 383.5 | 29 | 36.5 | 376 |
| 25 | 390 | 377.2 | 28 | 42.4 | 372 |
| 26 | 390 | 363.6 | 24 | **56.4** | 361 |
| 27 | 379 | 388.5 | 30 | **20.9** | 375 |

Across the first six loaded runs the picture's reading ran from 198 to 271 with a delay of 250, and from
335 to 388 with 400. Idle it stayed within about 5 ms of 230 and 380. The sound's device delay was 30.0
in every second of every run, and no second filled a gap.

**The cause is that swing, not load in general** [proved]. With the same 8 processes and every reader
given a steady picture, 6 of 6 passed, against 1 of 8 without.

**The three ways a run fails:**

- *Settled* (13 to 26 ms off in the reports): c, in one of the last five seconds [proved].
- *Ceiling* (403, 406 and 409 against 400): the target has to pass the buffer by up to a step before it
  moves, so at 400 it reaches 389–395 even idle, 5 ms under the limit. One low second then sends it over.
  A loaded run here gave 409, and another 257 against 250 [proved]. The target is not what a member hears.
- *No reading*: `after!` hides a null, which counts as 0 and so as 35 off. A second with over 1% of
  stretching in the last five fails this way. The real spec's "Received: 35" is this [proved].

## 2. Product, test or machine

**Is the picture's swing real? Almost none of it is** [proved, in one idle and two loaded runs].
`requestVideoFrameCallback` says when each frame arrived and was shown (`shown.ts`). In the worst loaded
second, frames arrived 49 ms later than usual and the held time fell 29 ms, but they were shown only 9 ms
later. The showing drifted from 8 ms early to 9 ms late over 14 s, while the held time swung by 42 ms.
The two can even disagree in direction: there the picture was a little *late*, and the steering made the
sound *earlier*. The code agrees: the statistic is the time of decoding less the arrival of the frame's
first packet (`video_stream_buffer_controller.cc`, `UpdateFrameBufferTimings`).

| | Verdict |
|---|---|
| **Test** | The main fault [proved]. It asks for ±10 ms of a reading that moves in 10 ms steps and carries the picture's error, in each of five seconds. Its ceiling checks the target and not the sound. |
| **Machine** | The trigger [proved]. In a full run the loopback always runs beside the journeys' own browser (`workers: 2`), so `pnpm test` supplies load itself. Timers are not the cause: the steering's second was 981–1017 ms loaded. Nor is the sound device, at a constant 30.0 ms. |
| **Product** | A small weakness [proved]. The steering chases late frames, but the bounds hold it and it does not run away. |

### What a member on a loaded machine would hear today

- **The sound moves against the picture by some tens of ms.** Against the picture as shown, it was 3 to
  52 ms after in the two loaded runs, and 37 to 51 idle; the aim is 35 [proved]. So at worst it came about
  32 ms sooner than its aim, for a second or two. By ticket 69's figures the aim lands level with a video file
  or up to 36 ms after, so that is up to about 30 ms early. Early sound is detectable from about 45 ms
  (BT.1359, in the research), so most people would not notice [inferred].
- **It is stretched or squeezed by at most 23 ms in a second**, 2.3%, once settled [proved]. Whether that
  can be heard in a game is **unknown**; nobody has listened.
- **There are no gaps**: nothing was filled in, in any run [proved].

This is not only a test's problem. Late frames are what the 250 ms delay is for. In the CS2 match on
Windows, the 250 ms pass had 46 episodes of frames over 100 ms late in 300 s
(`docs/evidence/windows-2026-11-29.md`), one every 6.5 s. Each should bend the reading the same way
[inferred; the research says so too]. The cause there is the sharer's encoder, not a busy watcher.
How much a game really moves the sound is **unknown**: no recording has both.

**Corrected:** this said that in the model the sound stays 21 to 44 ms after the picture however late the
frames are. At 250, 26 ms after is the least, 9 sooner than the aim, but only while the buffer comes
down to its target, and so stops up to 27 ms over it. A buffer that fills from below stops at the target.
Then, with every second late, the sound is about 1 to 3 ms after the picture, 32 to 34 sooner than its
aim: at 400, where it climbs from 250, and at 250 after a gap in the sound. No recording has a gap.

**Not explained:** whether a member's own machine reaches the load made here. Eight processes on eight
cores, with both ends of the call in one page, is harsher than a watcher alone [inferred].

### The earlier 5 of 5 on `main`

**Unknown, though load is the likely cause.** No load was noted with those runs. Four were 13 to 26 ms off:
loaded runs here were 10 to 34 off, while 14 idle runs were never over 9 off. The 406 fits the same
way: 409 loaded, 395 at most in 5 idle runs at 400. The media code is the same on both branches, so the
branch is not the reason [proved: no diff]. The same machine was running other agents' work that day
[inferred]. Idle runs failing at a low rate cannot be ruled out: 20 idle passes put it under about 14%.

## 3. What each check protects

| Check | What it means to a member | Covered by `test/watch-delay.test.ts`? |
|---|---|---|
| The picture stays at its delay | The steering never moves the picture | No, but no code path sets it; cheap and never flaky |
| The target leaves 250 | The steering is wired to Chromium's real statistics and works at all | **No. Only a browser shows this** |
| Target from 50 under to 150 over | A wrong reading cannot put the sound far off | Yes, "never goes more than 50 ms under…" |
| Ceiling: never over the higher of 250 and the picture | Ticket 69's overshoot at the start of a watch: up to 150 ms late for seconds | Partly: the wait has a test, the loop does not |
| No second fills a gap | No clicks | No, but the steering cannot cause it; ticket 69 says it passed before the fix too |
| Last five within 10 ms of 35 | The sound ends up beside the picture | Partly: each step has a test, settling does not |

The two at 100 and 400 protect nothing a member meets: graeae's picture is always at 250, and only
`real-media`'s `delay` moves it.

**Should the test go?** Two of the three should, and so should most of the third. Deleting all of it would
lose one thing that matters: proof that Chromium still gives the statistics the steering needs, under the
names it reads. If a new Chromium renamed one, the steering would stop silently and every unit test
would still pass.

## 4. The fix

| Option | Same answer every time? | Loses |
|---|---|---|
| Wider limits (±35 ms, last five) | No: a second with no reading still fails, and a loaded run was 34 off | The check then says little |
| Retry, or skip when loaded | No, and it hides the fault | |
| Change the steering so the test passes | Unknown | Risks ticket 69's tuning for a test |
| Replay recorded readings | Yes | It cannot show overshoot: a recording does not answer to the target |
| **A model of the buffer in Vitest, and one small browser check** | **Yes** | Notice, from an automatic test, that a new Chromium settles differently |
| Delete all three | Yes | The wiring check above, and the overshoot check |

### Recommended

1. **Delete** the two tests at 100 and 400.
2. **Cut the third down** to: with the picture at 250, the picture's target stays 250, the sound's target
   leaves 250 at some point in the 20 s, and every target is from 200 to 400. At 250 the bounds alone
   cannot move the sound, so leaving 250 needs a real reading. It can stop at the first move, which came by
   second 4 in all 7 loaded runs at 250, the steadied ones among them. Drop the ceiling, the ±10 and the gap check.
3. **Add a closed-loop test** to `test/watch-delay.test.ts` from the model (now `test/steered-watch.ts`), which puts the real
   `soundAfterPicture` and `soundDelay` around a model of the buffer. Use fixed sequences, not random
   ones, at pictures of 100, 250 and 400 and every phase from 0 to 9:
   - with a steady picture (within 3 ms), the last five are within 10 of 35, and the target never passes
     the higher of 250 and the picture;
   - with late frames, the sound is never more than 15 ms sooner than its aim. **Corrected:** this does not
     hold for a picture at 400 whose every second is late, so the test leaves that case out.
4. **Correct what the docs say of the loopback** in `docs/research/av-sync-watched-share.md`, section 8.
   It says the loopback checks that the sound settles within 10 ms.

### What the model shows, and what it does not

These are the model's results, not a browser's. Over 2,000 starts at each picture delay it never failed
with an idle picture, and failed about 77% with a loaded one. The loaded picture's noise is made up to look
like the recordings, so 77% is not a measured rate; browsers failed 13 of 14. The useful parts are:

- Its targets follow the recordings: 250, 243, 236, 229, 222, 215 against 250, 244, 238, 231, 224, 217;
  and 350, 386 against 350, 388.
- **It catches ticket 69's bug.** With the wait for the buffer taken out, the target goes to 343 at 250
  and to 550 at 400. Ticket 69 measured 367 and 550.
- Its 27 ms band and steps were measured on Chromium 159. If Chromium changes them it will not notice.
  `decision_logic.cc` and `neteq_impl.cc` are the same in 158 and 159 [proved, by diff].

### `candidate.ts` is not a product fix

It is a looser version of the *test's* checks, tried on saved runs. It changes nothing in the steering.
It passed all 8 loaded runs, all 6 steadied and all 14 idle. It also passed the 4 `hold:` runs, which
means nothing: there a timetable moved the target. What I recommend is part of it.

### A product change, if the owner wants one

It should be a ticket of its own. The likely shape is to not steer on a second whose picture reading
jumps from the last few, as is already done for a stretching sound. The runs with a steady picture show the
most it could gain: the sound stayed 30 to 49 ms after where the picture was due, against 13 to 58 [proved].
The risks: ticket 69's numbers were tuned on real runs; a picture that is late all the time would never be
followed, or only slowly; and holding the sound could hold it at a wrong place. It would need `sync-69.ts`
again, with late frames, which it has never had.

## What would prove the fix

```sh
# The model: the same answer 20 times.
bash scripts/shell.sh 'for n in $(seq 20); do pnpm exec vitest run test/watch-delay.test.ts || exit 1; done'

# The browser check, under the load that fails today's 6 of 6: 20 of 20. Then 10 of 10 with 0 for 8.
bash scripts/shell.sh 'bash scripts/heavy.sh "bash scripts/fake-media-build.sh && bash .scratch/flaky-sound-tests/under-load.sh 8 \"pnpm exec playwright test test/loopback/loopback.spec.ts -g steered --repeat-each 20\""'

pnpm test   # twice, all green
```

20 of 20 puts the failure rate under about 14%, at 95% confidence; it was 100% (6 of 6) before. Both new
tests must also be seen to fail:

- take the `MOVING_ABOVE` line out of `soundAfterPicture`: the Vitest test goes red, the browser one need not;
- take the `this.steer(…)` call out of `browser.ts`: the browser test goes red.

## Not run

Half load (4 spinning), double load (16), Chromium 158, and any Windows machine. No claim here rests on
them. The queue for the browser lock was long, and two sets of batches were lost when the session closed.

## Files

- `record.ts`: records runs; its header has the cases and settings. It drives the loopback as it was, so run it
  in a checkout of `0379bcd1` with this folder copied in. `table.ts` and `summary.ts` print them.
- `shown.ts`: the picture's reading against when its frames arrived and were shown.
- `model.ts`: 2,000 starts of the buffer model, which is now `test/steered-watch.ts`.
- `candidate.ts`: looser test checks, tried on saved runs.
- `under-load.sh`: runs a command with processes spinning. `runs.log`: the runs, a line each.
