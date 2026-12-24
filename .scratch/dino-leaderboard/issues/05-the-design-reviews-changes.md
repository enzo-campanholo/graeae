# 05: The design review's changes

Type: task
Status: ready-for-agent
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

- [ ] Each of the seven is done, or left with its reason and what was seen.
- [ ] A test holds 3: with a slow answer, your old line never shows for a run that is a new best.
- [ ] `DESIGN.md` says what is now true (Raised Two's uses, the leaderboard's entry), `CHANGELOG.md` too.
- [ ] No old literal is left behind.
- [ ] `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm capture` and `pnpm perf` pass, with counts.
