# Watch toggles without the ring

Type: task
Status: resolved
Blocked by: none
Spec: ../spec.md

The owner's request (14 December 2026): the watched share icons in the bar (`PersonRow.svelte`, `shareIcon`) and the lit watch shortcut (`Shortcuts.svelte`) sit on a raised-2 pill with a 1px `--edge` inset ring (phase 01's D1). Repeated down every row, it reads as a grid of outlined boxes. The owner wants the pill without its ring (round 1 of phase 01, "C"). They have rejected these alternatives:
- an underline under the icon;
- a solid or filled glyph;
- a solid teal square, which is the fallback only.

The research behind this ticket: `.impeccable/review/watch-toggles/report.md`, with the mock at `.impeccable/review/show/watch-toggles-2.html`, candidate 1. The owner picked candidate 1.

**Why the ring can go:** WCAG 1.4.1's Understanding document counts a difference in lightness of 3:1 or more between two colours as a distinction beyond colour (the G183 reasoning). So if a watched glyph is 3:1 apart in luminance from an unwatched one, each glyph holds 3:1 on what is behind it, and the pill is a supplemental cue that needs no ratio. Round 1's C failed because the glyphs were only 2.72:1 (dark) and 1.35:1 (light) apart.

## What to do

- **Tokens (`src/app/app.css`):**
  - dark `--eye` goes from `#62d2de` to `#72e1ed`;
  - a new glyph role, `--eye-ink`: `#01353b` in light, `var(--eye)` in dark, and `var(--eye)` in both `prefers-contrast: more` blocks;
  - light's `--eye` stays `#00717d`, for the followed avatar's dot and the mark;
  - add `--color-eye-ink` to the `@theme` block and to `src/app/lib/merge.ts`'s token list, with its test.
- **Watched share icon:**
  - `bg-raised-2 text-eye-ink hover:bg-raised-2-hover hover:text-eye-ink`, with no ring in the default themes;
  - the ring (`--edge`) comes back only under `prefers-contrast: more`, where the gap cannot hold (1.93 and 1.21);
  - keep `forced-colors:border`.
- **Lit shortcut:** the same treatment. `fg` on raised-2 with no ring, the ring only under more contrast, and `forced-colors:border` kept. Its gap is already 4.11 (dark) and 4.62 (light).
- **Unwatched icons and unlit shortcuts:** on hover they show the raised-2 pill but keep the glyph `faint` (`hover:text-faint`). Today the ghost variant's `hover:text-fg` makes a hovered "off" icon look "on" in greyscale.
- **Other users of the dark `--eye`:** the avatar dot, the mark and the favicon only gain contrast. Check the favicon and README SVG literals, and update any that carry `#62d2de`.
- **Write-up and checks:**
  - Update DESIGN.md (the Eye, Dim/edge and Person Row paragraphs, and the Contrast paragraph) and `.impeccable/design.json`.
  - Rewrite the comments in `PersonRow.svelte` and `Shortcuts.svelte`.
  - Add both gap pairs (watched vs unwatched, lit vs unlit) to the colour audit, with their 3:1 target. The margins are about 0.13, so a later grey tweak must not quietly break them.

## Done when

- **Captures:** the bar's watched icons and lit shortcut show the plain pill with no ring, in both themes. Light's watched glyph is deep petrol. Nothing else changes, apart from the dark eye's small step brighter wherever it appears.
- **Under `prefers-contrast: more`:** the ring is there. Read it back from the built CSS, as phase 01's `contrast-more.mjs` did.
- **Journeys:** existing journeys that assert the ring are updated, not deleted. A check covers an unwatched icon keeping its faint glyph on hover.
- **Ratios:** every pair in the report's candidate 1 table is recomputed from the final `app.css` and holds.
- **The gate:**
  - `pnpm typecheck && pnpm lint && pnpm test`;
  - `pnpm perf`;
  - `GRAEAE_CAPTURE=p14-watch-toggles GRAEAE_CAPTURE_AGAINST=<13's final label> pnpm capture`.

## Comments

### Handoff (worker), 026c86f1

- **Tokens (`app.css`):**
  - dark `--eye` is `#72e1ed`;
  - the new `--eye-ink` is `#01353b` in light, `var(--eye)` in dark and in both more-contrast blocks;
  - light `--eye` stays `#00717d`;
  - `--color-eye-ink` is in `@theme`.
  - The comments on `--faint`, `--edge` and the more-contrast blocks now say what each does for the toggles.
- **`src/app/lib/merge.ts` is unchanged, on purpose.** tailwind-merge already takes any colour name. `merge.ts` lists only the theme's non-colour names, and its own comment says colours are left out. `test/merge.test.ts` checks every `@theme` name by itself, so it covers `--color-eye-ink` with no edit. I added two cases to its "a later class replaces" test, `text-eye-ink hover:text-eye-ink` and `text-faint hover:bg-raised-2 hover:text-faint` over the ghost variant's classes.
- **Watched share icon (`PersonRow.svelte`):** `bg-raised-2 text-eye-ink hover:bg-raised-2-hover hover:text-eye-ink`, plus `contrast-more:inset-ring contrast-more:inset-ring-edge forced-colors:border`. An icon not watched is `text-faint hover:bg-raised-2 hover:text-faint`. The comments are rewritten around the 1.4.1 lightness gap.
- **Lit shortcut (`Shortcuts.svelte`):** the same treatment, with `fg` on the pill. One not lit hovers to the pill with its glyph still faint.
- **Favicon and README icon:** `src/app/favicon.svg` and `assets/icon.svg` carry `#72e1ed`. No `#62d2de` is left outside history, the spec's record and the two early mocks in `.impeccable/reference/`, which are left as drawn.
- **DESIGN.md:**
  - the front matter has `eye`, plus new `eye-ink` and `eye-ink-light` entries;
  - updated paragraphs: the Eye, Dim/edge, Contrast (the gaps, and what more contrast does), Tone Not Lines, Person Row, Room (the lit shortcut), Ghost, Reconnecting, and the favicon's ratio (1.53:1 on a white tab).
- **`design.json`:** every `#62d2de` became `#72e1ed`. It gains the eye-ink entries, the person-row text, and a sample with no edge except under `prefers-contrast: more`. `.impeccable/surfaces/src-app.md` follows.
- **Ratios:**
  - The report's candidate 1 table, recomputed from the final `app.css` (`.impeccable/review/p14-watch-toggles/tables-final.mjs`), is identical to the report's (`c1-report.txt` against `c1-final.txt`).
  - The colour audit (`p1-colors/pairs.mjs`) gains both gap pairs at 3:1 and the ink on the pill: "0 failing pair(s) after" (`p14-watch-toggles/audit.md`).

    | Pair | Dark | Light |
    | --- | --- | --- |
    | watched vs unwatched glyph | 3.16 | 3.13 |
    | lit vs unlit | 4.11 | 4.62 |
    | eye-ink on raised-2 | 10.23 | 9.75 |
    | eye-ink on raised-2-hover | 8.71 | 8.62 |
  - Since the margins are thin, the same pairs are also held in the repo by the new `test/colours.test.ts`, which reads the values out of `app.css`:
    - every gap and glyph-on-pill pair at 3:1 or more in both themes;
    - under more contrast, the edge at 3:1 or more on every ground it meets;
    - a check that the gap really does close there, so the edge is needed.
- **Built CSS readback** (`p14-watch-toggles/contrast-more.mjs` and `.txt`, in Chromium on `dist/`):

  | | Edge | Border | Watched glyph |
  | --- | --- | --- | --- |
  | Default, dark | none | none | `#72e1ed` |
  | Default, light | none | none | `#01353b` |
  | More contrast, dark | inset 1px `#b9b9c1` | none | `#7eecf9` |
  | More contrast, light | inset 1px `#37373d` | none | `#044c54` |
  | Forced colours | none | solid 1px | n/a |

  The lit shortcut matches each row.
- **Journey:** no journey asserted the ring, so nothing needed updating. The new one is `watching.spec.ts`, "a watched share icon and a lit shortcut sit on a pill with no edge, which comes back under more contrast, and one not lit stays faint under the pointer". It checks:
  - the lit shortcut, and one not lit at rest and hovered (faint on the pill);
  - an unwatched icon at rest and hovered (faint on the pill);
  - the watched icon hovered and at rest (eye-ink, no edge);
  - more contrast (the edge);
  - forced colours (the border).

  Against HEAD's `app.css`, `PersonRow` and `Shortcuts` it fails as it should (`ring: "edge"` where "none" is expected).
- **Gate:**
  - typecheck and lint are clean;
  - Vitest 602 in 43 files;
  - Playwright 125 (chromium, the other projects and the loopback);
  - `pnpm perf` passed, every move ok;
  - `GRAEAE_CAPTURE=p14-watch-toggles GRAEAE_CAPTURE_AGAINST=p13-note-rules-r3 pnpm capture` passed.
- **Capture diff** (`p14-watch-toggles/capture-diff/`, before | after crops; `capture-classes.tsv`): 67 of 272 are byte-identical. Of the 205 that differ:
  - 148 show the bar. The watched icons and the lit "Watch nothing" lose their ring in both themes, the light glyph turns deep petrol, and the dark eye is a step brighter on the avatar dot and the reconnecting pill. On the 1920 owner pages, run data sits in the same shots.
  - 24 are the mark's lit dot, a step brighter in the dark theme only: rooms, invite, setup and nothing-here.
  - 24 are run data: the usage "now" tick, invite codes and ports, and room links.
  - 9 differ by bytes only, with no pixel past the threshold.
  - Nothing else changed.
- **Bar shots, before | after at 2x** (`p14-watch-toggles/shots/pairs/`, from `shots.spec.ts` and `shots.sh`, with HEAD's three files built for "before"): dark and light, plain and more contrast, at rest, with the pointer on Bia's unwatched webcam, and on "Watch everything".
- **Not verified:**
  - real Windows High Contrast (only Chromium's forced-colours emulation);
  - a colour-vision simulation of the new ink;
  - the favicon on a real browser tab.
- **Direction change:** D1 is amended in `spec.md` (the ring only under more contrast, eye-ink, hover keeps faint).

### Closed (orchestrator)

- **Code review:** approved. Its Should is applied in c0daeec9: under more contrast, light's `--eye-ink` keeps `#01353b` instead of following `--eye` (`#044c54`), which was lighter and contradicted the block's own rule. The gap there is 1.67, and the edge still comes back. Two nits are applied:
  - the ink's comment says that a block setting `--eye` below the root must declare the ink again;
  - `colours.test.ts` gives the reason for each edge separately.
- **Sol's design review:** approved (`better` on every room surface and on the dark mark, `same` elsewhere). Its test nit is applied: the watched and lit gaps are checked separately, and light's ink under more contrast is pinned to the default. Its evidence Should is applied: the built-CSS readback and ratio table were redone on c0daeec9 (`contrast-more-final.txt`, `tables-final-c0daeec9.md`). The `shots/pairs/light-more-*` close-ups still show the superseded `#044c54` glyph. Light's watched glyph is otherwise unchanged.
- **Gate on c0daeec9:**
  - typecheck and lint are clean;
  - `pnpm test` passed: Vitest 602, Playwright 125.
- **Owner check:** the build was opened for the owner in the local preview (`/r/den?sample=sharing`) before merge.
