# Every width

Type: task
Status: resolved
Blocked by: 08
Spec: ../spec.md

Skill: `viewport-audit` (`~/.claude/skills/viewport-audit/SKILL.md`).
Captures: `GRAEAE_CAPTURE=p9-viewport`, against the label of the last merged phase (the orchestrator names it in the worker's prompt).

## What to do

Sweep every surface at every width the app supports (desktop first: 1024 to 2560, plus 1280 at 200% zoom; report narrower widths without redesigning for phones), fix what overflows or looks awkward, and add the skill's overflow regression spec to the Playwright journeys (on the fakes). Reimplement the sweep under `.impeccable/review/p9-viewport/` with `GRAEAE_CHROMIUM`; do not run the skill's sweep.mjs. Evidence in that folder, never the Desktop.

## Done when

The spec's quality bar holds for this phase: tests, perf, captures, both design reviews with no `worse` and no blocking finding, and the Opus code review. Then it is merged into `main` and deployed to `graeae-test`.

## Comments

### Carried from 03

- No capture or assertion shows a wrapped budget strip together with the reconnecting pill: a narrow pt-BR owner view should show the whole 95% warning, the Usage link, and the pill below the strip (`room/BudgetStrip.svelte:13-28`, `room/Stage.svelte:46-56`). (Sol, phase 03 round 1.)

### Carried from 04

- The owner page's sticky close button sits in an `h-0` overlay with no backing band. At 1366 and 1920 nothing slides under it (content stops 56px short of its end edge), but once this phase narrows the padding or stacks `owner-columns`, give it a backing band or keep that gutter clear. (Sol and Neon, phase 04 round 1.)
- Reflow at 320px CSS width (400% zoom, WCAG 1.4.10): the room's fixed 316px bar crowds out the stage, and the owner panel's 240px nav leaves about 8px for the form. Reflow the bar and the owner nav above their content at narrow widths. Phase 05 already stacks the owner inspector below 40rem and wraps the empty stage's choices. (Sol, phase 05 round 1.)
- At 683x384 (200% zoom) with the bar open, five watched shares make pictures about 104x58. On a screen tile with Mute and Hear only, the wrapped Stop falls below the clipped picture but still takes focus (2.4.7/2.4.11). Reserve room for the controls outside the picture, or use fewer columns and scroll the stage. Check by keyboard with five shares and two audible screens. (Sol, phase 05 round 2.)

### Handoff, round 1 (worker)

Checks: typecheck and lint clean; Vitest 595 in 41 files; Playwright 99 (85 journeys, 7 of
them the new `viewport.spec.ts`, + 14 loopback); perf 20/20 moves, none flashing; capture
`p9-viewport` against `p8-states-r4`, 268 PNGs, none new. Every shot matches `p8-states-r4` but
for a random room address or invite code, the usage figures' day, the sample's moving pictures
and antialiasing: nothing at 1920x953 or 1366x768 changes, as no repair acts at 1024 and up at
100% zoom. The sweep (`.impeccable/review/p9-viewport/sweep.spec.ts`, its own `measure.js` and
`summarize.mjs`, against the fake-media build) measures 54 states (room samples and journeys,
crowd, focus, rail, budget strips, owner sections and confirms, You, invite, setup, rooms,
nothing-here; pt-BR for most) at every 40px from 320 to 2560 and the usual laptop sizes, plus
640x400 and 683x384. `before-summary.txt` and `after-summary.txt` hold the findings by width;
`evidence/` the before/after screenshots, listed in `notes.md`. The regression spec fails 7 of 7
on `17b93cb5` and passes on this change.

**Changes by surface** (all under 40rem or at 200% zoom; D15 in the spec, DESIGN.md amended)

- Room (`Room.svelte`): under 40rem the open bar goes above the stage, each a window tall, and
  the page scrolls between them; the folded rail stays beside the stage. Before, at 320 the bar
  left the stage 0px and the page scrolled sideways (320 to 520).
- Stage grid (`Stage.svelte`, `StageTile.svelte`): fewer columns than the table where a tile
  would be under 160px (10rem), measured from the grid's box; where even those rows would leave a
  picture under 160px wide, the tiles fill their columns and the grid scrolls under the
  `scroll-fade` edges. Before, Focus, Fullscreen, Stop (and Mute, Hear only) were cut by their
  picture up to 720 to 760 wide and at 640x400 and 683x384.
- Empty stage (`FootPanel.svelte`, `Stage.svelte`): the screen notice and the hand-over offer
  under the share buttons keep within the stage (it scrolled 10px sideways at 640); beside the
  rail they keep within the window.
- Owner page (`Owner.svelte`): under 40rem the navigation goes above the section and the panel
  scrolls as one; the content's side padding is 16px. Before, at 320 the section had about 8px
  and "New invite" / "New room" wrapped up to 480.
- You (`You.svelte`) and Overlay (`Overlay.svelte`): 16px side padding and 8px of dimmed page
  under 40rem; a segmented option whose words wrap (Language at 320) grows to hold them. Before,
  Forget and the Language control ran past the panel at 320.
- Journeys: `test/browser/viewport.spec.ts` (the skill's overflow spec, about 6s): the room
  sample at 320x844, 600x768, 640x400 and 683x384 (no sideways scroll, every tile control on its
  picture, the stage at least 300px wide), the bar above and the rail beside at 320, You at 320,
  and the owner's Invites at 320 and 639 (navigation above, form wider than half the window).

**Carried items**

- (03) The narrow pt-BR owner view with the 95% strip and "Reconectando…": the sweep's
  `pt-room-budget-95-owner-reconnecting` shows the whole warning, the Usage link and the pill
  below the strip at every width (`evidence/9-…683x384`); it already held, so nothing changed.
  At 683x384 the pill sits over the empty stage's heading while it shows, as the pill floats over
  the shares area by design; left as it is.
- (04) The owner close button: under 40rem it moves into the navigation's empty top row, so
  nothing in the narrowed content runs under it; above 40rem the 40px padding is unchanged.
- (04) Reflow at 320: done for the room's bar and the owner's navigation (above).
- (04) 683x384 with five shares, two audible screens: two columns that scroll; by keyboard (Tab
  to Stop on Bia's screen), the whole pill shows on its picture, none of its buttons cut.

**Not fixed, and why**

- The confirm dialogs and the usage raise confirm "overlap" the rows under them in the sweep:
  they are modal, over the page. Not a finding.
- Long room names wrap in the rooms list at 320 to 680 (and an unbroken 40-character name to four
  lines at 320 in pt-BR): the rows grow for that by design.
- The rooms list and the pt-BR owner page scroll 2px at 683x384; it did before and nothing is cut.
- The page scrolls down at 320 in the room by design now (bar, then stage).

**Decisions** (nobody to ask): 40rem is Tailwind's `sm`, already the owner inspector's breakpoint
and the only one in use, so no new breakpoint; 160px is the narrowest tile whose pill still holds
its five controls in two rows; the scrolling grid's tiles fill their column rather than keep the
height-limited size, so a picture is never smaller than 160px wide.

**Not verified**: the rail's panel at 320 (the screen notice beside the folded rail) is not in the
sweep; its width is capped to the window by arithmetic only. Real zoom in a browser (as opposed
to a CSS viewport of the zoomed size) and touch screens were not tried. Windows and Firefox not
run.

### Handoff, round 2 (worker)

**Fixed**

- Blocking 1: under 40rem the owner page keeps 8px of its panel at each side of the content
  (`max-sm:ps-2` on the row; the aside keeps its `px-2`, so the navigation lines up with the content). A
  journey checks it at 320.
- Blocking 2: the close button's row sits on a 40px square of the content's tone (`sm:bg-stage`
  on its `pt-2 pe-2` box), so between 640 and 1032 a row scrolls under the square instead of
  showing through around the button. The keyboard's stop moves to `scroll-pt-11` (44px). The
  button and the heading don't move. Scrolled and hovered shots at 1024x768, 800x600 and
  683x384 are in `.impeccable/review/p9-viewport/r2/`.
- Blocking 3: a journey at 683x384 with five watched shares (Oto screen and webcam, Uli screen,
  Bel and Nil webcams; two screens with sound). It goes through all 21 controls with Tab and then
  Shift+Tab, and at each one asserts:
  - the control matches `:focus-visible`;
  - it is inside its picture;
  - its 4px ring is clear of the 16px fade;
  - the grid scrolled.

  Every picture is at least 160px wide there, and in the busy sample at 640x400 and 683x384. The
  keyboard frames are `r2/keyboard-683x384-*.png`.
- Blocking 4: while "Reconnecting…" shows, the empty stage keeps 40px clear above and below,
  still centred where there is room, and a scrolling grid starts 40px down with
  `scroll-padding-top` to match. See `r2/pt-room-budget-95-owner-reconnecting-683x384-round2.png`.
- Should 5: two journeys, the screen notice on the empty stage at 640x400 and beside the folded
  rail at 320x844. Each runs `fits()` and keeps the dialog inside the window. The rail case
  failed: an empty stage's choice is a fixed 224px, and beside the rail at 320 its scroller
  leaves 216px, so it scrolled 8px sideways. The choice is now `min(var(--choice), 100cqw)`.
- Should 6: the bar's foot budget leaves the people list its own padding, so at 683x384 in the
  crowd "Screen live" and "Webcam live" are whole in the window. This is a repair in `fit`, not a
  redesign.
- Nits:
  - D15's wording now reads "the default font size and colours, with 20 shares or fewer", in
    spec.md and DESIGN.md.
  - Comments: FootPanel (380px), scroll-edges (the room page scrolls under 40rem), app.css (the
    stage grid listed) and Owner.svelte (under 40rem the button scrolls away and comes after
    the navigation in Tab order).
  - `scrollbar-gutter: stable` on `.area` in scroll mode.
  - Rooms at 320 in pt-BR: the row wraps (`max-sm:flex-wrap`), so the live count goes under the
    name. The 40-character name now takes 2 lines instead of 4, and the page no longer scrolls
    at 320 and 360.

**Changed by the gutter**: at 683x384 the crowd and the five-share grid (335px) take one column
of 320px instead of two of 162. Headless Chromium hides scrollbars but reserves the gutter. A
Windows browser's classic thin scrollbar already dropped the second column one frame after it
appeared, so the gutter only makes that stable. Overlay scrollbars (macOS) reserve nothing and
keep two columns.

**Checks**:
- `pnpm typecheck` and `pnpm lint` are clean.
- `pnpm test`: Vitest 595 passed in 41 files; Playwright 102 passed (88 journeys and 14
  loopback).
- `pnpm perf`: 20 moves, all ok.
- `pnpm capture` `p9-viewport-r2` against `p8-states-r4`: 268 PNGs. Against round 1 at
  1366x768 and 1920x953, nothing moved. 3 anti-aliasing pixels at the owner panel's corner in
  light come from the square, and the rest are made-fresh data, a caret-like strip on Usage and a
  fade caught at another moment; all of these are listed in `r2/notes.md`.
- The sweep's after pass (`after-r2/`): both its tests passed, with no new sideways scroll, cut control or
  overlap.

**Not verified**: real browser zoom, touch, Windows and Firefox, as in round 1.

### Handoff, round 3 (worker)

**Fixed**

- Blocking (Neon): the close button's square is gone.
  - Where the owner content is under 40rem beside the navigation (640 to 1032), `owner-page`
    keeps 16px more at its end. That is the 56px gutter it has at 1366 and 1920, so the rows'
    12px bleed ends 4px short of the button.
  - `main` is back to `scroll-pt-9`, because the square was the only reason for 11.
  - Scrolled and hovered shots at 683x384, 800x600 and 1024x768 are in
    `.impeccable/review/p9-viewport/r3/`.
  - The owner captures at 1366 and 1920 match `p8-states-r4`, with no corner pixel changed.
- Must (code review): the keyboard walk waits two frames after each key before reading the fade
  marks.
- Should (code review): the grid's measuring.
  - The grid observes its border box, and decides `scroll` from it.
  - In scroll mode, the columns come from that width minus the gutter, measured at each resize
    on a hidden box styled as the scrolling grid (`overflow-y: auto; scrollbar-gutter: stable`).
    An `overflow-y: scroll` probe reads 0 in headless Chromium, which hides scrollbars but
    reserves the gutter.
  - A new journey goes from 1366x768 straight to four zoomed sizes. It requires one layout per
    size and no `error` event on the window.
  - Before the fix it failed: at 683x384 the grid took 2 columns, then 1 a frame later. The
    "ResizeObserver loop" error itself never fired in headless before or after the fix, so that
    half of the check has never seen it fail.
- Should (code review): the walk counts only rendered controls (`checkVisibility()`).
- Nits:
  - `--fill` is renamed `--scrolling` in Stage and StageTile.
  - Bar reads `getComputedStyle(people)` once.
  - No headless journey sees two 162px columns at 683x384 any more; the narrowest grid tiles
    tested are about 178px, at 600x768.
  - Sol's crowd point is under "Carried from 09" in `11-final.md`.

**Checks**:
- `pnpm typecheck` and `pnpm lint` are clean.
- `pnpm test`: Vitest 595 passed in 41 files; Playwright 103 passed (89 journeys and 14
  loopback).
- `pnpm perf`: 20 moves, all ok.
- `pnpm capture` `p9-viewport-r3` against `p8-states-r4`: 268 PNGs. What differs is data
  (invite codes, dates, the Usage meter's today tick), a fade caught at another moment, and 18
  anti-aliasing pixels in `room--sample-one` dark 1920. Those pixels have been there since
  round 1, at most 11/255 a channel, and can't be seen. See `r3/notes.md`.

### Closed (orchestrator)

Round 3 approved by Neon, Sol and the Opus code review. The code review's should-fix (the gutter probe in the body, not the grid) and Sol's wording nit on D15 were made in 0631dcec; the gate after them: typecheck and lint clean, 595 Vitest, 103 Playwright. Carried to 11: the crowd's people list at 683x384, rapid Tab stacking tooltips, the reconnect pill over a control already focused at a scrolled grid's top, and Neon's pt-BR inspector button at 640. main fast-forwarded to 0631dcec and deployed to graeae-test as 4d695a53-5b8f-4f0d-86c9-1f06b78b01d0.
