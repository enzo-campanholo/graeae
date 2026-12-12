# Colors: palette, tokens and contrast

Type: task
Status: ready-for-agent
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
