# 06: The leaderboard in the game's own lettering, in two columns

Type: task
Status: resolved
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

- [x] The fits and the lines are tested without a browser (`test/dino-board.test.ts`), the alphabet too: every letter 7 by 7, every accent drawn, a name outside it, an empty one, a 40-character one.
- [x] Journeys on the fakes: a new best seen by both members, one to four and five to eight members, you below eighth, a share live, the "Reconnecting…" pill over a finished run, hidden during a run with the game in the same place, an upright phone, reduced motion.
- [x] `pnpm capture` has each of those states; the set `dino-leaderboard-06` is beside the round 4 pictures and has been looked at against them, one by one.
- [x] Typecheck, lint, `pnpm test`, `pnpm capture`, `pnpm perf`.
- [x] A fresh reviewer has read it.
- [x] Checked on the test instance.
- [x] The owner has played it.

## Comments

### Handoff

The leaderboard is in the game's own lettering, over the game on a computer and under the keys on a phone.

**Where it is**

- `src/app/lib/dino/lettering.ts`: the alphabet, its marks, and how a name is cut. No DOM.
- `src/app/lib/dino/board.ts`: where the leaderboard goes, its columns, its lines and the size of a cell. No DOM.
- `Leaderboard.svelte` and `LeaderboardLine.svelte` draw it. `StageGame.svelte` measures the stage, holds a new best and speaks a run's end, as before.
- `ClippedTip.svelte` has two new props: `cut`, for text that is drawn, and `taps`, for a trigger that does nothing else when pressed.
- Samples: `quiet-four` and `quiet-scripts` are new; `quiet-eight` has the pictures' names.

**Decided here**

1. **How it is drawn:** an SVG path of runs of cells for each line, in `currentColor`, so the themes, the night, more contrast and forced colours need no code. A cell is a whole number of the screen's pixels, the nearest to 2px at a 16px root: 2 at 1x, 3 at 1.25x and 1.5x, 4 at 1.75x and 2x. So at 1.25x a letter is 16.8px high, not 14.
2. **An undrawn name** is written in Geist medium, 16px, as its member typed it, not in capitals: capitals would drop Greek accents, and Georgian ones are in few fonts. One character that is not drawn is enough, so a name is never half and half.
3. **A cut name** ends in "…" on the grid, so it does not pass for a short one followed by the dots.
4. **The space over the game** is worked out, not measured: two fifths of the height the game leaves, or less where the keys and the shares push the game up. The pill and the strip already take their height from what is measured (`Stage.svelte`), so they need no rule.
5. **The dots give way** down to 19 letters a column, the phone's length; then it is one column. Names longer than that leaves are cut.
6. **A stage under 57rem wide and too short** (750x342) starts the game at its top, by the same numbers as before, so with a 16px font the game is nowhere it was not. With a larger one it may sit lower than before this ticket (by up to 64px), as the list under the keys used to push it up. There the leaderboard is under the keys, in one column: two lines at 750x342, where pairs had four.
7. **A wide window too short for a line over the game** (1366x400) shows none, where one showed beside the keys. The end of the run is still heard.
8. **One element wherever it goes,** after the keys in the document, so that going from one place to the other does not fade it in again. A keyboard reaches Close first, then the cut names.
9. **Flashing** is once a run, whatever comes after, so it is an animation the script starts, not one of the style sheet. It starts 180ms in, once the leaderboard has faded in: away for 250ms and back for 250ms, three times. The game's own code flashes four times (`flashIterations <= 3`); the ticket says three.
10. **On a phone** a larger browser font makes the cells larger until a line would be under 15 letters. Past that they stay.
11. **A tap opens a cut name** on a touch screen. Names wrapped there before, and the tooltip library never opens on touch.
12. **Two to four members where not all fit in one column** (1280x635 has two rows, 1366x560 one) go on in the second column rather than lose lines.

**Checks**

- Typecheck and lint pass. `pnpm test`: 672 of 672 in the Workers runtime, 190 of 190 in Playwright.
- The full run before it had one failure, in the lost connection's journey: it expected a line at 1280x500, where none fits. Alone it had passed by measuring before the resize had landed. It now waits for that, and expects none at 500.
- `pnpm capture`: 22 of 22, 520 pictures. `pnpm perf`: 1 of 1, no loading state flashed.
- Broken on purpose, seen red, put back: the game's place (it moved up 28px), the height the stage keeps for the pill (it lay over a line at 1280x540), the same height left out of the leaderboard's sums, the strip's room, the room a share takes, and the hold (the old line showed at once).
- The pictures: the leaderboard's own area against round 4, pixel by pixel: none differs, with eight members dark and light and four dark at 1366x768 and 1920x953, eight in Portuguese at 1366x768, and the upright phone. The rest was looked at by eye.

**Where it is not as in the pictures**

- On an upright phone the stage ends 24px sooner under the last line. The mock hid the old list and left the gap after it.
- An undrawn or cut name, six digits, more than eight members, a share live, the pill and a phone held sideways are not in the pictures.

**Not proved**

- A real phone, Firefox, Safari, and a screen reader itself: the journeys read what Chromium gives one.
- Chinese, Japanese, Korean and emoji names: this machine has no font for them, so the captures show boxes. Cyrillic and Arabic do show.
- A real 1.25x or 1.5x screen: Chromium was started at 1, 1.25, 1.5 and 1.75, and the cells counted in its pictures.
- A deployed instance.

### After the review

A fresh reviewer read `f86e0269` and asked for changes. Each finding was checked and is right. What changed:

1. **Marks piled on a letter:** a letter whose marks would go more than 6 rows up is not drawn, so its name is written in Geist. Two marks fit, as in Vietnamese; three do not.
2. **The flash is once a run.** The script starts it and remembers the run, so a pass, a window with no room and back, or reduced motion turned on and off does not start it again. A pass during it lets it go on to its third. Reduced motion turned on during it ends it.
3. **A line is its height as before or 13 cells, whichever is more:** 31.2px at 1.25x. At 1x and a 16px font nothing changes. No mark reaches a letter of the next line. Right under a letter with a cedilla, a comma or a dot under it, a ring or a hook still shares one row with that mark, and the marks of a letter with two share up to three.
4. **The page's gaps are in rem** in the room for lines. The rule for a game that starts at the stage's top keeps its own numbers: with rem there too, a larger font would have sent the game up by as much as 285px in some narrow windows.
5. **With a larger browser font** the game may sit lower than before this ticket (decision 6). With a 16px one it does not move.
6. **Two to four members in two columns** stays (decision 12), and `DESIGN.md` says so.
7. **Tests:** flashes are counted frame by frame; the leaderboard has to show at each height under the strip and over a share; `boardCovers` measures written names; a new journey has one member pass another after and during the flash.

**Rows with eight members at 1.25x,** before and after: 1536x730 has 4 and 4, 1536x650 has 3 and 3. 1366x650 has 4 and 3 by the sums, where the fourth had just room; Chromium's nearest window (it says 1367x650) had 3 already. A 20px font at 1366x768 goes from 4 lines to 3.

**Checks**

- Typecheck and lint pass. `pnpm test`: 676 of 676 in the Workers runtime, 191 of 191 in Playwright. The full run before it had one failure, a name the new journey shared with one of the People journeys; it has its own now.
- Each new or changed check was seen red without its fix, the pass after the flash and the pass during it each by itself.
- The dino states captured again, 14 of 14, beside `dino-leaderboard-06`. Of the 140 pictures at 1x (2x on a phone) with a 16px font, 139 are the same to the pixel outside the game's own drawing, whose clouds and ground are random. The other differs by 2 levels of 255 on a member's avatar in the bar. Those at 1.25x and with a 20px font have the taller lines.
- The reviewer's sums of the page's layout, with its gaps in rem: 7,091,040 sizes, none wrong.

**Not proved:** that the flash ends when reduced motion is turned on during it, by a test; and the larger fonts with a share live in a browser, which only the sums cover.

### On the test instance

`graeae-test`, version `0b3b5bc4-06ac-47e0-9282-ab1cb213d40c`: this branch at `b11315c2`, joined with `feat/road-to-1.0` and `fix/after-deploy-files` for the check only.

- Two throwaway members, each in a real run that ended at a cactus: the leaderboard over the game, centred, 28px above it; each member's own line; each other's best without a reload; a lower run that changes nothing; the leaderboard after a reload; none during a run; no page errors.
- An equal score stays behind the one who had it first (seen on the deploy before, at 47 each).
- A window of 390x664: under the keys, inside the stage, nothing scrolls sideways.
- A new best is away three times for 250ms and then stays, read from the line's opacity frame by frame.
- The members are removed. Real rooms' lines were not touched.

### The owner's answer, and the merge

The owner played it: the look is final, two columns for two to four members in a short window are fine, and it goes into `main` if a reviewer on simplicity alone finds it good.

- `main` with the 1.0 work is merged in. Two files conflicted, `room-client.svelte.ts` and `instance.ts`; both sides are kept.
- That reviewer, who had not seen the work before: "Good to merge as it is", with eight optional findings. All eight are done in `eb3b1ac3`, about 40 lines fewer; nothing in them changes behaviour or look.
- On that code: typecheck and lint pass; `pnpm test`, 776 of 776 in the Workers runtime and 248 of 248 in Playwright.
- The dino states captured before and after those eight, at every size: they differ only inside the game's own drawing, whose clouds and ground are random, but for a dozen pixels at an avatar's edge, by 2 levels of 255 at most.
- The instance `graeae-test` still runs the code from before those eight.

Still not proved: a real phone, Firefox, Safari and a real screen reader.
