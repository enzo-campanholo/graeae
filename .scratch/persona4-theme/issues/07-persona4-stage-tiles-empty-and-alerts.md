# 07: Persona 4 stage, watched share tiles, empty stage, and broadcast alerts

**What to build:** Transform the room's stage into the Midnight Channel broadcast wall: television-framed watched share tiles with strictly unskewed 16:9 pictures, angled Persona 4 nameplate ribbons, crisp hover/focus broadcast controls, focused-tile mode with scrollable strip, untuned Midnight Channel empty-stage standby screens with slanted action cards, and broadcast-styled reconnecting and usage budget alerts.

Spec: [Stage and watched shares](../spec.md#stage-and-watched-shares), [Theme state, boot, and CSS architecture](../spec.md#theme-state-boot-and-css-architecture).

Blocked by: 03, 04

Status: ready-for-agent

- [x] Stage background carries subtle Persona 4 television/SMPTE broadcast framing and scanline/halftone chrome on empty surfaces without ever overlaying patterns onto watched video pictures
- [x] Every watched share tile keeps its 16:9 video container strictly rectangular and unskewed while preserving the 1080p height-limited single-share sizing promise and clean 1/2/3/4-column packing
- [x] Tile captions render as angled Persona 4 nameplate ribbons displaying member name, share kind, video-only/muted tags, and lower-quality `720p` badge cleanly even in narrow strip tiles
- [x] Tile hover/focus control overlays (mute, volume slider, hear only, quality choice, focus/back to grid, fullscreen, stop watching) and the "Click for sound" prompt render as crisp, high-contrast Persona 4 broadcast overlays legible over bright or dark video
- [x] Focused-tile layout and the thumbnail strip beneath it scroll and focus smoothly with clear hover/focus feedback
- [x] All empty-stage states (no one sharing, only you sharing, live shares to pick from, following an idle member, usage budget used up) render as Midnight Channel standby screens with slanted Persona 4 choice cards
- [x] Reconnecting pill and 80%/95% usage budget warning strip render as unmistakable Persona 4 broadcast alerts preserving reserved warning/stop color semantics
- [ ] Dual-judge visual gate passed: both GPT 6.2 Sol (high) and Opus 5.5 (high) review rendered Playwright screenshots of the stage (empty, live choices, single share, 4-tile grid, focused with strip, hovered controls, reconnecting pill, budget warning) at 1920x953 and 1366x768 alongside the P4G references and Design Bible and score at least 9/10 on both Persona 4 Golden authenticity and UI craft/usability (max 4 fix rounds before escalating to `ready-for-human`)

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
