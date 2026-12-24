# 06: The leaderboard in the game's own lettering, in two columns

Type: task
Status: ready-for-agent
Blocked by: none

The owner judged the leaderboard built in 03 and 05 and found that it does not fit, and that the words beside the name are noise. Of four rounds of pictures they chose this one. It replaces the list beside the keys altogether. What is kept, sent and ranked (01) does not change.

The pictures are the owner's word on the look: `.review/captures/dino-leaderboard-round-4/` in the main checkout (git-ignored), `B2--above-*` for computers and `B2--below-phone*` for phones; not `B2--below-*` at desktop sizes, nor `B2--above-phone*`. They were drawn by `../mocks/arcade.capture.ts.txt`, which holds the alphabet and the exact measures. It is a mock: take its letters and numbers, not its way of working.

## The look

- **Lettering:** 7 by 7 cells a letter on an 8 cell pitch, each cell 2px, the grid of the game's own "GAME OVER". Capitals.
- **A line:** the place (`1ST`, `2ND`, `3RD`, `4TH` … `11TH`, `21ST`; in Portuguese `1º`, `2º`), the name, a dotted line in a fainter tone, and the score in five digits with leading zeros, six when it has six. 28px a line (26 on an upright phone).
- **Your line:** in foreground, the others in muted text, with a small arrow hanging outside the column, so that names stay in line and the columns stay centred. No words beside the name, no panel, no tone behind it, no visible heading.
- **A new best:** your line flashes three times as the game's own score does (`distance_meter.ts`), then stays as it is. Never more than three flashes in a second; under reduced motion none.
- **Columns:** one to four members make one centred column; from the fifth a second one starts, read down and then across, four in each, eight at most. If you are not among those that show, yours takes the last line with its real place.

## Where

- **A computer:** centred above the game, 28px over it. The game does not move: not from where it is today, nor when the leaderboard comes or goes.
- **An upright phone** (under 40rem): under the keys, one column of up to 5, below the shares' panel when there is one. It keeps its place during a run, as today.
- **A phone held sideways** (750x342): under the keys, as many lines as fit, as today's rule has it; none if none fit.
- **A stage too narrow for two columns:** first the dots give way, then it is one column, with as many lines as the height over the game holds, up to 8.
- **What else uses the top of the stage** must never lie over it, nor it over them: the "Reconnecting…" pill, the usage budget's strip, and a shares' panel so tall that the game gives way upwards. It gives up lines, or all of it, before it covers or is covered.

## Also

- **Names:** Latin letters with their accents, digits and common punctuation are drawn on the grid; whatever is not (Cyrillic, CJK, Arabic, emoji) shows legibly some other way, decided per name, with letters joined and marks kept. A name too long is cut and can still be read whole, by pointer and by keyboard, as today. No name can break the line or throw.
- **Screen readers** get a real list with real names, places and scores, yours marked as yours, under a heading that is only heard; the drawing is hidden from them. What is announced at the end of a run stays.
- **Every theme and mode the game has:** dark, light, the night's 1.5s change, more contrast (text at 4.5:1 or more as `DESIGN.md` holds; the dots are decoration), forced colours, larger browser fonts, and a screen of 1.25x or 1.5x density with no blurred or uneven cells.
- **Never during a run,** and an old line of yours never shows first when a new best is on its way (the 300ms hold), as today.
- **`DESIGN.md`:** the lettering is an exception, for the dino game alone, to the rules on type; say so in its rules and in The Dino Game, and take out what described the old one. `GLOSSARY.md` and `CHANGELOG.md` where they mention it.
- **What goes:** the old forms, their code, words (`newBest` in the dino strings and what only it used), samples and tests that no longer mean anything. No dead code stays.

## Done when

- [ ] The fits and the lines are tested without a browser (`test/dino-board.test.ts`), the alphabet too: every letter 7 by 7, every accent drawn, a name outside it, an empty one, a 40-character one.
- [ ] Journeys on the fakes: a new best seen by both members, one to four and five to eight members, you below eighth, a share live, the "Reconnecting…" pill over a finished run, hidden during a run with the game in the same place, an upright phone, reduced motion.
- [ ] `pnpm capture` has each of those states; the set `dino-leaderboard-06` is beside the round 4 pictures and has been looked at against them, one by one.
- [ ] Typecheck, lint, `pnpm test`, `pnpm capture`, `pnpm perf`.
- [ ] A fresh reviewer has read it.
- [ ] Checked on the test instance.
- [ ] The owner has played it.
