# 05: Flaky tests seen during the Persona 4 implementation

Status: needs-triage
Blocked by: none

**What was seen:** while the Persona 4 tickets ran (`feat/persona4-theme`), five tests failed now and then and passed when run again or alone. Each cost an agent a rerun of `pnpm test`, and a red pre-push hook on a change that never touched what failed. Nothing here is fixed; this records what is known, so a fix starts from it.

## The tests

Line numbers are on `t3/agent-environment` at `b08be82`.

1. **The media client's sound steering**, `test/loopback/loopback.spec.ts:131`, in `expectSteered`, used by the three tests at lines 134 and 139 ("a watched screen share's sound is steered smoothly…", and "with the picture's delay moved to 100 / 400…"). It asserts that each of the last five seconds' `after` (how far the sound plays behind the picture) is within 10ms of `SOUND_AFTER_MS` (35, `src/app/lib/media/watch-delay.ts`).
   - Ticket 07's run missed it at 10.98ms "while the suite was under load", and the file then passed 14/14 alone (`.scratch/persona4-theme/issues/07-…md`, comments) **[measured]**.
   - Suspected cause: the 10ms bound is tighter than Chromium's audio steering holds when the machine is busy (the loopback runs after the Workers tests and the journeys in one `pnpm test`, in a 2 GB slice) **[inferred]**. Whether 10ms is a product promise or a guess is **[unverified]**; the steering comment at lines 113–118 says what the sound must never do, not how close it must settle.
2. **The owner page's panel size**, `test/browser/moves.spec.ts:146` ("the owner page opens in a panel 32px from the window's edges…"), the loop at lines 154–168: for each of three window sizes it resizes, opens `/owner/invites`, waits for `settled(owner)`, and asserts the panel's box equals the expected size exactly, centred to the pixel, with a 240px navigation.
   - Its old local `settled` waited on every animation on the page, endless and paused ones included, with no bound **[source]** (`git show 406c120:test/browser/moves.spec.ts`, lines 50–58). A page with an endless animation would hold that wait until the test's timeout **[inferred]**.
   - Commit `b08be82` replaced it with the shared, bounded `settled()` in `test/browser/app.ts`, which skips endless, paused and scroll-driven animations and throws after 10s naming what still runs **[source]**. Whether that removes this flake is **[unverified]**: no repeat run has been made on this branch.
3. **The pt-BR journey**, `test/browser/language.spec.ts:20` ("a Brazilian Portuguese browser sees pt-BR copy and can override it on the You page").
   - Ticket 03 found it failing 3 runs in 4: the screen notice's two buttons were read 1px apart while the notice was still rising, and it now reads every box in one frame after the notice's animations finish (lines 77–93) **[measured]** (`.scratch/persona4-theme/issues/03-…md`, "Flaky language journey").
   - It flaked again after that fix; which assertion failed was not kept **[unverified]**.
   - Suspects left in the file **[inferred]**: line 121 asserts `toBe` on the English share buttons' `y`, read in two separate `boundingBox()` calls right after a live language switch, the same pattern ticket 03 removed from the notice; and the in-page wait at line 83 waits on every animation in the notice with no bound, which the shared `settled()` would bound.
4. **The devices journey**, `test/browser/you.spec.ts:21` ("a member renames themselves, adds a second browser, then forgets it while it is in the room"). Failure output was not kept **[unverified]**. Suspects **[inferred]**: the device list refreshes on a synthetic `focus` event (line 70), and `toHaveCount(2)` depends on that refetch landing after the laptop's join is stored; and the link comes off the clipboard (line 56).
5. **The invites journeys**, `test/browser/invites.spec.ts:18` ("an invite, from the owner page to the new member standing in the room") and `:83` ("the owner cancels an invite…"). Failure output was not kept **[unverified]**. Suspects **[inferred]**: both read the clipboard (`expect.poll(() => clipboard(owner))`); and both assert the instance has no unused invites ("No unused invites." at line 80, `toHaveCount(0)` at line 96), while journeys share one instance, so an invite another journey left unused (one that failed part-way) fails these too. Ticket 04 (unique member names per journey) is about the same shared instance.

## Reproducing

After a build (`nix-shell --run 'pnpm exec vite build --mode fake-media'`, or any `pnpm test`), repeat one test under the heavy lock, so it queues behind other agents' heavy jobs:

```sh
nix-shell --run "bash scripts/heavy.sh 'pnpm exec playwright test test/browser/moves.spec.ts -g \"opens in a panel\" --repeat-each 20'"
nix-shell --run "bash scripts/heavy.sh 'pnpm exec playwright test test/loopback/loopback.spec.ts -g \"steered smoothly\" --repeat-each 20'"
```

The other three the same way, with `test/browser/language.spec.ts -g "Brazilian Portuguese"`, `test/browser/you.spec.ts -g "adds a second browser"`, or `test/browser/invites.spec.ts` alone. A flake that shows only under load (1, and maybe the others) needs the full `pnpm test` repeated, or a repeat run beside another heavy job, which the lock prevents on purpose; say which was used. Record each run's count as passed/total.

## What to build

For each test: its cause, found by repeat runs and the failure's own output, then the smallest change that makes it hold. A test whose bound is a guess (1) gets a bound with a reason written beside it, or a different measure.
