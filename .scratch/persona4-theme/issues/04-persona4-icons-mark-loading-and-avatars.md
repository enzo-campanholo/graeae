# 04: Swappable Persona 4 icons, broadcast mark, loading slot, and party-accent avatars

**What to build:** Replace all 30 app icons through a single typed icon wrapper that keeps the exact existing Lucide icons in default modes and renders a cohesive custom Persona 4 SVG icon set when Persona 4 is active. Alongside the icon set, deliver the Persona 4 television/broadcast brand mark and loading animation (preserving hold-back timing), dynamic Persona 4 favicon, and Persona 4 party-badge member avatars carrying deterministic colors from the Design Bible's 8-color Investigation Team palette for present members (desaturated for absent members).

Spec: [Aesthetic, typography, and icons](../spec.md#aesthetic-typography-and-icons), [Swappable icon, mark, and avatar layer](../spec.md#swappable-icon-mark-and-avatar-layer).

Blocked by: 01, 03

Status: ready-for-agent

- [x] All 30 unique UI icons across the app render through a single typed icon wrapper, preserving existing Lucide icons identically in Dark, Light, and Match system
- [x] In Persona 4 mode, all 30 icons render custom Persona 4–styled SVG graphics that follow `currentColor` and clearly express hover, pressed, watching, reconnecting, warning, destructive, and disabled states
- [x] The brand mark and loading slot render a Persona 4 television/broadcast motif in Persona 4 mode while keeping loading hold-back timing, `role="status"`, and reduced-motion compliance intact
- [x] The browser tab favicon updates to reflect the Persona 4 motif while Persona 4 is active and restores cleanly outside Persona 4
- [x] Member avatars in Persona 4 mode render as Persona 4 party badges with a deterministic accent color from the curated 8-color Investigation Team palette for present members, a clear watching/follow indicator, and desaturated static-grey styling for absent members
- [x] Vitest unit tests verify deterministic per-member accent assignment across member identifiers/names; typecheck, lint, and existing tests pass
- [ ] Dual-judge visual gate passed: both GPT 6.2 Sol (high) and Opus 5.5 (high) review a rendered contact sheet of all 30 custom P4 icons, mark/loading states, and present/followed/reconnecting/absent avatars alongside the P4G references and Design Bible and score at least 9/10 on both Persona 4 Golden authenticity and UI craft/usability (max 4 fix rounds before escalating to `ready-for-human`)

## Comments

**Build, round 1 (before the dual-judge gate).**

What changed:

- **Icons.** One wrapper, `<Icon name="…" />` (`src/app/lib/components/Icon.svelte`), draws all 30 icons. The names are `IconName` and `ICON_NAMES` in `src/app/lib/icons.ts`, which also holds the Lucide component for each name. In Dark, Light and Match system it renders that Lucide component with the same props as before. Under Persona 4 it renders the glyph from `src/app/themes/persona4/icons.ts` instead: filled shapes in `currentColor` on the same 24px grid, as `svg.p4-icon[data-icon]`, with the caller's classes and size. These glyphs are ported from the approved prototype's sprite. Every file that imported Lucide now imports `Icon`.
- **States are colour only (Bible §6).** A control's colour carries its state. `data-signal="reconnecting"` on a control makes its glyph blink red and ink, 1.2s in two steps, and hold red under reduced motion (`icons.css`).
- **Mark and loading.** Under Persona 4, `Mark.svelte` draws the TV set (`data-slot="mark"`, styled in `marks.css`). As the loader, its screen shows three fixed frames of static and then a red flash, 120ms each. Loading's 300ms hold-back and `role="status"` are unchanged. Under reduced motion the set is still.
- **Tab icon.** `src/app/themes/persona4/favicon.svg` is the TV mark. index.html links it as `rel="persona4-icon"` and swaps it in before first paint. `theme.svelte.ts` swaps it in and out when the appearance changes.
- **Party avatars.** `partyAccent(id)` and `PARTY` live in `src/app/lib/party.ts`. The accent is `PARTY[fnv1a32(utf8(id)) % 8]`, from the Bible's eight colours. Avatar takes a new `id` prop and, under Persona 4, renders `data-slot="avatar"` with `data-party`. `avatars.css` then sets `--party`, and draws the badge from it:
  - the ring;
  - followed: the yellow ring and cyan pip;
  - live: the red on-air dot;
  - reconnecting: a red ring, blinking;
  - absent: `grayscale(1)` with opacity .6.

  Member ids now reach the avatar from PersonRow, Rail, YouMenu (through BarHeader), StageChoice and the owner's People page.
- **`theme.persona4` follows the root's `data-theme`.** It used to follow only the stored choice. The capture harness switches themes by setting the attribute, so the stored choice alone gave Lucide icons in its Persona 4 shots.

How it was checked:

- **Unit tests.** `test/party.test.ts` has 5 tests: the palette order, FNV-1a test vectors (empty, ASCII, UTF-8), a stable result for a uuid, and all eight accents reached over 64 ids.
- **Browser journey.** `test/browser/persona4.spec.ts` gained one journey. The tab icon becomes the TV mark when Persona 4 is picked from the avatar menu, is the TV mark from the first load after a reload, and goes back to the grey icon under Dark.
- **Full suite.** `pnpm typecheck` and `pnpm lint` are clean. `pnpm test` passes: 595 Vitest tests and 88 Playwright tests.
- **Dark and Light unchanged.** I ran `pnpm capture` (samples, primitives, journeys) on this branch against a capture of the integration tip, c6b6404. 223 of the 233 shared shots are byte-identical. The other 10 differ by run-to-run noise only:
  - `owner--invites` and `owner--rooms`: random invite links, room ids and ports;
  - `room--focus-strip-hover.dark.1920x953`: 9 anti-aliased pixels;
  - `room--sample-rail.dark.1920x953`: the "Show the bar" tooltip had opened in one run and not yet in the other. The icon's pixels are identical.

  On both builds the journeys run stops at the same place: the usage budget step, which reads "1,000 GB" where it expects "10 GB". That failure is already on the tip, and this ticket does not touch it.
- **Screenshots.** The new `marks` capture project shoots a review sheet, `src/app/sample/specimen/Sheet.svelte`, plus the sample room. The sheet covers:
  - all 30 icons at 36, 20 and 16px, each in base, skill tile, hover, pressed, watching, reconnecting (both phases), warning, destructive and disabled;
  - the mark at three sizes on both grounds;
  - the loading slot, with its four frames held still side by side, and the reduced-motion still;
  - the tab icon at four sizes, in mock tabs beside the grey one;
  - the badges in every state on both grounds, the eight accents, a 2× close-up, and real rows.

  This round's set is in `~/.t3/persona4-work/04/round-1/`, both sizes, with an `index.html` contact sheet. To shoot it again: `GRAEAE_CAPTURE_THEMES=persona4 GRAEAE_CAPTURE_DIR=<folder> pnpm capture --project marks`.

Known limits:

- **Two Bible rules belong to later tickets.** The present row's 4px orange ring on the avatar and the party plate are styled by the room ticket (06), not here.

**Round 2: fixes for the round-1 judges (GPT 8.5/8, Opus 8/7) and the orchestrator's finding.**

What changed:

- **One party colour in every view.** `Me` (`/api/me`, `/api/rooms`, `/api/rooms/<address>`) and the list's `you` now carry the member's `id`. The plain pages, the room's header menu and the sample all key the avatar by that id, so a member has one colour everywhere. Before this, plain pages keyed it by name. `test/list.test.ts` checks that the list, both `/api/rooms` answers and `/api/me` give the same id as the room's `people.you`.
- **Reconnecting avatar.** It now has a cue that is not hue: a broken red ring 3px outside the badge, four 54° arcs. The member's accent stays. The ring ticks round 90° in two steps every 1.2s; under reduced motion it holds still, still broken. Rose moves to `#FF5C9A`, away from the alert red.
- **Followed avatar.** The yellow ring sits between ink keylines (2px ink, 3px yellow, 1.5px ink), so it holds on the field. Pips are 8px cyan and 7px red at row size and sit on the ring, clear of the initial.
- **Other badges.**
  - The accent ring is now 4px.
  - Silver is now `#8AA6DA` and violet `#9046FF`.
  - Absent is an opaque static grey: a `#D9D9D9` disc with scanlines, a `#8D8D8D` ring and a `#646464` initial (4.2:1). It no longer uses a filter or opacity.
- **Icons at 16px.**
  - `link` is two blunt U-hooks with a bar between them on the 45° axis. Interlocked rings fused at 16px at this weight.
  - `maximize`/`minimize` brackets have 3.6-unit arms on 9-unit legs.
  - `eye-off` is an almond with one hole and a 5.6-unit cut.
  - `eye-closed` has a lid and three splayed lashes.
  - `volume-off`'s × clears the speaker.
  - The arcs of `volume-1`/`volume-2` are 2.4+ apart.
  - The gauge arc is 4.2.
  - The `panel-*` panes are wider, with big triangles.
  - The `door-open` frame is thicker.
  - Signature trait: a 2.5-unit top-right chamfer on `copy`, `monitor`, `video`, the `panel-*` frames and `layout-panel-top`.
- **Tile framing on the review sheet.**
  - The skill tile follows §4's recipe: 6px radius, white inner keyline, ink edge, foot.
  - Warning and destructive are 3px-rounded tiles with a white inner keyline and an ink edge.
  - Hover is the ghost's white plate with a 2px ink edge on a 2px ink offset. The ghost button itself got the same edge and lift, in `primitives.css`.
  - Reconnecting cells are a red tint with a 2px red keyline, so the blink's ink phase never matches hover.
  - The legend reads "reconnecting · blink phase".
- **Loading static and the set.**
  - The static is fine horizontal streaks of varied length in three teal tones, soft over `--p4-static`, with three bright streaks a frame. It has no blocks.
  - The set has uneven antennae and splayed legs.
  - md and lg lean 7° off the axis. sm and the tab icon stay upright.
  - The red flash, the reduced-motion still, the hold-back and `role="status"` are unchanged.
- **Bible** updated in §2.5 (palette, badge recipe, absent, followed, live and reconnecting), §4 (ghost hover, alert tiles), §5 (the reconnecting badge and loading rows), §6 (16px rules, chamfer, sheet states, briefs) and §7 (Mark, Loading, Favicon, Person row).
- **Housekeeping.** Round 1 had committed 466 capture PNGs. They are taken out of that (unpushed) commit, and `.impeccable/review/captures/` is now ignored.

How it was checked:

- `pnpm typecheck` and `pnpm lint` are clean. `pnpm test` passes: 596 Vitest tests and 88 Playwright tests.
- Dark and Light are untouched by the CSS: every Persona 4 rule stays under `[data-theme="persona4"]`. The `Me` id is additive.
- **Screenshots.** The set is in `~/.t3/persona4-work/04/round-2/`, both sizes, with `index.html`. It adds two room shots of hover on the bar's yellow: `persona4-icons--hover-ghost` (a watch shortcut) and `persona4-icons--hover-header` ("Hide the bar"). I zoomed every named region: link, maximize, the legend, the field badge rows, the close-up, the loading frames, the room roster and both hovers.

**Round 3: fixes for the round-2 judges (GPT 9/8.5, Opus 9/9).**

What changed:

- **White on the skill tile (GPT's blocker).** `--p4-tile` keeps a bright rim on its top 13%, then stops hard at a deep orange (`#E25400` → `#D64A00` → `#C84000`). The glyph is centred and at most 60% of the tile, so it never reaches the rim. Each solid glyph pixel was measured in the round-3 PNGs against the tile's own colour in that row. The worst skill tile measures **3.84:1** (white on `#DE5100`, both sizes); round 2's worst was 2.62:1. The alert tiles measure 5.26:1 (destructive) and 7.77:1 (warning). Hover (ink on white) and pressed (yellow on ink) are both above 14:1. Only antialiased edge pixels, half white and half orange, measure lower (2.5:1).
- **Party palette (Opus 1).** `sky` is now `teal` (`#10BF9C`, 168°) and keeps its slot, so every member keeps its index. Silver is the light, low-chroma steel `#ADBDE0` (L\* 76 against blue's 55). The new values are green `#4CC21C`, rose `#FF8CBC`, blue `#1F80FF`, orchid `#E23BE0` and violet `#6528EC`; orange is unchanged. The closest pair (CIEDE2000) was blue and violet at 14.4; it is now rose and orchid at 20.3. Blue and violet are 26 apart. In the sample room, Bia (violet) beside Marta (blue) and Caio (orchid) beside Edu (rose) tell apart at 1×. Rose is 37 from the alert red. The initial is ink on the white disc whatever the accent. `test/party.test.ts` names `teal`.
- **The TV mark on ink (Opus 2).** On ink the body lifts to `--p4-ink-3` (the token `--p4-mark-body`), and the grille follows it. The white edge reaches 1.5px out at sm and md (it was 0.65 and 0.9px); lg is unchanged at 2.1px.
- **`eye-closed` (Opus 3).** The lid is 3.4 and the outer lashes splay further. The middle lash is a short stub, so at 16–20px the glyph no longer reads as "Ж".
- **Polish.** The chamfer on `copy`, `monitor` and `video` is 3.2 units, so it shows at 16px. The panels keep 2.5, since their panes leave no room for more. On the icon sheet, long names (`layout-panel-top`, `panel-left-close`) break at the hyphen instead of running into the 16px sample.
- **Bible** updated in §2.1 (`--p4-tile`), §2.5 (the palette and how it is spread), §4 (the skill tile's rim rule and the measured ratios), §6 (chamfer, `eye-closed`) and §7 (Mark).

How it was checked:

- `pnpm typecheck` and `pnpm lint` are clean. `pnpm test` passes: 596 Vitest tests and 88 Playwright tests.
- The screenshots are in `~/.t3/persona4-work/04/round-3/`: the same 12 as round 2, plus `index.html`. I zoomed into every skill tile, the eye-closed card, `copy` at 16px, the ink marks, the stage loader, the palette row and the room roster.
- **Merged `feat/persona4-theme` at 173c483** (ticket 05's copy and stamps). Four files conflicted, each between ticket 05's stamp comments and lines and this ticket's `<Icon>` imports: `OwnShare.svelte`, `StageEmpty.svelte`, `You.svelte` and the theme's `index.css`. Both sides are kept in each. Ticket 05 renames "Share screen" to "Broadcast screen" under Persona 4, so the favicon journey's check after the reload now uses that name. After the merge, `pnpm typecheck` and `pnpm lint` are clean, and `pnpm test` passes 603 Vitest tests and 89 Playwright tests.
