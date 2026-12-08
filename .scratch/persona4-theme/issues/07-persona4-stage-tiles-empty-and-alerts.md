# 07: Persona 4 stage, watched share tiles, empty stage, and broadcast alerts

**What to build:** Transform the room's stage into the Midnight Channel broadcast wall: television-framed watched share tiles with strictly unskewed 16:9 pictures, angled Persona 4 nameplate ribbons, crisp hover/focus broadcast controls, focused-tile mode with scrollable strip, untuned Midnight Channel empty-stage standby screens with slanted action cards, and broadcast-styled reconnecting and usage budget alerts.

Spec: [Stage and watched shares](../spec.md#stage-and-watched-shares), [Theme state, boot, and CSS architecture](../spec.md#theme-state-boot-and-css-architecture).

Blocked by: 03, 04

Status: resolved

- [x] Stage background carries subtle Persona 4 television/SMPTE broadcast framing and scanline/halftone chrome on empty surfaces without ever overlaying patterns onto watched video pictures
- [x] Every watched share tile keeps its 16:9 video container strictly rectangular and unskewed while preserving the 1080p height-limited single-share sizing promise and clean 1/2/3/4-column packing
- [x] Tile captions render as angled Persona 4 nameplate ribbons displaying member name, share kind, video-only/muted tags, and lower-quality `720p` badge cleanly even in narrow strip tiles
- [x] Tile hover/focus control overlays (mute, volume slider, hear only, quality choice, focus/back to grid, fullscreen, stop watching) and the "Click for sound" prompt render as crisp, high-contrast Persona 4 broadcast overlays legible over bright or dark video
- [x] Focused-tile layout and the thumbnail strip beneath it scroll and focus smoothly with clear hover/focus feedback
- [x] All empty-stage states (no one sharing, only you sharing, live shares to pick from, following an idle member, usage budget used up) render as Midnight Channel standby screens with slanted Persona 4 choice cards
- [x] Reconnecting pill and 80%/95% usage budget warning strip render as unmistakable Persona 4 broadcast alerts preserving reserved warning/stop color semantics
- [x] Dual-judge visual gate passed: both GPT 6.2 Sol (high) and Opus 5.5 (high) review rendered Playwright screenshots of the stage (empty, live choices, single share, 4-tile grid, focused with strip, hovered controls, reconnecting pill, budget warning) at 1920x953 and 1366x768 alongside the P4G references and the Design Bible ([§7, Stage](../design-bible/07-stage.md)) and score at least 9/10 on both Persona 4 Golden authenticity and UI craft/usability (max 4 fix rounds before escalating to `ready-for-human`); run it by [the gate playbook](../gate.md). Passed in round 5 (`~/.t3/persona4-work/07/round-5/`): GPT 6.2 Sol 9.3 / 9.2, Opus 5.5 9 / 9.

## Comments

Carried from ticket 01's gate (GPT-6.2 Sol, round 5): the prototype's empty stage counted three live shares but offered two individual picks. The live-share count, the individual picks and "Watch everything" must all describe the same set of watchable feeds.

**Handoff (ticket 07, round 1).** Every criterion except the dual-judge gate is met. That gate was not run, by request. The screenshots for it are in `~/.t3/persona4-work/07/round-1/` (`index.html` is the contact sheet: each state at 1920x953 and 1366x768).

**What changed.**

- `src/app/themes/persona4/stage.css` (new, imported by the theme's `index.css`) holds every Persona 4 rule for the stage, in `@layer persona4`:
  - The stage is a scanlined ground. Each tile sits in a CRT set drawn on its own `::before`, never over the picture. The picture stays a plain 16:9 box with no transform, filter or pattern. Tiles arrive by fading only.
  - The member you follow has their set ringed in yellow.
  - The caption is one nameplate ribbon: the name on yellow; the kind with its icon; the tags; and a `720p` badge in amber, the warning colour.
  - The controls are an ink strip that lies over the caption's end on hover or focus. Out of the flow, they never squeeze the name.
  - "Click for sound" is an ink plate.
  - The strip uses slimmer sets: white under the pointer, yellow for the keyboard.
  - Reconnecting is a red ribbon whose square ticks (still under reduced motion). The 80% budget strip is amber and the 95% one red.
- `Standby.svelte` (new, Persona 4 only, `aria-hidden`) is the standby television of every empty stage: SMPTE bars with live shares or none, static while following an idle member, OFF AIR when the budget is used up. It is sized from the stage (`container-type: size`) so the cards stay on screen at 1366x768.
- `StageEmpty.svelte`:
  - Under Persona 4 the heading counts the shares on air.
  - "Watch everything" is a card beside the picks, saying how many shares it brings (`everythingCount`, in en and pt-BR, reworded under Persona 4 in pt-BR). The heading, the picks and that card all come from the same `shares` list, so they always describe the same set of feeds (this answers the comment above).
- `StageChoice.svelte` has Persona 4 markup: a skill tile, the kind or detail, and the label.
- `StageTile.svelte`:
  - Under Persona 4 the controls render in the caption (one `controls` snippet, two places). Fullscreen keeps them on the picture.
  - New `followed` prop.
  - Slots on the picture, the caption and its parts.
  - The tile-width calc reads `var(--tile-gap, 12px)`, as does `Stage.svelte`'s.
- `ClickForSound.svelte` is extracted from `WatchedPicture.svelte`, unchanged in Dark and Light.
- Slots and data attributes on `Stage`, `BudgetStrip` (`data-level`) and `QualityChoice`.
- Default themes are untouched: the new markup is `display: contents` wrappers, data attributes and Persona 4-only branches.
- The samples gain `?sample=tags`: four screens with sound refused until a click, a muted one, two qualities, one at 720p, one video only, and Caio followed. `Room.svelte` maps those sample fields onto the tiles. Existing variants are unchanged.
- `scripts/capture/`:
  - New shots: `room--sample-tags*` (grid, hover, focus with strip, a hovered strip tile), `room--only-you`, `room--following-idle`.
  - The journeys wait up to 20s for a join, which the dev server can take while the samples run alongside.
  - The budget step retries until the saved budget holds. On the tip it stopped at "1,000 GB" every time.
  - The Appearance tooltip shot finds Persona 4's "Broadcast screen".

**How it was checked.**

- `test/browser/persona4-stage.spec.ts` (Seam 2, two journeys):
  - The heading, picks and Watch everything count the same shares, from none to only-you to three; Watch everything brings that many.
  - At 1920x953 under Persona 4, each picture keeps its shape: unbent, 16:9, nothing over it, no control over it on hover, at least as large as in Dark. Columns go 2, 3, 4. The focus strip holds the rest and refocuses. Fullscreen fills the window.
- `test/persona4-copy.test.ts` covers `everythingCount`.
- `pnpm typecheck` and `pnpm lint` are clean. `pnpm test` gave 604/604 Vitest and 90 of 91 Playwright. The one miss was the loopback's sound steering, at 10.98ms against a 10ms bound while the suite was under load. `test/loopback/loopback.spec.ts` then passed 14/14 alone.
- Default themes: `pnpm capture` on the tip b3524d5 (`tip07`, dark and light) and on this branch (`07`). Every shot matches within a 2% fuzz, except:
  - the owner pages, whose run data differs (invite addresses, the usage bar)
  - a tooltip and a ghost button caught at another moment of their animation
  - `room--muted-caption` at 1366, where the capture's own switch to Persona 4 at 1920 drops the Mute button's focus, so the Dark pill that focus held is gone. A user switching theme loses that focus the same way.

  The tip's journeys stop at the budget step, so its budget shots could not be compared. Those shots only gain `data-level` in Dark and Light.

**Handoff (ticket 07, fix round 1 of the dual-judge gate).** Every defect both judges raised in round 1 (`~/.t3/persona4-work/07/round-1/judge-*.md`) is fixed. The new screenshots are in `~/.t3/persona4-work/07/round-2/`: `index.html` shows every state at both sizes, and `zoom/` holds a close-up of each fixed region. The gate itself was not run, by request. The Design Bible's [§4](../design-bible/04-geometry.md) (channel static, the bezel) and [§7 Stage](../design-bible/07-stage.md) rows, and [§8](../design-bible/08-copy.md)'s stamps, say what the rules are now.

- **Captions and controls.** The controls now sit in the caption's flow: beside the ribbon where both fit, on a line under it where they don't. They never cover a word. "SCREEN", "VIDEO ONLY" and the tags stay whole, and the name shortens first. A four-column tile at 1366 keeps mute, the volume, hear only, focus, fullscreen and stop watching on that line, with 24px minis and a 34px volume. The bezel wraps the picture alone (padding-percentage height), so a two-line caption doesn't stretch the set. `?sample=busy` shares can now be stopped and Bia's screen has sound, so the narrow hover shot carries every control.
- **Strip.** Thumbnails are 104px tall. Every caption is two lines: the ribbon (name, the kind's icon always, tags at 12px), then the controls. The strip pads 52px under a still 48px fade at each end, so it fades where it continues. A scroll-driven fade was tried and dropped: Playwright's `animations: "disabled"` jumps it to its end, and the capture loses the right-hand fade.
- **Click for sound** sits low on the picture's left. The round-1 "ghost plate" was the sample scene's hotbar showing round a centred slab.
- **Spacing.** The stage's gutter puts every set 40px clear of the bar and of the window's edge. At 1920x953 only, it narrows to what is spare (about 19px) so a single share keeps the 1080p promise's size. The followed ring stays whole. Over a grid, the budget strip spans the sets bezel to bezel: `Stage.svelte` hangs `--stage-cols` and `--stage-rows` on the stage for this.
- **Reconnecting** is a red ribbon in Barlow 800 italic on an ink offset, in its own lane. The standby set steps down 56px for it.
- **Budget.** 80% is an amber ribbon led by an ink `CAUTION · 80%` stamp, and 95% a red ribbon led by a white `WARNING · 95%` stamp. `BudgetStrip.svelte` renders them through `Stamp`, which is Persona 4 only and `aria-hidden`. OFF AIR is stop's red with white lettering, keyed in white on an ink offset (`Standby.svelte` wraps it in `standby-card`).
- **Static.** `--p4-no-signal` is horizontal streak interference on teal, the loading mark's static at screen size. It is used on the untuned standby set and on any tile without a picture yet: `WatchedPicture.svelte` marks its arriving and no-picture layers `tile-no-signal`, and under Persona 4 adds one while a stream connects.
- **Watch everything** (`StageChoice`'s new `primary`) is an ink card keyed in yellow. It sits in the picks' row: five to a row at 1920, four at 768 high. Once the picks fill that row, it becomes a compact slab on its own line under them, 35px above the bottom edge under a 95% warning at 1366. `StageEmpty.svelte` passes the row counts the standby set is sized from.
- **Minor.** The chosen quality (`AUTO`) is chartreuse with ink. The owner-alone "white card" was the pointer left over a card by the capture, which now moves it away before that shot.
- **Checks.** A new journey in `test/browser/persona4-stage.spec.ts` runs at 1366x768 under Persona 4 with seven shares. Every set must be 40px clear of the bar and inside the window. A hovered four-column tile must offer mute and stop watching on one line, with nothing over the picture or the caption text, and the kind whole. Every strip tile must show its kind's icon and 12px tags, and a hovered strip tile's controls must cover none of its caption. `settled()` now ignores scroll-driven animations. Captures: run with `GRAEAE_CAPTURE_THEMES=dark,persona4`, since `shoot()` leaves the page in the first theme and the journeys look for Dark's "Share screen". Dark's shots of the no-picture tiles are unchanged.

**Handoff (ticket 07, fix round 2 of the dual-judge gate).** Each round-2 finding is fixed. The new screenshots are in `~/.t3/persona4-work/07/round-3/`: `index.html` shows every state at both sizes, and `zoom/` holds a close-up of each fixed region. The gate itself was not run, by request. The Design Bible's [§2.2](../design-bible/02-colour.md#22-contrast-wcag-22), [§4](../design-bible/04-geometry.md) (the bezel) and [§7 Stage](../design-bible/07-stage.md) rows say what the rules are now.

- **Gutters.** The stage keeps its 48px gutter (40px from the bar to the bezel) for any grid of two or more. Only a single share in the grid narrows it, at 1920x953, so the 1080p promise keeps its size. Over the sets, the row gap is 31px, which leaves the 80% and 95% ribbons 20px above the sets' keylines. A new assertion in `persona4-stage.spec.ts` checks that a four-column grid at 1920 has each set 47.5px or more inside the bar and the window.
- **Click for sound.** The plate keeps its 5px slant on the right (4px on the small plate) and has a yellow foot and an orange offset. On a grid tile under 600px wide it moves off the picture and into the caption, after the ribbon (`ClickForSound`'s `where`, and `sound-prompt.ts`, through which the picture's prompt reaches its tile). Wider tiles, the focused tile and fullscreen keep it low on the picture's left.
- **Follow ring.** It is 4px of yellow and 2px of ink everywhere, and the Bible now says 4px too. While a single share's gutter is narrowed, the follow is drawn inside its set's frame, so nothing reaches the bar, the window's edge or the top.
- **Hover controls.** They sit on the set's grey (`#2C2C33` within an `#8A8A96` hairline). The plate has a 10px slant, a yellow foot that follows the slant, and a 3px orange offset.
- **Keyboard and follow.** On a set, the keyboard's mark is a white 3px ring standing 3px off it. The follow hugs the set in yellow, and the pointer's mark is a thinner white ring that touches the set. On a choice card, the focus ring stands outside the card. On Watch everything it stands outside too, and the card keeps its yellow key inside the ring.
- **New captures.** Keyboard focus on:
  - a tile control (`room--sample-tags-keyboard`)
  - a strip thumbnail beside the followed one, and on the followed one (`-tags-strip-keyboard`, `-tags-strip-keyboard-followed`)
  - a choice card (`room--sample-none-keyboard`)
  - Watch everything (`-none-keyboard-everything`)

  Also new:
  - the busy strip scrolled to its end, with its last thumbnail focused (`room--sample-focus-end`)
  - the stage in pt-BR (`room--sample-*-ptbr`)
  - reconnecting under a 95% warning, on the empty stage and over the grid (`room--reconnecting-budget`, `-grid`)

  The busy sample's Bia screen now offers two qualities, so the hovered narrow tile carries the quality picker.

**Handoff (ticket 07, fix round 3 of the dual-judge gate; written in fix round 4, as it was missing).** Round 3 fixed every defect in the round-3 verdicts (`~/.t3/persona4-work/07/round-3/judge-*.md`). Its screenshots are in `~/.t3/persona4-work/07/round-4/`, with `index.html` and the close-ups in `zoom/`. The [§2.2](../design-bible/02-colour.md#22-contrast-wcag-22) and [§7 Stage](../design-bible/07-stage.md) rows say what the rules became.

- **Narrow tiles' controls on one line.** Under 600px (two columns at 1366, three or four anywhere) `QualityChoice` folds its three values into one chartreuse `AUTO ▾` chip that opens them in a menu: an ink plate keyed in white, with a yellow cursor bar and a chartreuse diamond on the chosen value. So a four-column tile keeps mute, the volume (28px), hear only, quality, focus, fullscreen and stop watching on one line. A row of captions reserves at most the HUD's line and one more, and the busy grid's row gap went from about 110px back to about 50px. Wider tiles keep the segments, as do Dark and Light.
- **The 2×2 follow ring.** A grid of two or more with nothing over it starts 29px down, so the followed set's ring stands 12px under the window's top at 1920x953. Its tiles centre in what is left (`safe center`).
- **Captions level.** Each line of a caption hangs from its top, so the ribbons in a row stand level whatever sits beside them.
- **Choice-card keyboard rings.** A pick's ring stands 9px out, clearing its 6px offset by 3px. Watch everything's stands 14px out, outside its key and offset. Neither card loses its offset under focus.
- **Evidence.** pt-BR budget strips (`room--budget-*-ptbr`), the narrow quality menu (`room--sample-hover-quality-menu`), and a 1366 reconnecting-over-grid cut that is no longer a duplicate. In Persona 4 at 1366 that cut still showed the empty stage; fix round 4 fixes it.
- **Checks.** In `persona4-stage.spec.ts`, the 1920 journey checks that a height-limited grid keeps the follow ring 8px or more under the window's top, and that the captions in a row stand level. The laptop journey checks three things: the top row's captions are one height at rest; a four-column tile's controls (its chip among them, with no segments) sit on one line; and the chip opens its three values and takes the one chosen.

**Handoff (ticket 07, fix round 4 of the dual-judge gate).** Every finding in the round-4 verdicts (`~/.t3/persona4-work/07/round-4/judge-*.md`) is fixed. The new screenshots are in `~/.t3/persona4-work/07/round-5/`: `index.html` shows every state at both sizes, Dark beside Persona 4, and `zoom/` holds a close-up of each fixed region. The judges were not run, by request. The [§7 Stage](../design-bible/07-stage.md) rows for Empty stage, Hover controls, "Click for sound" and No picture yet say what the rules are now.

- **The first-time notice on the empty stage fits.** `StageEmpty` measures the panel that a press of Broadcast screen or Broadcast webcam opens under the cards (the notice, or the hand-over offer, in any locale) and hangs `data-notice` and `--p4-note` on the standby. While the panel is open, Persona 4's set steps down by the panel's height plus 12px, as it does 56px for the reconnecting lane, and set, cards and panel stand centred together. The panel's look is unchanged: it belongs to ticket 06. A new journey in `persona4-stage.spec.ts` opens the notice at 1366x768 and 1920x953 with nothing scrolled. It checks that the last button ends 12px or more above the window's bottom, and that the set stays in the window above the cards. Without the fix it fails at 1366 (the button ends at 807 on a 768 window). It must reset the scroll first: the notice's way on takes focus, which scrolls it into sight.
- **The quality chip's strip stays while its menu is open.** The strip shows while its chip is `aria-expanded="true"`, as well as on `:hover` and `:focus-within`, which the portalled menu defeats. The chip shows its yellow open state, with the menu hanging from it. The laptop journey checks that the strip's opacity is 1 with the pointer on a menu row.
- **Click for sound in the caption** has a 6px bottom margin, so its offset stands 6px clear of the controls' hairline under it.
- **The connecting mark on wide pictures.** Under Persona 4, a picture 600px or wider shows the loading screen's 52px set on the static while it connects. A narrower one keeps the 22px set (`WatchedPicture` renders both; `stage.css` shows one by the picture's container width).
- **New evidence.**
  - The reconnecting-over-grid cut is now taken once per size and theme. The grid is held for 2 seconds before the line goes, and checked before and after the shot; a cut that lost it is taken again.
  - The notice in pt-BR (`room--stage-notice-ptbr`).
  - Keyboard focus on the quality chip (`room--sample-hover-quality-keyboard`). The open menu with the pointer on a row (`room--sample-hover-quality-menu`), and opened from the keyboard with the cursor on a row (`-quality-menu-keyboard`). The menu in pt-BR (`-quality-menu-ptbr`).
  - Not added: a long member name against full pt-BR tags (optional in the brief).
- **Round 5 and its gaps.**
  - Round 5 holds 372 shots plus `index.html`. `pnpm pixels dupes` is clean: the only identical pair is the allowlisted `appearance--you-rest-en` = `you--sample`.
  - `zoom/` holds 12 close-ups:
    - the notice in en and pt-BR at both sizes;
    - the quality chip under the keyboard, and its menu under the pointer and under the keyboard, at 1366;
    - the menu in pt-BR, and at 1920;
    - Click for sound's gap over the strip;
    - the reconnecting-over-grid cut at both sizes.
  - **No shot shows the 52px connecting mark.** The fake media server has no control that holds a share in connecting, and the grid's tiles are past it by the time they are shot (their kind's glyph shows). The rule is in the code and the Bible.
  - **In the en 1366 notice shot, Broadcast webcam is in its hover (paper) state.** The set steps down when the notice opens, which moves the card under the pointer left there by the click. The capture now moves the pointer to the corner before that shot, from round 6 on.

**Handoff: gate passed, resolved.** The dual-judge gate passed in round 5, after four fix rounds. The tests at the closing code commit (e90c818): `pnpm typecheck` and `pnpm lint` clean, `pnpm test` 604 Vitest and 93 Playwright, exit 0.

Gate history (GPT 6.2 Sol, then Opus 5.5; each pair is Persona 4 Golden authenticity / UI craft):

| Round | GPT | Opus | Shots |
|---|---|---|---|
| 1 | 8.8 / 8.0 | 8 / 7 | `persona4-work/07/round-1/` |
| 2 | 9.3 / 8.8 | 9 / 9 | `persona4-work/07/round-2/` |
| 3 | 9.3 / 8.9 | 9 / 8.5 | `persona4-work/07/round-3/` |
| 4 | 9.3 / 8.8 | 9 / 8.5 | `persona4-work/07/round-4/` |
| 5 | **9.3 / 9.2** | **9 / 9** | `persona4-work/07/round-5/` |

Each round's folder (under `~/.t3/persona4-work/07/`) holds its contact sheet (`index.html`), the close-ups in `zoom/` and both verdicts, `judge-gpt.md` and `judge-opus.md`. Neither round-5 judge raised a blocking issue.

Where the judges' remaining notes went ([gate.md](../gate.md), step 4):

- **Stage nits from round 5** (non-blocking, this ticket's surfaces): the reconnecting pill's placement, the no-picture kind glyph on wide pictures, the quality menu over the next tile, and the pointer row in that menu looking like the keyboard row. Carried to [ticket 10](10-persona4-capture-verification-and-polish.md), with the shots and measurements.
- **The screen notice's look on the empty stage** (still a Dark-style grey panel), its pt-BR button wrap, and the own-share preview: [ticket 06](06-persona4-room-bar-rail-and-share-controls.md).
- **The quality chip's tooltip**: [ticket 08](08-persona4-menus-overlays-and-crt-wipes.md).
- Neither judge noted anything on ticket 09's pages.

**Deploy:** not done here. The deploy to graeae-test happens once, on the integration branch, when the spec is done.
