# Colors: palette, tokens and contrast

Type: task
Status: resolved
Blocked by: 00
Spec: ../spec.md

Skill: `better-colors` (`~/.claude/skills/better-colors/SKILL.md`).
Captures: `GRAEAE_CAPTURE=p1-colors`, against the label of the last merged phase (the orchestrator names it in the worker's prompt).

## What to do

Audit every colour in the UI against the skill (palette structure, semantic tokens, contrast in both themes, states: hover, pressed, disabled, focus, selected), then fix what it finds. The skill reports only by default; in this phase, fix too. Take the colour findings from ticket 00's map.

## Done when

The spec's quality bar holds for this phase: tests, perf, captures, both design reviews with no `worse` and no blocking finding, and the Opus code review. Then it is merged into `main` and deployed to `graeae-test`.

## Comments

### Handoff (worker, 01)

Commit: see `git log` on `feat/ui-skills` ("UI skills 01: colours ..."). Captures: `p1-colors` against `p0-baseline`.

**What changed, by surface**

- Tokens (`src/app/app.css`), both themes unless said: muted-text, dim and faint lifted away from their surfaces (dark #8e8e95/#808087/#6b6b72 to #9a9aa1/#8b8b92/#717178; light #55555c/#65656c/#8a8a91 to #4f4f56/#5f5f66/#7a7a81), the order of the greys kept. Stop #f26d6d to #f87372 dark, #a02421 to #9b1f1d light. Warn light #a15c00 to #985400. Eye light #0a7f8b to #00717d (see D1). New: `--track` (#3a3a3f / #bfbfc3, the empty part of a meter or volume), `--raised-2-hover` (D3), `--edge` (D2, points at dim). A `prefers-contrast: more` block moves soft, muted-text, dim and faint about 0.1 OKLCH L further from the ground in each theme.
- Room: a watched share icon sits on the raised-2 pill (D1); lit shortcuts, "Hear only" while on and the foot panel's action hover to raised-2-hover; the tile pill's buttons hover to raised-2 (they hovered to raised, invisible on the raised pill); the volume track is the track grey.
- You: the name field has its edge and muted placeholder; Copy hovers to raised-2-hover; while asking, Keep hovers to raised-2 and Forget sits on its stop tint with a stronger hover.
- Owner page: inspector inputs and secondary buttons (Invites, Rooms, Usage, People) hover to raised-2-hover instead of nothing; every field has its edge; the confirm dialog's Cancel hovers to raised-2; People's Keep hovered down to raised on a raised inspector and now hovers to raised-2; People's asking row stays on raised so the stop tint keeps 4.5:1; Usage and the navigation meter use the track grey, and the projected stretch shows at 50% (was 30%).
- Ticks (`ui/checkbox`): a raised-2 box inside a 1.5px edge, filling with fg when ticked.
- Favicon and README icon (`src/app/favicon.svg`, `assets/icon.svg`): dark muted-text grey and dark eye by default, light faint grey and light eye under `prefers-color-scheme: light`.
- DESIGN.md and its sidecar `.impeccable/design.json`: frontmatter and prose carry every new value (track and track-light added), the Tone Not Lines rule amended for control edges, a Contrast paragraph added. `scripts/capture/contact-sheet.ts` caption grey follows muted-text. No old literal is left outside `.scratch/` (findings quoting the old values) and `.impeccable/reference/` (historical mockups, not shipped).

**Map findings**

- M1: fixed by D1 (pill) and the light eye.
- M2: fixed by D2 (edges on fields and unticked boxes).
- M3: faint lifted; faint icons hold 3:1 on every surface they sit on (3.11:1 light on raised-2 is the lowest).
- M4: dim lifted (4.63:1 on raised-2 both themes); placeholders moved to muted-text.
- M5: warn light darkened; 4.81:1 on the Usage inspector.
- M6: stop lightness moved so the tint buttons hold 4.5:1 at rest, hovered and confirm-hovered on raised.
- M7: muted-text over the 90% pill over white is 4.77:1 (was 4.10).
- M8: `--track` token, the projected stretch at 50%.
- M9: D3 `--raised-2-hover`.
- M10: the favicon follows the system theme.
- M11: `prefers-contrast: more` block.

**Found beyond the map, fixed**: ghost buttons on raised surfaces (Cancel in the confirm dialog, the tile pill, Keep while asking) hovered to raised, so hover showed nothing; People's Keep hovered down a step; the asking Forget buttons had no hover; the inspector's inputs and secondary buttons on raised-2 had no hover; the light eye and the darker faint came within 1.11:1 of each other.

**Not fixed, and why**

- The destructive ghost's pressed tint (stop/22) over a hovered raised-2 device row in People is 4.02:1 dark, 4.10:1 light. It shows only while the button is held down. Fixing it means a pastel dark stop (about #ff8d8b) or dropping the press step; both change the identity more than a held-down frame warrants. The asking row, which rests in that state, stays on raised (4.56:1).
- The focus ring's offset colour (`ring-offset-background` on surfaces that are not the ground) is left to phase 05 (focus). The ring itself is dim, 3.94:1 or more on every surface.
- `.impeccable/reference/*.html` keep the old literals: they are the historical mockups the direction was drawn from, not shipped.
- Index.html has no `theme-color` meta; the Worker serves no page of its own (it proxies), so there is no Worker page to colour.

**Not verified**

- Pictures over bright frames: computed for the worst cases (pill at 90% over pure white and pure black), not looked at over real video.
- Colour blindness: simulated (Machado 2009, protanopia, deuteranopia, tritanopia) on eye against faint, not checked by a person. With D1 watching no longer rests on colour alone.
- Forced colours (Windows High Contrast): not looked at; left to 06 with D4's transparent border.
- Hover and pressed states: not in the captures; their pairs are computed (table below).

**Verified beyond the captures**: `prefers-contrast: more` read back from the built CSS in Chromium (`emulateMedia({ contrast: "more" })`, `.impeccable/review/p1-colors/contrast-more.mjs`): soft, muted-text, dim, faint, and through them the edge and ring, take the stronger values in both themes and the usual ones without it. The map's `you--over-list.light` question: Appearance reads "Dark" there because the capture forces the light class over a stored dark choice; a capture artefact, not a colour fault.

**Captures**: `p1-colors` against `p0-baseline`, all three capture runs passing. Looked at both themes, both sizes: the D1 pills in the bar (`room--sample-busy`, `room--everything`), edges on every field and unticked box (`owner--rooms`, `owner--usage`, `you--*`), the track (`owner--usage`, the navigation meter), the budget strip, the pill over pictures (`room--sample-hover`). Nothing reads worse. The first set showed a member's two watched pills touching, reading as one block; a row's share icons now sit 2px apart (`PersonRow.svelte`, noted in DESIGN.md's Person Row).

**Direction changes**: D1, D2, D3 made as written in the spec ("Made in 01"); D1 carries the light eye change.

**Contrast** (WCAG 2, computed from the tokens in `app.css` before and after, tints composited over what holds them; `node .impeccable/review/p1-colors/audit.mjs <before.css> <after.css> --md`; "none" rows are separations the eye uses, with no WCAG target).

| Pair | Theme | Needs | Before | After |
| --- | --- | --- | --- | --- |
| fg text on ground | dark | 4.5:1 | 16.68 | 16.68 |
| fg text on ground | light | 4.5:1 | 17.90 | 17.90 |
| soft text on ground | dark | 4.5:1 | 10.08 | 10.08 |
| soft text on ground | light | 4.5:1 | 10.29 | 10.29 |
| muted-text on ground | dark | 4.5:1 | 6.05 | 7.04 |
| muted-text on ground | light | 4.5:1 | 6.73 | 7.39 |
| dim text on ground | dark | 4.5:1 | 5.02 | 5.81 |
| dim text on ground | light | 4.5:1 | 5.26 | 5.76 |
| fg text on stage | dark | 4.5:1 | 15.99 | 15.99 |
| fg text on stage | light | 4.5:1 | 19.67 | 19.67 |
| soft text on stage | dark | 4.5:1 | 9.66 | 9.66 |
| soft text on stage | light | 4.5:1 | 11.31 | 11.31 |
| muted-text on stage | dark | 4.5:1 | 5.80 | 6.75 |
| muted-text on stage | light | 4.5:1 | 7.39 | 8.12 |
| dim text on stage | dark | 4.5:1 | 4.81 | 5.57 |
| dim text on stage | light | 4.5:1 | 5.78 | 6.33 |
| fg text on raised | dark | 4.5:1 | 15.02 | 15.02 |
| fg text on raised | light | 4.5:1 | 16.23 | 16.23 |
| soft text on raised | dark | 4.5:1 | 9.07 | 9.07 |
| soft text on raised | light | 4.5:1 | 9.33 | 9.33 |
| muted-text on raised | dark | 4.5:1 | 5.44 | 6.34 |
| muted-text on raised | light | 4.5:1 | 6.10 | 6.70 |
| dim text on raised | dark | 4.5:1 | 4.52 | 5.24 |
| dim text on raised | light | 4.5:1 | 4.77 | 5.22 |
| fg text on raised-2 | dark | 4.5:1 | 13.28 | 13.28 |
| fg text on raised-2 | light | 4.5:1 | 14.38 | 14.38 |
| soft text on raised-2 | dark | 4.5:1 | 8.03 | 8.03 |
| soft text on raised-2 | light | 4.5:1 | 8.26 | 8.26 |
| muted-text on raised-2 | dark | 4.5:1 | 4.82 | 5.61 |
| muted-text on raised-2 | light | 4.5:1 | 5.40 | 5.94 |
| dim text on raised-2 | dark | 4.5:1 | 4.00 | 4.63 |
| dim text on raised-2 | light | 4.5:1 | 4.23 | 4.63 |
| muted-text placeholder on raised-2-hover (hovered inspector input) | dark | 4.5:1 | 4.82 | 4.77 |
| muted-text placeholder on raised-2-hover (hovered inspector input) | light | 4.5:1 | 5.40 | 5.25 |
| fg text on raised-2-hover (hovered secondary on raised-2) | dark | 4.5:1 | 13.28 | 11.30 |
| fg text on raised-2-hover (hovered secondary on raised-2) | light | 4.5:1 | 14.38 | 12.71 |
| soft text on raised-2-hover | dark | 4.5:1 | 8.03 | 6.83 |
| soft text on raised-2-hover | light | 4.5:1 | 8.26 | 7.31 |
| primary-text on primary-fill | dark | 4.5:1 | 16.68 | 16.68 |
| primary-text on primary-fill | light | 4.5:1 | 17.90 | 17.90 |
| primary-text on primary-fill/88 over ground (hover) | dark | 4.5:1 | 12.90 | 12.90 |
| primary-text on primary-fill/88 over ground (hover) | light | 4.5:1 | 13.58 | 13.58 |
| primary-text on primary-fill/88 over raised (hover) | dark | 4.5:1 | 13.11 | 13.11 |
| primary-text on primary-fill/88 over raised (hover) | light | 4.5:1 | 13.82 | 13.82 |
| ground tick on fg (checked box) | dark | 3:1 | 16.68 | 16.68 |
| ground tick on fg (checked box) | light | 3:1 | 17.90 | 17.90 |
| stop text on stop/14 over ground | dark | 4.5:1 | 5.72 | 6.07 |
| stop text on stop/14 over ground | light | 4.5:1 | 5.46 | 5.76 |
| stop text on stop/14 over stage | dark | 4.5:1 | 5.39 | 5.71 |
| stop text on stop/14 over stage | light | 4.5:1 | 5.97 | 6.30 |
| stop text on stop/14 over raised | dark | 4.5:1 | 4.99 | 5.28 |
| stop text on stop/14 over raised | light | 4.5:1 | 4.98 | 5.26 |
| stop text on stop/14 over raised-2 | dark | 4.5:1 | 4.38 | 4.63 |
| stop text on stop/14 over raised-2 | light | 4.5:1 | 4.45 | 4.69 |
| stop text on stop/22 over ground (pressed) | dark | 4.5:1 | 4.99 | 5.25 |
| stop text on stop/22 over ground (pressed) | light | 4.5:1 | 4.74 | 4.98 |
| stop text on stop/22 over stage (pressed) | dark | 4.5:1 | 4.69 | 4.93 |
| stop text on stop/22 over stage (pressed) | light | 4.5:1 | 5.17 | 5.43 |
| stop text on stop/22 over raised (confirm hover) | dark | 4.5:1 | 4.34 | 4.56 |
| stop text on stop/22 over raised (confirm hover) | light | 4.5:1 | 4.35 | 4.56 |
| stop text on stop/22 over raised-2 (asking row hover) | dark | 4.5:1 | 3.83 | 4.02 (below; see "Not fixed") |
| stop text on stop/22 over raised-2 (asking row hover) | light | 4.5:1 | 3.90 | 4.10 (below; see "Not fixed") |
| stop ring (invalid) on stage | dark | 3:1 | 6.45 | 6.90 |
| stop ring (invalid) on stage | light | 3:1 | 7.58 | 8.05 |
| stop ring (invalid) on raised | dark | 3:1 | 6.06 | 6.48 |
| stop ring (invalid) on raised | light | 3:1 | 6.25 | 6.64 |
| warn text on stage (statement, People) | dark | 4.5:1 | 10.22 | 10.22 |
| warn text on stage (statement, People) | light | 4.5:1 | 5.19 | 5.83 |
| warn text on raised (Usage inspector) | dark | 4.5:1 | 9.60 | 9.60 |
| warn text on raised (Usage inspector) | light | 4.5:1 | 4.28 | 4.81 |
| warn icon on warn/8 over stage (budget strip) | dark | 3:1 | 8.96 | 8.96 |
| warn icon on warn/8 over stage (budget strip) | light | 3:1 | 4.66 | 5.21 |
| soft text on warn/8 over stage (budget strip) | dark | 4.5:1 | 8.46 | 8.46 |
| soft text on warn/8 over stage (budget strip) | light | 4.5:1 | 10.16 | 10.10 |
| muted-text on warn/8 over stage (budget strip) | dark | 4.5:1 | 5.08 | 5.91 |
| muted-text on warn/8 over stage (budget strip) | light | 4.5:1 | 6.64 | 7.26 |
| eye icon on ground (watched, row at rest, before D1) | dark | 3:1 | 11.05 | 11.05 |
| eye icon on ground (watched, row at rest, before D1) | light | 3:1 | 4.32 | 5.22 |
| eye icon on raised (watched, followed row, before D1) | dark | 3:1 | 9.95 | 9.95 |
| eye icon on raised (watched, followed row, before D1) | light | 3:1 | 3.92 | 4.73 |
| eye icon on raised-2 (D1 pill) | dark | 3:1 | 8.80 | 8.80 |
| eye icon on raised-2 (D1 pill) | light | 3:1 | 3.47 | 4.19 |
| eye icon on raised-2-hover (D1 pill hovered) | dark | 3:1 | 8.80 | 7.49 |
| eye icon on raised-2-hover (D1 pill hovered) | light | 3:1 | 3.47 | 3.71 |
| eye dot on raised (followed row avatar) | dark | 3:1 | 9.95 | 9.95 |
| eye dot on raised (followed row avatar) | light | 3:1 | 3.92 | 4.73 |
| faint icon on ground (unwatched, shortcuts at rest) | dark | 3:1 | 3.72 | 4.06 |
| faint icon on ground (unwatched, shortcuts at rest) | light | 3:1 | 3.12 | 3.88 |
| faint icon on raised (unwatched on a followed or hovered row) | dark | 3:1 | 3.35 | 3.66 |
| faint icon on raised (unwatched on a followed or hovered row) | light | 3:1 | 2.83 | 3.51 |
| faint icon on raised-2 | dark | 3:1 | 2.96 | 3.24 |
| faint icon on raised-2 | light | 3:1 | 2.51 | 3.11 |
| faint icon on stage | dark | 3:1 | 3.57 | 3.89 |
| faint icon on stage | light | 3:1 | 3.43 | 4.26 |
| faint icon on letterbox (a picture not yet arrived) | dark | 3:1 | 3.85 | 4.21 |
| faint icon on letterbox (a picture not yet arrived) | light | 3:1 | 5.74 | 4.62 |
| eye vs faint (luminance apart; colour alone before D1) | dark | none | 2.97 | 2.72 |
| eye vs faint (luminance apart; colour alone before D1) | light | none | 1.39 | 1.35 |
| fg glyph on raised-2 (lit shortcut) | dark | 3:1 | 13.28 | 13.28 |
| fg glyph on raised-2 (lit shortcut) | light | 3:1 | 14.38 | 14.38 |
| edge / focus ring on ground | dark | 3:1 | n/a | 5.81 |
| edge / focus ring on ground | light | 3:1 | n/a | 5.76 |
| edge / focus ring on stage | dark | 3:1 | n/a | 5.57 |
| edge / focus ring on stage | light | 3:1 | n/a | 6.33 |
| edge / focus ring on raised | dark | 3:1 | n/a | 5.24 |
| edge / focus ring on raised | light | 3:1 | n/a | 5.22 |
| edge / focus ring on raised-2 | dark | 3:1 | n/a | 4.63 |
| edge / focus ring on raised-2 | light | 3:1 | n/a | 4.63 |
| edge / focus ring on raised-2-hover | dark | 3:1 | n/a | 3.94 |
| edge / focus ring on raised-2-hover | light | 3:1 | n/a | 4.09 |
| edge (input) vs its raised fill | dark | 3:1 | n/a | 5.24 |
| edge (input) vs its raised fill | light | 3:1 | n/a | 5.22 |
| fg checked box on raised (inspector) | dark | 3:1 | 15.02 | 15.02 |
| fg checked box on raised (inspector) | light | 3:1 | 16.23 | 16.23 |
| fg checked box on raised-2 (hovered row) | dark | 3:1 | 13.28 | 13.28 |
| fg checked box on raised-2 (hovered row) | light | 3:1 | 14.38 | 14.38 |
| track on stage (Usage section) | dark | none | 1.20 | 1.67 |
| track on stage (Usage section) | light | none | 1.37 | 1.83 |
| track on ground (navigation meter) | dark | none | 1.26 | 1.74 |
| track on ground (navigation meter) | light | none | 1.24 | 1.67 |
| track on raised | dark | none | 1.13 | 1.57 |
| track on raised | light | none | 1.13 | 1.51 |
| soft fill on track | dark | 3:1 | 8.03 | 5.79 |
| soft fill on track | light | 3:1 | 8.26 | 6.17 |
| warn fill on track | dark | 3:1 | 8.49 | 6.13 |
| warn fill on track | light | 3:1 | 3.79 | 3.18 |
| stop fill on track | dark | 3:1 | 5.36 | 4.14 |
| stop fill on track | light | 3:1 | 5.54 | 4.39 |
| fg today tick on track | dark | 3:1 | 13.28 | 9.59 |
| fg today tick on track | light | 3:1 | 14.38 | 10.73 |
| fg today tick on stage | dark | 3:1 | 15.99 | 15.99 |
| fg today tick on stage | light | 3:1 | 19.67 | 19.67 |
| fg on raised/90 over #ffffff | dark | 4.5:1 | 11.30 | 11.30 |
| fg on raised/90 over #ffffff | light | 4.5:1 | 16.55 | 16.55 |
| soft on raised/90 over #ffffff (Click for sound, Reconnecting) | dark | 4.5:1 | 6.83 | 6.83 |
| soft on raised/90 over #ffffff (Click for sound, Reconnecting) | light | 4.5:1 | 9.51 | 9.51 |
| muted-text on raised/90 over #ffffff (pill icons, quality options) | dark | 4.5:1 | 4.10 | 4.77 |
| muted-text on raised/90 over #ffffff (pill icons, quality options) | light | 4.5:1 | 6.22 | 6.83 |
| dim on raised/90 over #ffffff (muted speaker) | dark | 3:1 | 3.40 | 3.94 |
| dim on raised/90 over #ffffff (muted speaker) | light | 3:1 | 4.87 | 5.33 |
| knob fg on raised/90 over #ffffff | dark | 3:1 | 11.30 | 11.30 |
| knob fg on raised/90 over #ffffff | light | 3:1 | 16.55 | 16.55 |
| fg on raised/90 over #000000 | dark | 4.5:1 | 15.37 | 15.37 |
| fg on raised/90 over #000000 | light | 4.5:1 | 12.99 | 12.99 |
| soft on raised/90 over #000000 (Click for sound, Reconnecting) | dark | 4.5:1 | 9.28 | 9.28 |
| soft on raised/90 over #000000 (Click for sound, Reconnecting) | light | 4.5:1 | 7.47 | 7.47 |
| muted-text on raised/90 over #000000 (pill icons, quality options) | dark | 4.5:1 | 5.57 | 6.48 |
| muted-text on raised/90 over #000000 (pill icons, quality options) | light | 4.5:1 | 4.88 | 5.36 |
| dim on raised/90 over #000000 (muted speaker) | dark | 3:1 | 4.62 | 5.36 |
| dim on raised/90 over #000000 (muted speaker) | light | 3:1 | 3.82 | 4.18 |
| knob fg on raised/90 over #000000 | dark | 3:1 | 15.37 | 15.37 |
| knob fg on raised/90 over #000000 | light | 3:1 | 12.99 | 12.99 |
| fg on popover (tooltip) | dark | 4.5:1 | 13.28 | 13.28 |
| fg on popover (tooltip) | light | 4.5:1 | 14.38 | 14.38 |
| muted-text kbd on popover | dark | 4.5:1 | 4.82 | 5.61 |
| muted-text kbd on popover | light | 4.5:1 | 5.40 | 5.94 |
| fg on selection over stage | dark | 4.5:1 | 8.61 | 8.61 |
| fg on selection over stage | light | 4.5:1 | 14.46 | 14.46 |
| soft on selection over stage | dark | 4.5:1 | 5.20 | 5.20 |
| soft on selection over stage | light | 4.5:1 | 8.31 | 8.31 |
| muted-text on selection over ground | dark | none | 3.36 | 3.91 |
| muted-text on selection over ground | light | none | 4.96 | 5.45 |
| mark-dot on ground | dark | none | 1.46 | 1.46 |
| mark-dot on ground | light | none | 1.34 | 1.34 |
| eye (mark) on ground | dark | none | 11.05 | 11.05 |
| eye (mark) on ground | light | none | 4.32 | 5.22 |
| stage panel on letterbox/60 over stage (You over the room) | dark | none | 1.05 | 1.05 |
| stage panel on letterbox/60 over stage (You over the room) | light | none | 5.20 | 5.20 |
| ground panel on letterbox/60 over stage (owner over the room) | dark | none | 1.01 | 1.01 |
| ground panel on letterbox/60 over stage (owner over the room) | light | none | 4.73 | 4.73 |
| projected stretch vs track (soft/30 on raised-2 -> soft/50 on track) | dark | none | 1.95 | 2.63 |
| projected stretch vs track (soft/30 on raised-2 -> soft/50 on track) | light | none | 1.67 | 2.25 |
| projected stretch vs soft fill | dark | none | 4.11 | 2.20 |
| projected stretch vs soft fill | light | none | 4.96 | 2.74 |
| projected warn stretch vs track | dark | none | 1.98 | 2.70 |
| projected warn stretch vs track | light | none | 1.44 | 1.76 |

### Round 2 (worker, 01)

The gate (code review approve; Sol and Neon "changes required", `.impeccable/review/p1-colors/review-sol.md`, `review-neon.md`), fixed in one new commit on `feat/ui-skills` after 76f3b9b7. Captures: `p1-colors-r2` against `p0-baseline`. Three new states: `room--sample-mixed` (the busy room with Bia's webcam and Duda's screen not watched, so rows hold a watched icon beside one that is not, and Duda reconnecting), `room--sample-mixed-hover` (Bia's mixed row hovered) and `owner--usage-under-80` (the soft meter with fill, projection and track left over); the followed row is in `room--sample-one`. The numbers are from `.impeccable/review/p1-colors/r2.mjs`, which reads both themes and both contrast settings from `app.css`; the built CSS was also read in Chromium (`contrast-more.mjs`).

**Blocking**

1. `::selection`: done. Selected words turn `fg` (`color: var(--fg)` beside the wash), whatever grey they were. On the wash, dark / light: ground 9.27 / 13.20, stage 8.61 / 14.46, raised 7.89 / 12.01, raised-2 6.90 / 10.69, raised-2-hover 5.95 / 9.50; higher under more contrast. Round 1 left soft at 4.17 (dark, raised-2), muted at 3.63 and dim at 3.00 (dark, stage).
2. M1 watched cue: done. The pill sits inside a 1px `--edge` (`inset-ring inset-ring-edge`); the eye stays on the glyph, and the unwatched icon gets no edge. The edge against the pill inside it: 4.63 both themes (3.94 / 4.09 hovered); against the row around it: 5.81 / 5.76 at rest (ground), 5.24 / 5.22 hovered or followed (raised). The pill alone was 1.13 to 1.26. The lit shortcut takes the same edge, so the two still read as one pill. Seen in `room--sample-mixed*` and `room--sample-one`, both themes: Bia's hovered row and Duda's row put an edged eye beside a faint ghost.
3. M3 reconnecting: done. The button no longer fades. The glyph, the pill and the edge stay at full strength (the eye 8.80 / 4.19 on its pill, where round 1 put the whole button at 40%), and a 5px soft dot in the icon's top-right corner breathes as a reconnecting avatar does (1.6s, to 40%, still at 55% under reduced motion, CanvasText under forced colours). At its peak the dot is 8.03 / 8.26 on the pill and 9.07 to 10.29 on the row. At its 40% trough it is 2.02 to 2.47, which is the motion itself; the name's "· reconnecting" and the icon's accessible name carry the state.
4. M8 usage forecast: done. The empty track stays. The month so far is solid; past a 2px gap of track where it ends, a dashed stretch in the same full colour (4px dashes, 3px track) runs on to the projection. Actual, projected and empty differ by shape, each against the track at soft 5.79 / 6.17, warn 6.13 / 3.18, stop 4.14 / 4.39 (the fill's end against the gap, and each dash against the track between them). Seen in `owner--usage-under-80` (soft) and `owner--usage-past-80` (warn, where the projection runs to the end), both themes.
5. M6 Forget on a hovered device row: done. That Forget (`People.svelte`, the row not asking) takes `hover:bg-stop/8 active:bg-stop/15`; glyph and confirm unchanged. On raised-2: hover 5.11 / 5.18, pressed 4.55 / 4.62 (were 4.02 / 4.10 pressed).

**Should**

6. `prefers-contrast: more`: done. The eye, warn and stop move in both themes (hue kept, chroma cut to the gamut), and so does dark soft. Neon's values check out (right direction, hue kept), but some fall short of the shift; the ones used go as far as each hue allows:
   - light: eye #044c54 (L −0.12; Neon's #00525c −0.10), warn #713d01 (−0.10, the same as Neon's #703c00), stop #5d0004 (−0.15; #781110 −0.08)
   - dark: soft #e0e0e6 (+0.12; #d8d8de +0.10), eye #7eecf9 (+0.08), warn #ffc97e (+0.06), stop #fe9d99 (+0.08; #ff9492 +0.065)
   - the greys move 0.15 (dark fg stops at white, +0.056), the track 0.08
   - the 0.15 target is met for the greys and light stop. Dark's signals turn pastel or white past about 0.08, and light's eye and warn turn brown or black, so those stop short.

   The order on every surface holds: on raised-2, eye 7.08 over faint 5.85 (light) and 11.38 over 5.89 (dark). Warn in light (7.31 on raised) sits under dim (9.75) and over faint, as in normal contrast. The luminance gap between eye and faint narrows under more (1.21 light), and the edge now carries watching.
7. Scoped: done. The blocks are `:root:not(.dark, [data-theme])` and `.dark:not([data-theme])`. Read in Chromium: a `[data-theme]` root keeps its normal tokens under more. The block's comment and DESIGN.md's One Block Rule say a theme carries its own prefers-contrast variant.
8. PersonRow unwatched hover: done, `hover:bg-raised-2` (faint 3.24 / 3.11 on it; the glyph is unchanged on hover).
9. Forced colours: done. `forced-colors:border` on both input branches and `forced-colors:border-[1.5px]` on the checkbox, so the edge is drawn where the shadow is dropped. Read in Chromium: no border normally (shadow set), and under `forced-colors: active` a 1px solid system-colour border, with the shadow gone. The box's 1.5px snaps to 1px at 1x.

**Nits**: all done.
- `aria-invalid:inset-ring-destructive` is on both input branches.
- Comments beside `--raised-2-hover` and `--edge`, plus the One Block Rule, say a block that sets `--raised-2`, `--fg` or `--dim` declares the derived tokens again.
- DESIGN.md's contrast paragraph names no exception now. It says which two things are measured but held to no ratio (the pill's fill against the row; a breathing trough) and gives the more-contrast shifts as they are.
- The Usage comment describes the dashes.
- PersonRow's header names the watched cue and the reconnecting dot.

**Found while measuring, fixed**: under more contrast in light, faint darkened toward the letterbox, so a share's kind waiting for its picture fell to 2.46:1. It now reads a new `--letterbox-icon` (faint's grey in each theme, #9e9ea5 under more in both): 4.21 / 4.62, and 7.65 / 7.39 under more. It is in DESIGN.md's frontmatter and colours, and in the sidecar.

**Docs**:
- DESIGN.md covers: the Stop Red lighter steps, Dim and the Tone Not Lines rule (the pill's edge, the forced-colours border), Letterbox Icon, the selection, the Contrast paragraph, the One Block Rule, Inputs (the invalid inset ring, forced colours), Person Row (the edge, the unwatched hover, the dot) and the Usage Meter (dashes and gap).
- `.impeccable/design.json`: the watched specimen's edge, the motion entry for the dot, and the letterbox-icon tokens.
- The spec: D1 amended (the edge, the dot, the new captures) and D2's forced-colours note.

**Carried to phase 06, not done**: the tile pill and the volume rail over video (Sol 6, Neon 5).

**Not verified**:
- Forced colours in a real Windows High Contrast theme: Chromium's emulation only.
- `prefers-contrast: more` was read as computed tokens, not captured.
- Pictures over bright frames, as before.

| Pair | Theme | Needs | Round 2 | Round 2, more contrast |
| --- | --- | --- | --- | --- |
| stop text on stop/22 over raised-2 (round 1's press on a hovered device row; no longer drawn) | dark | none | 4.02 | 4.93 |
| stop text on stop/22 over raised-2 (round 1's press on a hovered device row; no longer drawn) | light | none | 4.10 | 6.63 |
| stop text on stop/8 over raised-2 (Forget hovered on a hovered device row) | dark | 4.5:1 | 5.11 | 6.72 |
| stop text on stop/8 over raised-2 (Forget hovered on a hovered device row) | light | 4.5:1 | 5.18 | 8.93 |
| stop text on stop/15 over raised-2 (Forget pressed on a hovered device row) | dark | 4.5:1 | 4.55 | 5.78 |
| stop text on stop/15 over raised-2 (Forget pressed on a hovered device row) | light | 4.5:1 | 4.62 | 7.73 |
| warn text on raised (Usage inspector) | dark | 4.5:1 | 9.60 | 11.73 |
| warn text on raised (Usage inspector) | light | 4.5:1 | 4.81 | 7.31 |
| eye icon on raised-2 (D1 pill) | dark | 3:1 | 8.80 | 11.38 |
| eye icon on raised-2 (D1 pill) | light | 3:1 | 4.19 | 7.08 |
| eye icon on raised-2-hover (D1 pill hovered) | dark | 3:1 | 7.49 | 9.53 |
| eye icon on raised-2-hover (D1 pill hovered) | light | 3:1 | 3.71 | 6.22 |
| faint icon on raised (unwatched on a followed or hovered row) | dark | 3:1 | 3.66 | 6.65 |
| faint icon on raised (unwatched on a followed or hovered row) | light | 3:1 | 3.51 | 6.60 |
| faint icon on raised-2 | dark | 3:1 | 3.24 | 5.89 |
| faint icon on raised-2 | light | 3:1 | 3.11 | 5.85 |
| letterbox-icon on letterbox (a picture not yet arrived) | dark | 3:1 | 4.21 | 7.65 |
| letterbox-icon on letterbox (a picture not yet arrived) | light | 3:1 | 4.62 | 7.39 |
| pill edge vs the pill's raised-2 (inside) | dark | 3:1 | 4.63 | 8.04 |
| pill edge vs the pill's raised-2 (inside) | light | 3:1 | 4.63 | 8.64 |
| pill edge vs the hovered pill's raised-2-hover (inside) | dark | 3:1 | 3.94 | 6.73 |
| pill edge vs the hovered pill's raised-2-hover (inside) | light | 3:1 | 4.09 | 7.59 |
| pill edge vs ground (row at rest) | dark | 3:1 | 5.81 | 10.09 |
| pill edge vs ground (row at rest) | light | 3:1 | 5.76 | 10.76 |
| pill edge vs raised (row hovered or followed) | dark | 3:1 | 5.24 | 9.09 |
| pill edge vs raised (row hovered or followed) | light | 3:1 | 5.22 | 9.75 |
| raised-2 pill vs ground (round 1's only cue) | dark | none | 1.26 | 1.26 |
| raised-2 pill vs ground (round 1's only cue) | light | none | 1.24 | 1.24 |
| raised-2 pill vs raised (round 1's only cue) | dark | none | 1.13 | 1.13 |
| raised-2 pill vs raised (round 1's only cue) | light | none | 1.13 | 1.13 |
| soft dot on raised-2 (watched, reconnecting) | dark | 3:1 | 8.03 | 11.92 |
| soft dot on raised-2 (watched, reconnecting) | light | 3:1 | 8.26 | 13.19 |
| soft dot on ground (unwatched, row at rest) | dark | 3:1 | 10.08 | 14.97 |
| soft dot on ground (unwatched, row at rest) | light | 3:1 | 10.29 | 16.42 |
| soft dot on raised (unwatched, row hovered) | dark | 3:1 | 9.07 | 13.48 |
| soft dot on raised (unwatched, row hovered) | light | 3:1 | 9.33 | 14.88 |
| soft dot at 40% on raised-2 (trough) | dark | none | 2.47 | 3.12 |
| soft dot at 40% on raised-2 (trough) | light | none | 2.02 | 2.42 |
| soft dot at 40% on ground (trough) | dark | none | 2.47 | 3.15 |
| soft dot at 40% on ground (trough) | light | none | 2.12 | 2.52 |
| eye glyph on its pill while reconnecting (round 1: whole button at 40%) | dark | 3:1 | 8.80 | 11.38 |
| eye glyph on its pill while reconnecting (round 1: whole button at 40%) | light | 3:1 | 4.19 | 7.08 |
| projected soft dash vs track (between dashes and the gap) | dark | 3:1 | 5.79 | 6.19 |
| projected soft dash vs track (between dashes and the gap) | light | 3:1 | 6.17 | 7.44 |
| projected warn dash vs track | dark | 3:1 | 6.13 | 5.39 |
| projected warn dash vs track | light | 3:1 | 3.18 | 3.65 |
| actual fill's end vs the 2px gap of track (soft) | dark | 3:1 | 5.79 | 6.19 |
| actual fill's end vs the 2px gap of track (soft) | light | 3:1 | 6.17 | 7.44 |
| actual fill's end vs the 2px gap of track (warn) | dark | 3:1 | 6.13 | 5.39 |
| actual fill's end vs the 2px gap of track (warn) | light | 3:1 | 3.18 | 3.65 |
| actual fill's end vs the 2px gap of track (stop) | dark | 3:1 | 4.14 | 4.07 |
| actual fill's end vs the 2px gap of track (stop) | light | 3:1 | 4.39 | 5.90 |
| selected text (fg) on selection over ground | dark | 4.5:1 | 9.27 | 10.25 |
| selected text (fg) on selection over ground | light | 4.5:1 | 13.20 | 13.88 |
| selected text (fg) on selection over stage | dark | 4.5:1 | 8.61 | 9.52 |
| selected text (fg) on selection over stage | light | 4.5:1 | 14.46 | 15.21 |
| selected text (fg) on selection over raised | dark | 4.5:1 | 7.89 | 8.72 |
| selected text (fg) on selection over raised | light | 4.5:1 | 12.01 | 12.62 |
| selected text (fg) on selection over raised-2 | dark | 4.5:1 | 6.90 | 7.62 |
| selected text (fg) on selection over raised-2 | light | 4.5:1 | 10.69 | 11.22 |
| selected text (fg) on selection over raised-2-hover | dark | 4.5:1 | 5.95 | 6.50 |
| selected text (fg) on selection over raised-2-hover | light | 4.5:1 | 9.50 | 9.91 |

### Round 3 (orchestrator, 12 December 2026)

Round 2 (6617eb08): Neon approve, code review approve, Sol changes required. Both design reviewers
and the code review named the same two gaps, fixed here by the orchestrator:

- Forced colours dropped the watched pill and the lit shortcut's edge (a shadow), so watched and
  not watched looked alike there: both take `forced-colors:border`, as fields and ticks do.
- The reconnecting dot held at 55% under reduced motion (2.64 to 2.98:1 in light) although it can
  be the only sign: it stays solid under reduced motion and breathes no lower than 65% (Sol: 3.26:1
  on the worst light hovered pill).
- Also: the dark more-contrast track goes to `#46464b` (Sol: amber and red fills gain contrast
  against it, 6.21 and 4.69:1, where `#4f4f55` lost it); the dashed forecast moves with the fill
  (`transition-[left,width] duration-300`), so the 2px gap holds; the comments and DESIGN.md say
  the dashes are soft, or amber when heading past the budget; the derived-token comments say only a
  block below the root redeclares them; `--letterbox-icon` reads `var(--faint)` in the base blocks.
- Correction to round 2's item 8: an unwatched icon's glyph turns fg on hover (the ghost variant),
  as the design.json specimen shows.

Dropped as scope creep: a forced-colours drawing of the usage meter (its figures say the same in
text). Carried: the tile pill and volume rail over video to 06; focus under forced colours (a
pre-existing gap) to 05. The capture wait at `journeys.capture.ts:304-307` is left as is: today's
run starts near 0 GB, so it waits on the right figures.

### Closed (orchestrator)

Round 3 is d1f66a64; its code review asked only for three DESIGN.md wording fixes (the share
dot's trough is measured, the dark more-contrast track moves less than 0.08, the watched icon and
lit shortcut join the forced-colours borders), made in 6b8e301a. Checked on the branch merged with
main's faster checks: typecheck and lint clean, 590 Vitest and 84 browser tests pass, perf passes,
193 captures (`p1-colors-r3` against `p0-baseline`). An earlier run's one failure was
`language.spec.ts:80`, the flake ticket 12 fixes. Reviews: Neon approved round 2; Sol's round-2
blocking items are fixed in round 3; code review approved rounds 1 to 3. Merged into main at
6b8e301a and deployed to graeae-test, Current Version ID f0a77dbb-5412-448c-8377-a8cb22bbfad4. No
real-media check applies (colour only). Left: the items carried to 05 and 06 above.
