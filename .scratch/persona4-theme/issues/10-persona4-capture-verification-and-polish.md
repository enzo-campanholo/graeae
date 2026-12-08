# 10: Persona 4 visual capture, end-to-end verification, and polish

**What to build:** Extend the screenshot capture harness to capture Persona 4 across every surface and state at both 1920x953 and 1366x768, perform a holistic visual polish pass across the full contact sheet, complete end-to-end Seam 2 browser journeys verifying Persona 4 in both English and Brazilian Portuguese (including layout geometry, undistorted 16:9 tiles, overlays, reduced motion, and zero regressions to Dark/Light), and confirm typecheck, lint, full test suite, and navigation performance checks all pass cleanly.

Spec: [Testing Decisions](../spec.md#testing-decisions).

Blocked by: 05, 06, 07, 08, 09

Status: resolved

- [x] Screenshot capture harness supports capturing Persona 4 across every surface and state at both 1920x953 and 1366x768 with a generated contact sheet
- [x] Comprehensive Seam 2 browser journeys verify Persona 4 end-to-end in both English and Brazilian Portuguese: switching from avatar menu and "You", reload persistence with no flash, live bilingual copy switching, room bar & rail collapse, watching/focusing shares with undistorted 16:9 aspect ratio and non-overlapping controls, overlays & dialogs, reduced motion, and clean return to Dark/Light/Match system
- [x] Navigation performance check (`pnpm perf`) passes with Persona 4 active (no loading-state flashes or regressions from CRT wipes or overlays)
- [x] `pnpm typecheck`, `pnpm lint`, and `pnpm test` all pass with zero regressions in default Dark/Light journeys
- [x] Holistic dual-judge visual gate passed in round 1 (`~/.t3/persona4-work/10/round-1/`): GPT 6.2 Sol 9.4 / 9.2, Opus 5.5 9 / 9: both GPT 6.2 Sol (high) and Opus 5.5 (high) review the full-app Persona 4 contact sheet across all surfaces at 1920x953 and 1366x768 alongside the P4G references and the Design Bible ([every section](../design-bible/README.md)) and score at least 9/10 on both Persona 4 Golden authenticity and UI craft/usability (max 4 fix rounds before escalating to `ready-for-human`); run it by [the gate playbook](../gate.md)

## Comments

**Carried from ticket 05 (nit).** The CH stamps vary by about 2px in width: CH-01 is about 2px narrower than the others, because the mono "1" is narrower despite `tabular-nums`, so room names on the list sit about 2px out of line. Give the channel stamp a fixed width if this ticket's capture pass agrees.

**From ticket 07's visual gate (round 5, non-blocking stage nits).** Ticket 07 passed with these left; each is on the stage ([Bible §7 Stage](../design-bible/07-stage.md)). Shots are in `~/.t3/persona4-work/07/round-5/`.

1. **The reconnecting pill rests on the sets' top rims, not centred in its lane.** Opus, `room--reconnecting-budget-grid.persona4.1366x768.png` and `.1920x953.png` (x 740–945, y 60–112 at 1366): at x 800 "the 95% strip's offset ends at y 63; there is 9px of clear ground (`#111115`); the pill's face starts at y 72, and its white keyline runs to y 107; its ink offset runs y 108–110, over the sets' ink keyline (from y 102) and their grey rim (y 106)". So 9px above and −5px below. At 1920 the pill covers about 18px of the top inner corners of both pictures (static from y 92 at x 1050); GPT measured "roughly 20px into the static glass" (x 1017–1223, y 72–112). §7 allows the pill over the shares, and Dark covers more (about 32px), so it is not a breach. Opus: "centre the pill in the gap between the strip and the sets, or open the strip's row gap by about 8px while the pill shows". GPT: "reserve extra height in the combined-alert lane rather than moving or shrinking the tiles in an ordinary grid (§1)". Neither judge saw a live frame under it (the fakes cannot hold one through a reconnect).
2. **The no-picture kind glyph is still about 24px on wide pictures.** Opus, `room--reconnecting-budget-grid.persona4.1920x953.png`, around (771, 278) and (1465, 278): "the white glyph is about 24×20px on a picture about 670px wide". **This is the kind glyph, not the connecting mark.** Ticket 07's fix round 4 raised the *connecting* (loading) mark to the loading screen's 52px set on pictures 600px or wider (§7 "No picture yet"); no shot can show it, because the fakes cannot hold a share in connecting. What Opus measured is the white *kind* glyph that follows it once a share has no picture yet, which the Bible leaves unsized. Fix that one: "scale the kind glyph alongside the connecting mark, for example 44–52px on pictures 600px or wider. Then add that size to the "No picture yet" row." Do not re-fix the connecting mark.
3. **The quality menu covers part of the next tile's picture.** Opus, `room--sample-hover-quality-menu.persona4.1366x768.png`, menu x 396–511, y 376–480, chip x 461–507: "The menu's right edge lines up with the chip's, so it reads as anchored. But about 60px of it reaches left of the chip, and the menu covers the top-left of Edu's picture." Acceptable for a transient menu with a visible anchor; GPT called the overlap at 1920 one with "an obvious origin".
4. **Pointer and keyboard rows in that menu look the same.** GPT, `room--sample-hover-quality-menu.persona4.1366x768.png` (x 397–509, y 443–473): pointer over `720P` "gets the same filled yellow row as keyboard-over `1080P` (y 413–443 in `-quality-menu-keyboard`)". The chartreuse diamond still marks `AUTO`. §7 asks for yellow under the cursor; "a lighter pointer treatment would better preserve §9's distinction without changing the chartreuse selection marker or the keyboard bar."

Evidence both round-5 judges missed, for this ticket's capture pass: a long member name against the longest pt-BR tags on a narrow tile (where the ellipsis lands), and motion (the 140ms strip fade, the pill's ticking square, the set stepping down when the note opens, and its stillness under reduced motion).

**From ticket 09's visual gate (Opus, round 1, outside 09's scope).** On the Rooms list page, the header's owner gear is a bare glyph rather than a skill tile (`persona4-work/09/round-1/rooms--busy*.persona4.*`). Check it against [Bible §7 Room](../design-bible/07-room.md)'s header controls in the full-app pass.

**From ticket 06's visual gate (GPT, round 1, outside 06's scope; ticket 06's implementer saw it too).** The empty stage's standby set carries a hard-coded **CH-01** (`persona4-work/06/round-1/room--sample-none.persona4.1366x768.png`, x578–637, y400–423) while the bar's stamp says **CH-03** for the same room. The standby's channel should be the room's own number, as the bar and the list of rooms number it ([Bible §7 Stage](../design-bible/07-stage.md), empty stage).

**From ticket 09's visual gate (round 3, non-blocking).** Ticket 09 passed with these left, for the full-app pass. Verdicts: `~/.t3/persona4-work/09/round-3/judge-gpt.md` and `judge-opus.md`.

1. The equalizer shows 3 columns at 1920 where R11 has 5 (it is kept clear of the rows; [Bible §4](../design-bible/04-geometry.md)).
2. The loading skeleton is a generic grey one, not Persona 4's.
3. The empty list's dashed box ("No channels yet") is upright, not slanted.
4. A cut present list ends in an ellipsis but does not say how many people are hidden.

**From ticket 08's visual gate (round 3, non-blocking).** Ticket 08 passed with these left, for the full-app pass. Verdicts: `~/.t3/persona4-work/08/round-3/judge-gpt.md` and `judge-opus.md`.

1. Remove's focus ring sits 1px above the inspector card's bottom keyline at 1366 pt-BR, reading as a double line; about 8px more foot padding (Opus).
2. At 1920 the Rename button's focus plate and its tooltip run past the inspector card's right keyline into the orange offset: `owner--p4-rooms-rename-focus.persona4.1920x953` (1832,30; 65×52) (both).
3. The Copy-link tooltip covers the end of the room's address it copies: `owner--p4-rooms-copy-hover.persona4.1366x768` (1227,70; 97×35); open it above the trigger or away from the well (both).
4. At 1366 the address well wraps mid-code ("…htr5zds" / "gqq") with about 90px free beside it; let the well take the full width (Opus).
5. Remove's hover tint drops the red label from 4.86:1 to 3.92:1: `confirm--p4-remove-hover.persona4.1366x768` (899,464; 76×21); a paler tint or a darker red (GPT).
6. The current "Convites" in the owner nav looks condensed beside the other labels: `owner--p4-invites-focus-pt.persona4.1366x768` (59,87; 159×49); trade a little height for less compression (GPT).
7. Missing evidence for the holistic pass: a You segmented button hovered on a resting pale row (not inside the focused row); `avatar-menu--p4-pointer-pt` shows a keyboard bar on "Claro", so its opening input is unclear; timing over time for the entrances (stills only).

**From ticket 06's visual gate (round 3, non-blocking).** Ticket 06 passed with these left, for the full-app pass. Verdicts: `~/.t3/persona4-work/06/round-3/judge-gpt.md` and `judge-opus.md`.

1. The roster's ▼ "more below" cue shows when every member is already in view: `room--sample-three`, `room--sample-busy` and `bar--pt-BR-busy` at 1366 (foot near x240–279, y433–449), probably the list's bottom padding counted as overflow. Show it only when a whole row or heading lies below the visible edge; keep it in the paired shots where a member really is below (both judges; Opus recommends fixing it first).
2. Scrolled to its end, the English roster leaves a sliver of the "Party" heading's outline under the ribbon: `bar--own-paired-end.persona4.1366x768` (x77–85 y105–107). Include the outline and shadow in the whole-heading cut (both).
3. Scrolled to its end, the pt-BR roster leaves about 35px blank above Caio with no cue that rows lie above (Opus, optional).
4. The header avatar popup opens below and left over the roster (`bar--avatar-open.persona4.1920x953`, x28–295 y53–348) rather than out over the stage as §7 Overlays describes (GPT; ticket 08 is closed, so here).
5. Missing evidence for the holistic pass: the roster scrolled partway; a short timed clip for the ON AIR and reconnect blink cadence and hover easing.

**Handoff (implementer, round 1 ready for the gate).** Branch `p4/10-verify`, from `feat/persona4-theme` at 9ccb949 (still its tip; merged). Not deployed. The gate criterion and `Status:` are left for the orchestrator.

*What was built*

- **Seam 2.** New `test/browser/persona4-portuguese.spec.ts`. It runs Persona 4 in pt-BR on a laptop (1366x768):
  - five pictures, each 16:9 and unbent, uncovered and clear of the bar;
  - "sem som" and a cut long name, with the controls touching no caption part, in the grid and focused (the strip's captions too);
  - "Voltar para a grade", then "Seguir sistema" from the avatar menu brings the baseline copy back with the pictures still 16:9;
  - a second journey for the bar's ▼ tab: none while every row is in view, shown once the window is 60px shorter.

  `rooms-persona4.spec.ts` now checks the empty stage's standby carries the room's own channel (CH-02 in Late nights).

  The other behaviours the ticket lists were already journeys from tickets 03–09, now all run together:
  - avatar-menu switch and reload from the first frame (`persona4.spec.ts`);
  - You as the fourth appearance, and Light and Match system back (`persona4.spec.ts`);
  - live bilingual copy (`persona4-copy.spec.ts`);
  - rail collapse (`persona4-bar.spec.ts`);
  - 16:9 tiles and their controls (`persona4-stage.spec.ts`);
  - overlays, dialogs and reduced motion (`persona4-overlays.spec.ts`);
  - the pages (`persona4-pages.spec.ts`).
- **Perf.** `GRAEAE_PERF_THEME=persona4 pnpm perf` passed: 20 moves, no flash. At `GRAEAE_PERF_RTT=60` it caught a flash Dark never shows, in three of six runs. It came on opening `/owner` or `/you` in a new tab, with loading 523+26ms and skeleton 523+67ms:
  - The room under the overlay boots first.
  - Its held-back loading mark and the bar's skeleton start to fade in (opacity 0.06–0.09).
  - Then the room's view arrives, before the opaque overlay wipes in.

  Fix: the page under an overlay keeps its `.held-back` loading states hidden while covered, under Persona 4 only. Dark's page under stays in sight, dimmed, so Dark keeps them. `SwapLayer` marks a covered view with `data-covered`, and `overlays.css` does the rest. After the fix it ran 5/5 clean at RTT 60, and clean at RTT 0.
- **Capture.** New shots:
  - `room--sample-long-ptbr` and `-hover-ptbr`: the `busy-long` sample, "Eduardo Albuquerque Vasconcelos" with "SÓ VÍDEO" on a four-column tile at 1366, and Duda with "SEM SOM".
  - `room--reconnecting-pill-tick-diamond`: the tick held at its first step. Its square turns 45° a step, so its only two looks are upright, as in `room--reconnecting-pill`, and this diamond. Phases a quarter turn apart came out identical to the pill at rest.
  - `room--reconnecting-pill-reduced-motion` and `-450ms`: two real-time frames that match, since nothing moves. They are allowlisted in `dupes.ts` with the pill at rest.
  - `bar--own-paired-partway`: the roster scrolled halfway at 1366, its rows cut whole at both edges, with the ▼ tab.
  - `you--p4-segment-hover-resting`: a Language segment hovered with the focus nowhere in its row.

  `journeys.capture.ts` now waits for the raise confirm to close before pressing Escape. Once in three runs the confirm, still closing, took the key and the owner page stayed open.

  `shootPhase` and `shootTimed` moved from `bar.capture.ts` to `shoot.ts` so `journeys.capture.ts` can use them. `dupes.ts` allows one new pair, `wipe--owner-opens-start` with `wipe--you-opens-start`: 30% into the wipe neither overlay shows yet. Ticket 08's You shot differed only by the avatar's "You" tooltip still hanging over the stage, which is gone now.

*Routed notes*

- **05, CH stamp width.** Already fixed: the list's channel tile is a fixed 56px (ticket 09) and the owner's is 56×50. Round 1's `rooms--busy` and `rooms--many` show CH 01 to CH 04 at one width, the names in line.
- **07-1, pill on the sets' rims.** Fixed. Over the budget strip and a grid or a focused share, the lane opens from 31px to 76px while the pill shows, so the pill sits 12px clear of the strip's offset and of the sets' keylines (`stage.css`).
- **07-2, kind glyph about 24px on wide pictures.** Fixed. 48px on a picture 600px or wider (`@container p4-picture`), 28px under that.
- **07-3, the quality menu over the next tile.** Not changed. Both judges called it acceptable: the menu is anchored to its chip, and it closes on Escape or a click away.
- **07-4, pointer and keyboard rows alike.** Fixed:
  - Pointer is yellow lettering with a 2px underline 5px below, and its diamond is yellow.
  - Keyboard keeps the yellow bar with ink lettering.
  - The chosen value's diamond stays chartreuse under the pointer and turns ink on the keyboard's bar.
  - Evidence: `room--sample-hover-quality-menu` against `-keyboard`. In round 1's first pass the pointer shot still drew the bar: its step pressed Escape, so the chip kept keyboard focus, and Chrome passes `:focus-visible` on to the row the menu then focuses. The step now blurs before the click, as a pointer-only person would have it. A person who tabs to the chip and then clicks it should still see the bar, by the same browser rule; that is left alone.
- **07 evidence.**
  - Long name and tags: `room--sample-long-ptbr` and `-hover-ptbr`. Their first shots found a real fault. On a four-column tile at 1366, "SÓ VÍDEO" and "SEM SOM" ran past the ribbon's slanted end, and every name with a tag was cut to its first letter ("D…" for Duda). Now, on a caption under 260px, the nameplate's padding tightens (12px and 18px), and where a tag rides the ribbon the kind keeps only its glyph, as the strip already does. The tags stay inside the ribbon, "Duda" is whole, and Eduardo reads "Ed…" (`stage.css`, Bible §7 Stage, Caption).
  - Pill tick and reduced motion: above.
  - The strip's 140ms fade is opacity only. The judges have its two ends (`room--sample-*` against `-hover`), not a mid-frame.
- **09 (round 1), gear as a bare glyph.** Fixed. The plain page's header gear is a skill tile, as the bar header's are (`plain-nav`, `room.css`).
- **09-1, three equalizer columns.** Fixed. Narrow windows now shrink it, down to 70% of §4's scale, before any left column is cut, so 1920 and 1366 show all five (`pages.css`, Bible §4).
- **09-2, generic skeleton.** Fixed. Each loading face carries a faint ink tile where its channel tile will stand.
- **09-3, upright dashed box.** Fixed. Slanted −12° like every face, with its lettering upright.
- **09-4, a cut crowd hides its size.** Fixed. An ink "+N" plate after the ellipsis counts who is cut (yellow Chakra 12px; yellow with ink on keyboard focus). `Rooms.svelte` measures it with a Range and a ResizeObserver. It is decoration only: the row's name still lists everyone.
- **06 (GPT), standby CH-01.** Fixed. The standby carries the room's channel, the ribbon's number, and a journey checks CH-02.
- **06-1, ▼ with every row in view.** Fixed. The tab now shows only while a row or heading lies past the list's bottom edge; before, the list's bottom padding counted as overflow. Journey added.
- **06-2, "Party" outline sliver.** Fixed. The whole-row cut counts a heading's 6px outline as part of it.
- **06-3, pt-BR blank above Caio.** Not changed (optional). The ▼ tab marks rows below; a cue for rows above would be a new element, not polish.
- **06-4, avatar popup over the roster.** Already right (since ticket 08): in the room it opens to the right, 22px out over the stage, top-aligned (`BarHeader.svelte`). Round 1's `bar--avatar-open.persona4.1920x953` shows it at about x 312–580, clear of the roster.
- **06-5, evidence.**
  - Scrolled partway: `bar--own-paired-partway`.
  - Blink cadence: `bar--blink-now` and `bar--blink-600ms` (half a period apart), and `bar--reduced-motion` with `-1s`.
- **08-1, Remove's ring on the keyline.** Fixed. 22px of foot under the actions.
- **08-2, Rename's plate and tooltip past the card.** Fixed. The head is a grid with 26px kept on the right. The tooltips open above the card's top edge, aligned to the button's end, so the plate and the tooltip stay inside its right keyline (`owner--p4-rooms-rename-focus`).
- **08-3, Copy-link tooltip over the address.** Fixed. Above, end-aligned, clear of the well (`owner--p4-rooms-copy-hover`).
- **08-4, address well wrapping mid-code.** Fixed. The well has its own row at the card's full width.
- **08-5, Remove's hover contrast.** Fixed. An 8% red tint with `#A80000` lettering: 6.03:1 measured on `confirm--p4-remove-hover.persona4.1366x768`.
- **08-6, condensed "Convites".** Fixed. The pt-BR current label is 58px (46px at 1366 or less), so it is squeezed less across.
- **08-7, evidence.**
  - `you--p4-segment-hover-resting` (new).
  - The avatar menu by pointer in pt is `avatar-menu--p4-pointer-pt`. Ticket 08's shot showed the keyboard bar on Claro for the same reason as 07-4's quality menu: the avatar kept keyboard focus from an Escape before the click. The step now blurs first, so the shot shows the pointer's underline.
  - Entrance timing: the `wipe--*` stills at 30/50/70%. There is no clip.

*Results*

- `pnpm typecheck` and `pnpm lint` (with the locator check) are clean.
- `pnpm test` on the final code: 604 Vitest tests in 42 files, and 115 Playwright tests (journeys and loopback), all passed.
- `pnpm perf` with Persona 4: 20 moves, no flash, at RTT 0 and RTT 60.
- Capture round 1: `~/.t3/persona4-work/10/round-1/`, Dark beside Persona 4, at 1920x953 and 1366x768, en and pt-BR. It has `index.html` grouped by surface and `zoom/` crops of each polished region. `pnpm pixels dupes` is clean.

*Decisions for the judges*

- Light is not shot. No change in this ticket touches Light, and the journeys check it comes back as before.
- The "+N" count is Persona 4 only. Dark and Light keep the plain ellipsis.
- The covered page's hidden loading states are Persona 4 only (see Perf).

Bible: §4 (the equalizer), §7 Stage (the glyph, the narrow caption with a tag, the pill lane, the quality menu rows, the standby's channel), §7 Room (the ▼ tab, the heading's cut), §7 Pages and marks (the count, the dead channel, the loading tiles, the gear), and §7 Overlays ("Polish (ticket 10)": the inspector's head, tooltips and foot, Remove's hover, the pt-BR nav, the page under).

**Closing note (ticket 10).** The holistic dual-judge gate passed in round 1 and the ticket is resolved. Scores are Persona 4 Golden authenticity / UI craft: GPT 6.2 Sol 9.4 / 9.2, Opus 5.5 9 / 9. Verdicts: `~/.t3/persona4-work/10/round-1/judge-gpt.md` and `judge-opus.md`.

Tests at the closing commit 0ed3980: `pnpm typecheck` and `pnpm lint` clean; `pnpm test` 604 Vitest and 115 Playwright. `pnpm perf` with Persona 4: 20 moves, no loading-state flash, and clean at `GRAEAE_PERF_RTT=60` after the fix.

Not deployed, per the ticket: the spec's one deploy follows on the integration branch (`feat/persona4-theme`), after the code review.

**The judges' non-blocking notes go to the code-review fix round that follows.**

1. At 1366 the Rooms-list equalizer's fifth column fades into the field, so four read; keep the fade but let all five read (both).
2. Invite pt-BR long name under keyboard focus: the heading's "g" nearly meets the CTA's focus ring; about 6-8px more room above the ring (GPT).
3. The stage tile's truncated long name at 1366 ("Ed...") uses a mid-height ellipsis rather than the baseline one the Rooms list uses (Opus); consider a full-name reveal on the caption (GPT).
4. The inspector's Copy link and Rename tooltips touch the window's top edge at 1366, cutting their 2px ink rim to 1px (Opus).
5. pt-BR mixes "transmitir" and "compartilhar" within one view, in strings outside the Bible's copy table (Opus).
6. The capture `owner--p4-rooms-picked-pt` shows Rename focused with its tooltip, which a picked-row shot should not (Opus).
7. Missing evidence, noted and not deducted: Remove focused at the inspector foot; motion clips beyond stills; the rail's avatar menu open (Opus).

**Spec closed: code review, fixes and the one deploy.** After the holistic gate, a two-axis code review of `feat/persona4-theme` against `main` (Standards and Spec; report in `~/.t3/persona4-work/code-review.md`) led to one fix round on `p4/review-fixes`, merged at bdd8fd4 (handoff: `~/.t3/persona4-work/review-fixes/handoff.md`):
- Reduced-motion guards on the Rooms row's hover slide and the usage meter's hover.
- Nothing of Persona 4's measuring runs in Dark/Light (observers, listeners, section tabindex); a Seam 2 journey checks it.
- "Click for sound" is one control at every tile width; the quality chip and You's jump links were confirmed as restyled primitives. The overlay's ground click and the confirm's arrow keys stay, as the Bible and the spec's acceptance require.
- Journey member names unique; Seam 1 asserts back to `toMatchObject`; tests no longer query internal classes or pseudo-element styles where an observable exists; people.spec's order is back to main's (language.spec keeps ticket 03's one-frame read, without which it misses by 1px).
- Shared helpers for the channel number and the Persona 4 journeys.
- ADR 0007: Persona 4's copy overrides may use the TV words the spec names. ADR 0008: Me and the list's `you` carry the member's own id, the one deliberate exception to the spec's "no protocol changes".
- This ticket's six polish notes fixed (equalizer's fifth column at 1366, Invite heading-to-ring room, baseline ellipsis on the tile caption, inspector tooltips clear of the top edge, pt-BR wording, the picked-row capture).

Tests at bcf590b (bdd8fd4 adds only docs): typecheck and lint clean; `pnpm test` 605 Vitest and 117 Playwright, exit 0; `pnpm perf` 20/20 moves with no flash in both Dark and Persona 4; `pnpm capture` 858 shots, dupes clean; Dark shots byte-identical before and after except run-to-run noise (ports, tokens, the clock's usage marks).

Deployed `feat/persona4-theme` at bdd8fd4 to graeae-test: `Current Version ID: 0670bd2b-3907-48bf-b92c-f6899af2a29e`; it served the release after 2s and the page carries the Persona 4 boot. No ticket names a real-media check. No members were invited, so none to remove; the implementers' worktrees and merged branches are deleted.
