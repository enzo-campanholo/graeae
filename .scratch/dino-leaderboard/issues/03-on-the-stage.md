# 03: The leaderboard on the stage

Type: task
Status: resolved
Blocked by: none (01 and 02 are resolved)

Branch: `feat/dino-leaderboard-stage`, from `feat/dino-leaderboard`, which has 01. Read
`../spec.md` first, then ticket 02's answer, which says which variant to build and what to change
in it. The prototype is a picture to build from, not code to copy.

**Build variant C** as the prototype `prototype/dino-leaderboard` has it (`git show`, or its pictures
in the main checkout's `.review/captures/dino-leaderboard-prototypes/C--*.png`), with the changes the pick in 02 takes.

- When not all the lines fit: the top ones, then yours with its real place, set apart by a gap.
- `RoomClient.runEnded(score)` and `view.leaderboard` are described in 01's handoff. A run held while the
  connection is lost is not on the board yet: the board shows only what the instance has said.
- `test/browser/leaderboard.spec.ts` hands runs to the room client because nothing reported them.
  Now the game does: go through the game there where that is possible, and drop `__room` if nothing needs it.

## Done when

- [x] The picked design is built on the room client's leaderboard, in both themes, more contrast, forced
      colours, reduced motion, 1920, 1366, 390 and 360 wide, and 750x342.
- [x] It is gone during a run, and the game does not move when it comes or goes.
- [x] The run just ended is reported with the game's shown points. Your line says when it is a new best.
- [x] A screen reader hears the end of a run: the score, whether it is your best here, and your place.
- [x] A share live at game over is still offered, and still first.
- [x] Its code loads with the game, not with the room.
- [x] English and Brazilian Portuguese, in GLOSSARY.md's words.
- [x] Journeys in `test/browser/dino.spec.ts`, two members in one room among them. `pnpm capture`
      gains the board, and the samples what it needs.
- [x] `DESIGN.md` (The Dino Game), `CHANGELOG.md` (Unreleased) and the README's words on the game say
      what is now true.
- [ ] `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm capture` and `pnpm perf` pass, with counts.

## Comments

### Handoff

The leaderboard is on the stage at the end of a run, as variant C draws it.

**At each size**

- 1920x953: beside the keys, up to 10 lines.
- 1366x768: beside the keys, 8 lines, or 7 when yours is set apart.
- 1024x700: under the keys, 5 lines. With a share live, one row of two under the shares.
- 390x664 and 360x640: under the keys, and under the shares when there are any, 5 lines. Long names
  wrap. Its room is kept during a run, so the bar under the stage does not move.
- 750x342: the game goes to the top of the stage and the lines are two by two, with a heading only a
  screen reader gets. With a share live there is no room, and the board is left out.

**Where it is**

- `src/app/lib/dino/board.ts` picks the form and the lines, and has no DOM (`test/dino-board.test.ts`).
  `Leaderboard.svelte` draws them. `StageGame.svelte` measures, reports the run and speaks its end.
- The game's `onOver` now gives the points it shows, or null when the next run starts. The change to
  Chromium's file is listed in `chromium/README.md`.
- `__room` is gone from the window: the journeys go through the game (`endRun` in `test/browser/app.ts`).
- Samples: `?sample=quiet`, `quiet-first`, `quiet-eight`, `quiet-crowd` and `quiet-long`.

**Decided here**

- Points have no thousands separator, as in the game's own counter.
- Portuguese: "Classificação" and "novo recorde".
- With no score in the room yet, nothing is shown.
- A screen reader hears a new best once the instance has answered, so its place is the real one. After
  a second without an answer it hears the score alone, and the place when it comes.
- A run lower than a best still waiting for the connection is only called "not a new best": the
  board's older number would contradict it.
- The line of a new best fades in 180 ms after the rest.
- Two by two there is no gap before your line when places are skipped, only its number.
- A cut name has a tooltip, by keyboard too. Under 40rem names wrap instead.
- An upright phone keeps one line spare, for a member's first run.
- The README is unchanged: its only words on the game are the licence's.

**Checks**

- `pnpm typecheck` and `pnpm lint` pass. `pnpm capture` 19 of 19, `pnpm perf` 1 of 1.
- `pnpm test` on the final app code (b95e72a4) **exits 1**. Vitest: 657 of 657. Playwright: 180 of 181.
  The failure is `test/loopback/loopback.spec.ts:134`, on line 131: the sound 13.3 ms from its aim, where
  10 is allowed. A picture comparison of mine was using the CPU at about that time.
- The loopback spec alone, again: 12 of 14. `:134` passes, and both of `:139` fail on line 131 (17.2 and
  21.6 ms). `main` fails `:139` too, on line
  129 or 131, in the orchestrator's five runs of it. This branch changes nothing in `src/app/lib/media` or
  `test/loopback`, so the last box is left unticked for that alone, and the ticket is resolved with it as
  01 was.
- The whole `pnpm test` did pass (657 and 181) one commit's work earlier, before the last width change to
  `Leaderboard.svelte`.
- After the test run only `scripts/capture/journeys.capture.ts` changed: the pointer moves off the stage
  after the game, or `room--choices` had a line drawn as hovered. Capture, lint and typecheck ran on that.

**Captures** are in the main checkout's `.review/captures/dino-leaderboard-03/`. Against `ticket-73`,
the pictures that differ, besides the game's, are: usage (a day later), rooms and invites (a random
port and code), `setup--secret-unusable` (its code words in monospace, from the base). Four room
pictures differ by a few dozen subpixels of antialiasing. 264 are the same to the byte.

**Not verified**

- A real screen reader: only the status region's text is tested.
- A real phone, and whether a finger can open a cut name's tooltip at 750x342.
- Firefox.
- A larger browser font size: only `board.ts`'s unit tests cover it.
- "novo recorde" beside two long names at 750x342, where your own name may be cut.
- A deployed instance, which is ticket 04's.

**Known:** on an upright phone about 240px under the keys stay empty during a run, the price of the bar
staying still. With a share live there, the bar still moves down when the shares come, as it did before.
