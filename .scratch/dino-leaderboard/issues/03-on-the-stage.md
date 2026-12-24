# 03: The leaderboard on the stage

Type: task
Status: ready-for-agent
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

- [ ] The picked design is built on the room client's leaderboard, in both themes, more contrast, forced
      colours, reduced motion, 1920, 1366, 390 and 360 wide, and 750x342.
- [ ] It is gone during a run, and the game does not move when it comes or goes.
- [ ] The run just ended is reported with the game's shown points. Your line says when it is a new best.
- [ ] A screen reader hears the end of a run: the score, whether it is your best here, and your place.
- [ ] A share live at game over is still offered, and still first.
- [ ] Its code loads with the game, not with the room.
- [ ] English and Brazilian Portuguese, in GLOSSARY.md's words.
- [ ] Journeys in `test/browser/dino.spec.ts`, two members in one room among them. `pnpm capture`
      gains the board, and the samples what it needs.
- [ ] `DESIGN.md` (The Dino Game), `CHANGELOG.md` (Unreleased) and the README's words on the game say
      what is now true.
- [ ] `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm capture` and `pnpm perf` pass, with counts.
