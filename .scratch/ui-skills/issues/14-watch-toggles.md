# Watch toggles without the ring

Type: task
Status: ready-for-agent
Blocked by: 13 (both edit DESIGN.md and `.impeccable/design.json`; start from 13's merge)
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
