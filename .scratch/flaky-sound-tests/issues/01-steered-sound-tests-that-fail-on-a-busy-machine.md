# 01: The steered-sound tests fail on a busy machine

Type: task
Status: resolved
Blocked by: none

Three tests of `test/loopback/loopback.spec.ts` followed a watched screen share's sound for 20 to 25 s, with the picture at 250, 100 and 400, and asked that it settle within 10 ms of 35 ms after the picture. They failed some of the time. The owner agreed that a check that cannot give the same answer every time should go.

## Cause

The tests, set off by the machine's load ([diagnosis](../diagnosis.md)). With 8 processes spinning they failed 6 of 6, and with none they passed 6 of 6 [measured]. Late frames bend Chromium's statistic for how long the picture is held, though the picture is shown nearly on time, and the steering follows the statistic. `pnpm test` runs the loopback beside the journeys' browser, so it makes load itself. The steering's part in it is ticket 02.

## Change

Tests and docs only; nothing under `src/`.

- **`test/loopback/loopback.spec.ts`:** the tests at 100 and 400 are gone. The one at 250 checks what only a browser shows: Chromium's real statistics reach the steering and move the sound's target from 250 within 20 s, inside its bounds, and the picture's target stays at 250. It ends at the first move, in 5 to 10 s instead of over 20. The helpers and fields only the old checks used are gone.
- **`test/watch-delay.test.ts`:** a whole watch, with the real `soundAfterPicture` and `soundDelay` around a model of Chromium's sound buffer (`test/steered-watch.ts`), on fixed sequences and at every phase from 0 to 9.
  - After a steady picture at 100, 250 or 400, the last five seconds are within 10 ms of 35, and the target never passes the higher of 250 and the picture's.
  - With late frames the sound is at most 15 ms sooner than its aim: with some seconds late at 100, 250 and 400, and with every second late at 100 and 250.
- **`.scratch/flaky-sound-tests/model.ts`** now uses `test/steered-watch.ts`; it has no model of its own.
- **`docs/research/av-sync-watched-share.md`**, section 8, says what each test checks.

## The report, corrected

It said that in the model the sound stays 21 to 44 ms after the picture however late the frames are, because of the lowest bound. That holds only while the buffer comes down to its target. One that fills from below stops lower, and with every second late the sound is then 32 ms sooner than its aim at 400, and 34 at 250 after a gap in the sound [inferred: the model]. The late-frames test leaves out 400 with every second late, and says why. The model does not play a gap.

## Checked

On Linux with 8 cores, Chromium 159.0.8154.107.

| Check | Result |
|---|---|
| `test/watch-delay.test.ts`, 20 times | 20 of 20, 23 tests passed each time |
| The browser check, `under-load.sh 8`, `--repeat-each 20` | 20 of 20 in 3.5 min, 6.3 to 9.6 s each; load 1.9 before, 13.8 after |
| The same with nothing spinning, `--repeat-each 10` | 10 of 10 in 1.1 min, 5.5 to 5.6 s each |
| The `MOVING_ABOVE` line taken out of `soundAfterPicture` | The settling test fails at 250 (`expected 332 to be less than or equal to 250`) and 400 (`expected 550 to be less than or equal to 400`), as do the two tests of a single second about stretching. At 100 it passes: the target starts at 250, its ceiling |
| `SOUND_UNDER_MOST_MS` raised from 50 to 150 | All five late-frames tests fail, 22 to 45 ms sooner against 15, as do three tests of the bounds |
| The `this.steer(…)` call taken out of `browser.ts` | The browser check fails: `Expected: not 250`, after 20 s |
| `git diff main -- src` | Empty |
| `pnpm typecheck`, `pnpm lint` | Both pass |
| `pnpm test`, first run | Vitest 631 passed in 43 files; Playwright 160 passed, **1 failed**, 12 did not run (they wait on the failed project) |
| `pnpm test`, second run, nothing changed | Vitest 631 passed in 43 files; Playwright 173 passed in 10.4 min |

**The first full run's failure is a race in that journey, not this change.** `test/browser/shares.spec.ts:104` waited 5 s for "Your webcam, with no picture" while the share stayed at "Starting…". The journey holds the member's `start` request and lets it go with `release()`. In the trace, `release()` ran 11 ms before the instance's `connected` message reached the page, and no `start` went to the instance after it [measured]. So `release` was still the empty function, and the request, sent later, was held for good [inferred]. This ticket changes nothing in `src/` or `test/browser/`, and leaves the journey as it is.

## What is left

- A new Chromium that settles differently would not be noticed by an automatic test. The model's numbers were measured on Chromium 159; `sync-69.ts` measures the real thing.
- No automatic test checks any more that steering fills no gap in the sound (`concealedSamples`). It passed before ticket 69's fix too, and the steering cannot cause one.
- 20 of 20 puts the browser check's failure rate under load below about 14%, at 95% confidence. Only 8 spinning processes were tried, on one Linux machine.
- The steering still moves the sound for late frames: ticket 02.
