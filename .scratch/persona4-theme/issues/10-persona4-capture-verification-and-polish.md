# 10: Persona 4 visual capture, end-to-end verification, and polish

**What to build:** Extend the screenshot capture harness to capture Persona 4 across every surface and state at both 1920x953 and 1366x768, perform a holistic visual polish pass across the full contact sheet, complete end-to-end Seam 2 browser journeys verifying Persona 4 in both English and Brazilian Portuguese (including layout geometry, undistorted 16:9 tiles, overlays, reduced motion, and zero regressions to Dark/Light), and confirm typecheck, lint, full test suite, and navigation performance checks all pass cleanly.

Spec: [Testing Decisions](../spec.md#testing-decisions).

Blocked by: 05, 06, 07, 08, 09

Status: ready-for-agent

- [ ] Screenshot capture harness supports capturing Persona 4 across every surface and state at both 1920x953 and 1366x768 with a generated contact sheet
- [ ] Comprehensive Seam 2 browser journeys verify Persona 4 end-to-end in both English and Brazilian Portuguese: switching from avatar menu and "You", reload persistence with no flash, live bilingual copy switching, room bar & rail collapse, watching/focusing shares with undistorted 16:9 aspect ratio and non-overlapping controls, overlays & dialogs, reduced motion, and clean return to Dark/Light/Match system
- [ ] Navigation performance check (`pnpm perf`) passes with Persona 4 active (no loading-state flashes or regressions from CRT wipes or overlays)
- [ ] `pnpm typecheck`, `pnpm lint`, and `pnpm test` all pass with zero regressions in default Dark/Light journeys
- [ ] Holistic dual-judge visual gate passed: both GPT 6.2 Sol (high) and Opus 5.5 (high) review the full-app Persona 4 contact sheet across all surfaces at 1920x953 and 1366x768 alongside the P4G references and the Design Bible ([every section](../design-bible/README.md)) and score at least 9/10 on both Persona 4 Golden authenticity and UI craft/usability (max 4 fix rounds before escalating to `ready-for-human`); run it by [the gate playbook](../gate.md)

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
