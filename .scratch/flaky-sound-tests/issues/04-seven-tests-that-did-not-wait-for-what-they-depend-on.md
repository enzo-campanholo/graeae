# 04: Seven tests that did not wait for what they depend on

Type: task
Status: resolved
Blocked by: none

A trial of the whole suite on GitHub's runners failed 14 of 34 times in one Vitest test and 8 of 19 times in four journeys. A sixth test, in the loopback, failed once in the pre-push hook here, and a seventh, in `not-started.spec.ts`, once in 12 runs of the repeated trial. The owner agreed to fix them without removing what they check.

## Causes and changes

Tests only; nothing under `src/`. Each fault is the test's, not graeae's.

| Test | Cause | Now |
|---|---|---|
| `retries.test.ts`, "and comes later if that close fails too" | It moved its clock on before the instance had heard that the close failed, so the next try was timed for after the clock had stopped [measured: the instance's log] | Waits for the instance to have scheduled the next try |
| `gone.spec.ts`, "a share that ends as you watch it…" | Its cut line drops messages for good. When the line came back before the page gave up the socket, the page never heard that the share ended; a real network sends it again [measured: the four traces] | Waits for the page to give the socket up |
| `viewport.spec.ts`, "the owner page under 40rem…" | It read the panel's box and its content's one after the other while the panel was growing [measured, below; inferred for GitHub's failures] | Waits for the panel's animation |
| `audio.spec.ts`, "a viewer hears every watched share…" | It pressed "Watch everything" before the last share had reached the viewer [measured, below] | Waits for all four shares |
| `dino.spec.ts`, "a share going live leaves the run alone…" | For one frame after a resize the game is at 192.4 and not yet at 218, and it read 192.4 [measured: frame by frame] | Waits two frames, as the other resizes here do |
| `not-started.spec.ts`, "a failure of a press on the empty stage…" | It measured a button before the page's font had come, and the font's widths move it from 621.984375 to 622 [measured: with the font held back, 7 of 7] | Waits for the fonts |
| `loopback.spec.ts`, the steered sound | At 250 the sound can already be 30 to 40 ms after the picture, where the steering rightly leaves it, and the test asked for a move [measured: the failed run] | Puts the sound at 350 first, so it always has to move |

## Checked

- With the fault made certain, the old test failed and the new one passed every time: the fake's failure 100 ms late (`retries`, 3 of 3), what the owner is told 700 ms late (`audio`, 4 of 4), and the panel's animation slowed to 2 s with 500 ms between the two readings (`viewport`, 5 of 5).
- The steered sound passed 6 of 6 with 8 processes spinning and 3 of 3 without, and `gone` the same. With the steering taken out of `browser.ts` the sound test still fails.
