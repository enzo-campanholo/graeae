# 02: Three prototypes of how it looks

Type: prototype
Status: resolved
Blocked by: none

Branch: `prototype/dino-leaderboard`, throwaway and never merged. Read `../spec.md` first, then
`DESIGN.md` (The Dino Game, Stage, Key Caps, the rules on colour, tone and motion), `PRODUCT.md` and
`docs/design/decided.md`. Use `/mattpocock-skills:prototype`, and `/better-layout`, `/better-ui` and
`/better-typography` for the craft. DESIGN.md wins where a skill disagrees with it.

**The question:** where does the leaderboard sit around the game, and what form does it take?

Three variants that differ in structure, not in styling, on the real room under
`pnpm dev:fake-media`, picked by the address as the last prototype's were
(`prototype/dino-game`: `?sample=…&variant=B`). Made-up scores, no instance work. Suggested, and
yours to improve:

- **A, a panel under the keys:** the stage's own raised panel, a row a member, in the place and
  manner of the shares' panel.
- **B, part of the game:** the scores in the game's own pixel type, in its own space (its sprite has digits
  and a few letters only; see what is possible for names), like an arcade cabinet.
- **C, a line that gives way:** compact and horizontal, or beside the game, so that nothing moves
  and a short window still holds it.

Each has to answer for all of these:

- Before the first run; after a run that is a new best, one that is not, and one that takes first
  place; an empty board; one member; 8 members; you in last place; a 40-character name; 5-digit
  scores.
- A share live at game over, whose panel also goes under the keys.
- During a run it is gone, and the game does not move when it comes or goes.
- 1920x953, 1366x768 and a phone (390x664, 750x342); dark, light and the game's night.

## Done when

- [x] The three run from one branch, each at an address.
- [x] Screenshots are in the main checkout's `.review/captures/dino-leaderboard-prototypes/`, named
      `<variant>--<state>.<theme>.<size>.png`: for each variant at least a full board after a new
      best, 8 members with you last, a share live too, and an empty board, at 1366x768 dark, the first
      also at 1920x953, in light and on the phone.
- [x] The report ranks them, says plainly what is weak in each, recommends one, and lists what to take from
      the others.

## Comments

### 24 December 2026: three prototypes, C recommended

On `prototype/dino-leaderboard`. Run `bash scripts/shell.sh 'pnpm dev:fake-media'` and add to the
address it prints:

`/r/den?sample=quiet&variant=A&state=best` (`variant`: `A`, `B` or `C`)

| `state` | What it shows |
| --- | --- |
| `best` | a new best, 3rd of 8 |
| `same` | a run that is not a new best |
| `first` | a new best that takes first place |
| `last` | 8 members, you last |
| `one` | the room's first score |
| `long` | 40-character names, 5-digit scores |
| `crowd` | 20 members, you 19th |
| `empty`, `before` | before a run: an empty board, a full one |
| `play` | nothing set up: play it |

`&shares=1` has Bia's screen live at game over, `&night=1` is the game's night, `&bar=0` hides the
yellow switcher. In every state Space plays a real run, and its score counts on the made-up board.

The pictures are in the main checkout's `.review/captures/dino-leaderboard-prototypes/`, named
`<variant>--<state>.<theme>.<size>.png`, where a share live is `share-live`.
`bash scripts/shell.sh 'bash scripts/capture/dino-leaderboard.sh'` takes them again in about a minute.

**Ranking: C, then A, then B.**

**C, beside the keys (recommended).** A bare list, headed "Leaderboard", at the right of the keys,
its scores ending where the game's own score ends.

- For it: the only one that holds 8 members in one column at 1366x768, and a share live takes
  nothing from it there. It uses room that was empty.
- Weak: the stage's lower half leans right, with nothing at the left of the keys. It is small and
  away from "GAME OVER", so a new best is easy to miss. A name past about 20 characters is cut, with
  no way to read the rest. On a narrow stage it is a different layout, under the keys.

**A, a panel under the keys.** The stage's raised panel with avatars, one column up to 4 members and two
past that.

- For it: the most like the rest of the room, centred, and the easiest to see.
- Weak: two columns read worse as a ranking, since 5th is level with 1st. With a share live it drops
  from 8 lines to 4, beside a panel that looks the same but is pressed, while this one is not.

**B, in the game's sky.** The scores in the game's own digits, names in pixels, "HI" by a new best, your line
flashing as the game's score does.

- For it: the most character, first in reading order, and never in the shares' way.
- Weak: it breaks two of DESIGN.md's rules (Geist Mono is for keys and code; no novelty type). Names
  are in capitals, cut at about 12 characters (9 on your line at a new best), and the cut's "…"
  reads as "_". It needs a second, hidden list for screen readers. On an upright phone 103px stay
  empty over the game during a run.

**Which lines show when not all fit,** in all three: the top ones; if yours is not among them it takes
the last line with its real place, so 7th of 8 on four lines reads 1, 2, 3, 7. Nothing says that
others are left out but the jump in the numbers.

**B's names** are Geist Mono at weight 700, drawn small and cut to whole pixels. It is under the SIL Open Font
License 1.1 and the app ships it already for the key caps, so it adds no font file. Latin, Cyrillic and
Vietnamese are in its files; each past basic Latin (6 to 15 kB) is fetched when first needed, and
nothing redraws the board when it lands, so such a name can first be drawn in a system font. Anything
else (Chinese, Arabic, emoji) falls to the system's font: an emoji would be a solid blob, and Arabic's
letters would not join. That is read from the code, not tried.

**C on a stage too narrow** (under 912px inside; the bar open in a window under about 1270px) goes under the keys:
up to 5 lines under its heading, always 5 on an upright phone. Where fewer than 3 lines fit, it is pairs with no
heading: two rows of two, or one row, first place and you, with a share live. The shares come first.

**Does the game keep its place?** Its top was measured at game over and in the run after.

| Size | A | B | C |
| --- | --- | --- | --- |
| 1920x953, 1366x768, 1024x700, share live or not | still | still | still |
| 390x664, share live or not | still | still | still |
| 750x342 | still | still | still |
| 750x342, share live | still | moves 7px | moves 19px |

At 390x664 with a share live the game stays, but the people under the stage go 137px down as the shares'
panel comes, and back up with the next run.

Those 30 measurements are a new best, with and without a share live. The other states were not measured.

**Found on the way**

- The game starts as it opens, so today "before the first run" never shows, and neither does an empty
  board: whoever finishes a run is on it. `empty` and `before` hold the game back to show them. I would leave
  the start as it is.
- "HI" is this device's best and the board is the member's, so on a second device they differ.
- Not looked at: more contrast, forced colours, Portuguese, a screen reader.

**What to change in C when it is built** (ticket 03)

1. Keep its place during a run (`visibility: hidden`), as here, so nothing moves.
2. From A: when the stage is too narrow, use A's panel under the keys rather than a bare list, so what is
   under the keys always looks like the shares' panel.
3. From B: draw the eye to a new best. The line arrives with `arrive-fade`; "new best" stays in
   foreground. No flash.
4. Give a cut name its full text, and leave a gap above your line where places are skipped.
5. On a short stage (750x342) start the game at the stage's top always: there the shares' panel takes
   the room over it, which is the 19px. With a share live, leave the board out there: it is below the
   panel, out of sight.
6. Say the end of a run in a status region: the score, whether it is your best here, and your place.
7. Leave out the empty board unless the game stops starting by itself.
8. Words in both languages: "Leaderboard", "you", "new best".

### The orchestrator's pick: C

Picked in the owner's absence, on the pictures and the ranking above; A and B stay on the prototype's
branch for the owner to choose from. Of the changes listed for C, all are taken but the second:

- **The bare list everywhere,** under the keys too, not A's panel. It reads well there already, it
  does not pass for something to press beside the shares' panel, and one form is less to keep.
- **No empty board** and no "before the first run": the game starts as it opens, and stays so.
- **Your line** carries your place in weight and foreground, and "· you" as the bar does, or "· new best" in its
  place when the run just ended is one.
