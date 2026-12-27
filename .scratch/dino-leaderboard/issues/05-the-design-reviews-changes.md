# 05: The design review's changes

Type: task
Status: resolved
Blocked by: none

Branch: `feat/dino-leaderboard-design`, from `feat/dino-leaderboard`. Read `../spec.md` first, then 04's
comments. The review's notes and renders are in the worktree
`t3-59314aff-820f57daebac0024/.review/`, `notes.md` first, while it is there.

1. **A new best is easy to miss.** Behind that line, for a new best only and never for "· you": `raised-2`,
   6px corners, 8px out at each side, the line's full 26px, arriving with the line. Look at it in light and
   under more contrast and forced colours, which the review did not.
2. **"new best" contradicts the game's HI above it,** which is this device's best while the board is the
   room's: a first run here can read "HI 03187 00612" over "20 Marta · new best 612". Say "new best here"
   and "seu recorde aqui". Room for it: `.beside` from 15rem to 17rem, and the same in `BESIDE_WIDTH`.
   At 1366x768 the stage has 1010px inside and this needs 976px.
3. **Your old line shows, then blinks out** as the new best comes (measured with 120 ms on the socket: the
   old line in full, gone at 152 ms, back by 470 ms). Hold the whole board unseen while the run is a best the
   instance has not answered, for at most 300 ms; then show what there is. Nothing arrives twice.
4. **Pairs read across:** a score is nearer the next member's place than its own name. `column-gap` 40px;
   check the long names at 750x342.
5. **One row under a share** has no heading, and can pass for the shares' panel. Show it, 12px under the panel and
   4px over the row, only if the game does not move for it at 1024x700. If it does, leave it out and say so.
6. **Portuguese:** the heading "Ranking" for "Classificação", with the exception noted in `GLOSSARY.md`
   (it avoids "Ranking" in English); "Você está em 3º lugar de 6." for the place.
7. **The light captures of the night show no night:** the capture switches the page's theme alone. Set the
   theme before the night starts.

## Done when

- [x] Each of the seven is done, or left with its reason and what was seen.
- [x] A test holds 3: with a slow answer, your old line never shows for a run that is a new best.
- [x] `DESIGN.md` says what is now true (Raised Two's uses, the leaderboard's entry), `CHANGELOG.md` too.
- [x] No old literal is left behind.
- [x] `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm capture` and `pnpm perf` pass, with counts.

## Comments

### Handoff

All seven are done. Two values changed after looking at the renders: the width in 2, and the columns in 4.

1. **The tone** is as the ticket has it. Seen in dark, light, more contrast, forced colours and the game's
   night: it reads as a mark, not as a button. Under forced colours the tone is not drawn, so the line
   gets a 1px edge, as the app's other pills do. More contrast needed nothing more.
2. **"new best here", "seu recorde aqui"**, and 17rem. **`BESIDE_WIDTH` stays at 57rem, not 61:** at 1280x720 the
   stage has 924px inside, so 61rem sent the board under the keys, and with a share live it was gone. The
   list goes from 17rem down to 15rem there instead, and both tags fit beside a five-letter name.
3. **The hold** is in `StageGame.svelte` (`HOLD_MS`). An answer after the 300 ms changes the line where it is and
   only its tone fades in. The new test in `test/browser/leaderboard.spec.ts` fails with the hold at 0.
4. **Pairs are 40px apart.** With the longer tag that left your own name at 750x342 as "M" in English and
   nothing in Portuguese, beside two long names. So your column now takes what your line needs first, up to 62%, and
   the others' names are cut sooner ("Alexan…", "Alex…" in Portuguese). The stage's edge also cut the tone's
   right end there: pairs are 8px narrower where they would fill the stage. `test/browser/phone.spec.ts` holds both.
5. **The heading under a share** fits at 1024x700 to the pixel, and nothing moves: a journey compares the
   game's place during a run and after it. `board.ts` leaves it out wherever it does not fit.
6. **Portuguese:** "Ranking", with the exception in `GLOSSARY.md`, and "Você está em 3º lugar de 6."
7. **The night** is captured with the theme set first: the stage is dark in the light page, and white in the dark one.

**Checks**, on b881482f, which has d3671702 merged in; only this file changed after:

- `pnpm typecheck` and `pnpm lint` pass. `pnpm capture` 19 of 19, `pnpm perf` 1 of 1.
- `pnpm test`: Vitest 660 of 660, Playwright 184 of 184, the media timing tests among them.
- `test/loopback/loopback.spec.ts` alone, once more: 14 of 14.

**Captures:** the main checkout's `.review/captures/dino-leaderboard-05/`, with 1280x720 added to the `-small`
pictures. Against `dino-leaderboard-03`, the owner page's pictures differ (03's comparison found dates and random
addresses there; not opened again), and six room pictures by at most 150 subpixels of antialiasing.

**Not verified:** a real screen reader, a real phone, Firefox, a deployed instance, and a larger browser font
size beyond unit tests. A long name of your own is still cut in pairs, at 62% of the width. The hold was
tested with answers of 120 ms and of none, not on a real connection.
