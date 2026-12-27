# 03: A journey lets go of a request before it is held

Type: task
Status: resolved
Blocked by: none

"a webcam share goes live in one click…" (`test/browser/shares.spec.ts`) failed once in a full `pnpm test`: 5 s waiting for "Your webcam, with no picture" while the share stayed at "Starting…" ([ticket 01](01-steered-sound-tests-that-fail-on-a-busy-machine.md)).

## Cause

The journey, not graeae.

- It holds the member's `start` request on a routed socket, and lets it go with `release()`. Until something is held, `release` is an empty function [source].
- The page shows "Starting…" at the press, but sends `start` only once the instance's `connected` message has come [source]. In the failed run `release()` ran 11 ms before that message [measured, ticket 01's trace].
- So `release()` did nothing, and the `start` that came after was held for good. Delaying `connected` by 1.5 s gives the same failure every time [measured, below].

## Change

Tests only. Before letting go, a journey waits until something is held: `await expect.poll(() => held).toBe(true)`. Every check it made is still there.

The same fault was in four more journeys, fixed the same way:

- `shares.spec.ts`: "pressed from the keyboard, the bar's Share webcam…", "Stop pressed from the keyboard, slow to be answered…" and "clicked, then left and come back to…".
- `rooms.spec.ts`: "while the list of rooms loads…", whose `release` was empty until the list's socket opened.

The rest of `test/browser/` was read, and left alone:

- `relay`, `replacing`, `invites` and `people` already wait until the request is held.
- `you`, `moves`, `setup` and `dropped` let go of a promise, so a request that comes later passes.
- `watching` releases a queue and stops holding, so a message that comes later passes.

## Checked

On Linux with 8 cores. The race was made in throwaway copies of both files, before and after the change: `connected` reached the page 1.5 s late, or for the "Stop" journey the `stop` request reached the test 1.5 s late, or for the rooms journey the socket opened 1.5 s late.

| Check | Result |
|---|---|
| The four journeys of `shares.spec.ts` with the race, before | 4 failed. The first with the failure on record: `getByRole('img', { name: 'Your webcam, with no picture' })`, 5000 ms, not found |
| The same, after | 4 passed |
| The rooms journey with the race, before | Failed: the link "First room" not found in 5000 ms |
| The same, after | Passed |
| The four journeys as they are, 10 times each | 40 of 40 |
| `pnpm typecheck`, `pnpm lint` | Both pass |
| `pnpm test`, both fixes of `fix/after-deploy-files` in | Vitest 634 passed in 43 files; Playwright 173 passed in 11.2 min; none failed |

## What is left

Nothing known. 10 of 10 would not show a rare failure by itself; the forced race is the proof.
