# 08: Persona 4 menus, overlays, Owner & You screens, and CRT channel-switch transitions

**What to build:** Transform graeae's overlays, menus, confirmation modals, and screen transitions into authentic Persona 4 Golden menus and channel switches: the Owner overlay as P4's iconic Pause Menu (slanted stacked navigation with yellow selection wipe and cursor marker, framed content panel, tilted inspector, beveled P4 usage meter and monthly statement), the "You" overlay as P4's System/Config menu, portal-safe P4 avatar menu and confirmation dialogue boxes, and fast non-blocking CRT television static wipes & menu choreography across overlay opens, owner section swaps, and room entry.

Spec: [Menus, overlays, and dialogs](../spec.md#menus-overlays-and-dialogs), [Motion, CRT transitions, and accessibility](../spec.md#motion-crt-transitions-and-accessibility), [CRT transitions and ambient backdrop](../spec.md#crt-transitions-and-ambient-backdrop).

Blocked by: 03, 04

Status: resolved

- [x] Owner overlay renders as a Persona 4 Pause Menu: slanted stacked navigation links with yellow selection wipe and active indicator, beveled P4 usage meter at the foot, framed content panel, bold header banner, tilted inspector panel, and Persona 4 styling across all four sections (People, Invites, Rooms, Usage statement and settings) preserving 80% warning and 95% stop semantics
- [x] "You" overlay renders as a Persona 4 System/Config menu: angled section headers, bold segmented controls (Appearance and Language), framed device rows with inline forget confirmation, and styled device-invite link card
- [x] Avatar dropdown menu and tooltips render as sharp Persona 4 command popups with zero clipping or stacking-context bugs from skewed ancestors
- [x] Confirmation modals (member removal and raising the usage budget) render as Persona 4 choice/dialogue boxes with focus safely on Cancel and clear destructive styling on Remove
- [x] Snappy Persona 4 menu choreography (diagonal slide/snap entrances, staggered list reveals, sliding yellow hover wipes) and brief (~200–250ms) non-blocking CRT television static wipes play on overlay open, owner section swap, and room entry without blocking input or triggering loading-state flashes
- [x] Under `prefers-reduced-motion: reduce`, all Persona 4 menu animations, hover wipes, and CRT static transitions reduce cleanly to instant state changes
- [x] Escape, backdrop click, close button, browser Back, and focus return continue to work identically across overlays and dialogs
- [x] Dual-judge visual gate passed in round 3 (`~/.t3/persona4-work/08/round-3/`): GPT 6.2 Sol 9.2 / 9.1, Opus 5.5 9.2 / 9: both GPT 6.2 Sol (high) and Opus 5.5 (high) review rendered Playwright screenshots of Owner (all 4 sections + inspector), "You", avatar menu, confirm dialog, and a multi-frame capture strip of the CRT static wipe (start / mid-wipe / settled) at 1920x953 and 1366x768 alongside the P4G references and the Design Bible ([§7, Overlays](../design-bible/07-overlays.md), [§5](../design-bible/05-motion.md)) and score at least 9/10 on both Persona 4 Golden authenticity and UI craft/usability (max 4 fix rounds before escalating to `ready-for-human`); run it by [the gate playbook](../gate.md)

## Comments

**From ticket 03's visual gate (Opus, round 3, non-blocking).** The avatar menu's orange offset currently runs over the "Not here" / "Ausentes" heading below the party: in `persona4-work/03/round-3/appearance--menu-*` (1366 and 1920), "Not h…" / "Ause…" sits at about y 320–335 under the menu's bottom keyline and offset. The Bible ([§7, Avatar menu](../design-bible/07-overlays.md)) says the offset ends clear of that heading. The prototype clears it because its party rows are 42px and its heading is taller, so it may resolve once ticket 06 rebuilds the bar's rows; check it in this ticket's shots either way.

**From ticket 07's visual gate (Opus, round 5, non-blocking).** The tooltip "Quality of Bia's screen" shows under the keyboard-focused quality chip in `persona4-work/07/round-5/room--sample-hover-quality-keyboard.persona4.*`; Opus left its styling to this ticket. The quality chip's own menu (an ink plate keyed in white, yellow cursor bar, chartreuse diamond on the chosen value) is a stage control, [Bible §7 Stage](../design-bible/07-stage.md)'s Hover controls; keep the shared menu styling from changing it unless it moves to this ticket's recipe on purpose. Two notes on that menu went to ticket 10.

**Implementation handoff, gate round 1 (branch `p4/08-overlays`).** Evidence: `~/.t3/persona4-work/08/round-1/` (Dark beside Persona 4, `index.html`, close-ups in `zoom/`).

What's built, under Persona 4 only (Dark and Light unchanged):
- **Owner pause menu**: the candy band of stacked, outlined section labels with the ink cursor chevron, the sheet, the upright inspector (nameplate head, Barlow diamond headings), the HUD usage meter at the band's foot and the help zone above it. People rows on two lines with the "here" mark; Rooms rows with the channel tile and a red "N shares on air" tag; Invites rows with Copy link and the red ✕ beside the row's button; Usage as the big HUD bar (hatched projection clipped to used→projected, Now pole and flag, 80%/95% flags, GB axis, legend) over a banded statement.
- **You config screen**: the ink tab strip (jump links; "current" follows the keyboard), the right-aligned rows, the help line that follows the current tab, and the config-stripe foot with the title, the SYSTEM stamp and the Close prompt.
- **Confirms** (removal, raise): dialogue boxes with no scrim, the amber band, nameplate title, khaki body and choice bar. The cursor opens on Cancel, ←/→ move it, and Escape cancels. While one is open the owner page quiets and loses its own Esc prompt.
- **CRT channel-switch wipe** (`src/app/themes/persona4/wipe.svelte.ts`, `CrtWipe.svelte`): one fixed layer with `pointer-events: none`, gone when its 240ms sweep ends. It plays on opening You or Owner (with the reveal), on an owner section change and on entering a room (chevrons only). It plays on no close, confirm or menu, and never under reduced motion.
- **Choreography**: owner rows, statement lines and You's rows stagger in; a hovered owner row gets a yellow band wiping in. None of it under reduced motion.
- **Closing**: Close (the foot prompt), Escape, Back, and a click on the bare ground (the P4 backdrop), with the focus back on the opener.

Tests: `test/browser/persona4-overlays.spec.ts` (5 journeys: wipes and their non-blocking, reduced motion, every way of closing with focus return, the confirm's cursor, You's tabs; en and pt-BR). `pnpm typecheck`, `pnpm lint`: clean. `pnpm test`: 604 Workers tests and 97 of 98 Playwright pass. The one failure is the loopback "moved to 400" sound-steering test (agent-environment 05's known flake, outside this ticket); it passed 3 of 3 alone. `GRAEAE_PERF_THEME=persona4 pnpm perf`: 20 moves, no loading flash.

Capture: `scripts/capture/overlays.capture.ts` (new, in the journeys project) shoots Persona 4 with Persona 4 stored: the wipe stills (`wipe--*`: owner opens at 30/50/70% and settled, section change and room entry mid, reduced motion), every owner section busy, hover and Tab focus per control family, the confirms (cursor on Cancel, on Remove, hover), You, the avatar menu by keyboard, and pt-BR. `pnpm perf` takes `GRAEAE_PERF_THEME`. The shared capture files changed only additively (one `testMatch` entry; a per-theme allowlist in `dupes.ts`).

Decisions recorded in the Bible ([§7, As built](../design-bible/07-overlays.md), [§5](../design-bible/05-motion.md)): the foot prompt keeps "Close"; the bare ground is the backdrop; room entry has no reveal; the SYSTEM stamp sits in You's foot; the Now flag rises a row near a line; the invite row's actions sit beside its button.

Notes for others:
- **Baseline gap (not changed here, to keep Dark and Light as they are):** ConfirmDialog's old comment said Cancel holds the focus when it opens, but Bits UI focuses the dialog content. Under Persona 4 the focus now goes to Cancel. Dark and Light still open with the focus on the dialog.
- **Ticket 06:** the avatar menu hides any stamp under `[data-slot=bar-header]` or `[data-slot=room-ribbon]` while it is open; the room ribbon's CH-01 stamp needs to live under one of those. The menu (6px under the avatar, 34px items) now covers the "Not here" heading entirely instead of half; with 06's 42px party rows it should end clear of it.
- **Ticket 07's tooltip note:** tooltips keep the §7 ink chip already in `primitives.css`; nothing changed here.
- **Self-critique pass:** the Usage key's "used" swatch stayed lime while the bar turned amber or red past a line. It now takes the bar's colour; the Usage shots were taken again. `zoom/` holds the wipe strip (owner opens at start, mid, end and settled; section change and room entry at mid; reduced motion), the confirm's cursor on Cancel, the HUD past 80% and past 95%, the invite rows' actions, You's Appearance focus and the avatar menu by keyboard. `pnpm pixels dupes` on the folder lists only allowlisted pairs.

**Fix round 1 handoff (gate round 2).** Evidence: `~/.t3/persona4-work/08/round-2/` (Dark beside Persona 4, `index.html`). `zoom/` has one close-up per fixed region, numbered by the brief's items (`1-`…`5-`), plus the motion frames (`6-`) and You's (`7-`). `pnpm pixels dupes` on the folder: only allowlisted pairs.

Fixed, in the brief's order:
1. **Usage contrast.** A projection past the budget is ink on an orange badge keylined in ink (`zoom/1-*`). The notes under the HUD and the statement are `#5E520C`: 7.2:1 measured on the yellow (`pnpm pixels contrast`).
2. **Owner nav and rows.**
   - Hover is a white band with a 6px ink tab, wiping in (`2-row-hover-*`).
   - Nav focus is a slanted white selection plate with a red tab, behind the label. It is no outline and no chevron; the chevron and the larger size still mark the current section (`2-nav-focus-*`).
   - Row focus is a 3px ring cut to the row's slant (an even-odd clip-path polygon on `::after`): ink round a white band, yellow inside the picked ink bar (`2-row-focus-ring*`).
3. **People inspector in pt-BR.**
   - The nameplate wraps a long name to two lines.
   - A device's "Último uso…" line wraps under its name.
   - The foot's slabs sit 16–18px apart, so Remove's focus ring is clear of "Deixar entrar de novo"'s offset (`3-*`).
4. **Avatar menu.** In the room's bar header it opens to the right of the avatar, out over the stage, top level with the avatar and 22px from it. It no longer covers the party or "Not here"/"Ausentes" (`4-*`). This is placement only (`YouMenu` gained `align` and `offset` props); the bar is untouched. The list of rooms and the rail open as before.
5. **Action colours.**
   - The Persona 4 confirm's action is always red text, white on red under the cursor, so Raise matches Remove (`5-raise-*`).
   - The inspector's device Forget is You's white ink-keyed text slab (`data-action="forget"`, `5-inspector-forget-white-slab`).

New evidence (all in `scripts/capture/overlays.capture.ts`):
- **You:**
  - the inline Forget ask: `you--p4-forget-ask`, `-pt`;
  - the device-link card: `you--p4-device-link`, `-pt`;
  - segmented hover: `you--p4-segment-hover`.
- **Owner:**
  - Usage field hover and focus, Save focus and hover: `owner--p4-usage-field-*`, `-save-*`;
  - focus on the current nav item: `owner--p4-nav-focus-current`;
  - focus on the picked row: `owner--p4-people-focus-picked`;
  - Rooms picked, copy hover, rename focus, renaming, en and pt-BR: `owner--p4-rooms-*`;
  - Invites' pending-row controls in pt-BR: `owner--p4-invites-focus-pt`.
- **Confirms:** the Raise confirm with the cursor on Raise, and in pt-BR: `confirm--p4-raise-*`.
- **Motion:**
  - You opening at start/mid/end/settled: `wipe--you-opens-*`;
  - room entry with Lupe's webcam on air: `wipe--room-live-*`;
  - a watched picture as You opens over it: `wipe--watching-you-opens-start|mid`;
  - entrance mid-frames: `confirm--p4-entrance-mid`, `avatar-menu--p4-entrance-mid`, `owner--p4-stagger-mid`, `owner--p4-hover-wipe-mid`;
  - their reduced-motion stills: `*-reduced-motion`, taken at the same moment and already settled.
- **A dupes allowlist entry:** "You" settled after its wipe = opened under reduced motion = at rest.

Notes:
- **The watched picture on the fakes.**
  - The fake media server sends no frames, so the watched tile is its own teal ground with a camera glyph. `wipe--watching-you-opens-start` shows the tile untouched ahead of the chevrons, and the static only behind them.
  - Room entry can't show a watched picture: the picture arrives after the 240ms wipe has gone.
  - I didn't drive the samples' server for this: a real picture under a wipe would need a stage sample that plays one, which no sample does yet.
- **Bible:** `07-overlays.md` (the avatar menu row, the choreography line, and a new "Fix round 1" list) and `05-motion.md` (the hover band) now hold the rules these fixes changed.

**Fix round 2 handoff (gate round 3).** Evidence: `~/.t3/persona4-work/08/round-3/` (Dark beside Persona 4, `index.html`). `zoom/` has one close-up per fixed region, numbered by the brief's items (`1-`…`7-`), plus the avatar menu's new placements (`8-`). `pnpm pixels dupes` on the folder: only allowlisted pairs. The branch has `feat/persona4-theme` at 098e15a (ticket 09) merged in.

1. **A confirm's cursor, however it opened.**
   - What was wrong: the cursor was `:focus`, and the journey's shots are driven in Dark, then flipped to Persona 4. The flip swapped the grey buttons for the choice bar, and the focus went with them.
   - The cursor is now a state, `data-cursor`, on the choice that holds it. It is drawn whether or not the focus is there, so a click on the box's words no longer takes it away, and it follows the focus between the choices.
   - Cancel also takes the focus whenever the choice bar appears in an open confirm.
   - Shots, all with the ▶ ink plate on Cancel:
     - `owner--untick-confirm`, `owner--removal-modal` and `owner--raise-confirm`, at both sizes;
     - new: `confirm--p4-untick-pointer`, `-pt`, opened by a pointer click on the checkbox.
   - `confirm--p4-raise` and `confirm--p4-remove` are opened by pointer too (Save's and Remove's clicks).
   - Close-ups: `1-*`.
2. **The picked room's number.**
   - The number is now ink on the yellow tile, **15.22:1** (`2-picked-room-channel-tile-pt-1366`).
   - With ticket 09 in, the room is now 3rd (an odd row), which showed an older bug: the odd rows' pale banding beat the picked ink bar. The banding now skips the picked row.
   - The owner's tile is now ticket 09's little screen from the list of rooms (`pages.css` already reached it), so a room wears one number plate wherever it is listed.
3. **Reduced-motion hover.**
   - What was wrong: the rule that turns the band's transition off under reduced motion was less specific than the band's own rule (its `:not([aria-current])`), so the wipe still played and the still caught it mid-way.
   - Under reduced motion the finished white band and its ink tab are there at once: `#FEFDEE` at the row's far end (`3-*`).
   - New test: under reduced motion, no transition runs on hover.
4. **Rename.**
   - At every size the name takes the inspector's whole width, with Save and Cancel under it: "Movie night" is whole in pt-BR at 1366 (`4-rename-pt-1366`).
   - The address wraps rather than being cut, in the well and in the rename's note (`4-address-well-pt-1366`).
5. **Device link.**
   - A paper card with a 2px ink keyline and a 6px hard ink offset.
   - The link is in Chakra, in a white well, at 8.46:1 (`5-*`).
6. **Owner nav.**
   - The current name ends at least 8px inside the warm centre: "Pessoas" at 1366 and 1920, and "Convites" and "Invites" too.
     - It is tracked to -0.035em, then squeezed across, never down: `fit-label.ts` measures the warm centre the band's `::before` draws and sets `--fit`.
     - Its height stays, so it is still more than 1.3× the other labels.
     - New tests: pt-BR at both sizes and en at 1366, every section.
   - The focus plate hugs the label and starts clear of the chevron, with a narrow red tab: `6-nav-focus-plate-1366`, `6-nav-focus-current-1920`.
   - Hover: the label steps right and a white bar with an ink keyline sweeps in under it (`6-nav-hover-1366`). The current label takes no bar.
   - The nav's font-size and step transitions are now off under reduced motion as well.
7. **Remove's ring.**
   - The foot's slabs are now 26px apart in a column and 28px in a row. The ring, 10px out, keeps well over 7px clear of "Deixar entrar de novo"'s offset (`7-inspector-remove-ring-gap-pt-1366`).
   - `owner--p4-people-pt` is shot with the focus back on Remove after Escape.

New evidence:
- the avatar menu from the list of rooms (`avatar-menu--p4-list`: down from the avatar at the top right);
- the avatar menu from the folded rail (`avatar-menu--p4-rail`: right, over the stage; `8-*`).

A dupes allowlist entry: under reduced motion, People reached from Invites is now the same picture as the owner page opened there. With the nav's own transitions now off too, nothing differs.

Bible: `07-overlays.md` has the confirm's cursor rule, the nav focus line and the inspector's foot gap rewritten, and a new "Fix round 2" list (the nav label fit and hover, Rooms, the device link, the reduced-motion specificity).

**Closing note (ticket 08).** The dual-judge gate passed in round 3 and the ticket is resolved. Gate history (scores are Persona 4 Golden authenticity / UI craft):

| Round | GPT 6.2 Sol | Opus 5.5 |
|---|---|---|
| 1 | 8.5 / 8.0 | 9 / 8 |
| 2 | 8.8 / 8.5 | 9 / 8.5 |
| 3 | 9.2 / 9.1 | 9.2 / 9 |

Verdicts: `~/.t3/persona4-work/08/round-3/judge-gpt.md` and `judge-opus.md`.

Tests at the closing code commit 1cceb84: `pnpm typecheck` and `pnpm lint` clean; `pnpm test` 604 Vitest and 108 Playwright, exit 0.

Not deployed, per the ticket: the deploy is once, at the end of the spec, on the integration branch (`feat/persona4-theme`).

The judges' non-blocking notes went to ticket 10 (its comment "From ticket 08's visual gate (round 3, non-blocking)").
