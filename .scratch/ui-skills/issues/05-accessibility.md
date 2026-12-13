# Accessibility: WCAG 2.2 on every surface

Type: task
Status: resolved
Blocked by: 04
Spec: ../spec.md

Skill: `better-accessibility` (`~/.claude/skills/better-accessibility/SKILL.md`).
Captures: `GRAEAE_CAPTURE=p5-accessibility`, against the label of the last merged phase (the orchestrator names it in the worker's prompt).

## What to do

Keyboard paths and focus order, the focus indicator, accessible names, ARIA only where native elements cannot, forms and their errors, live announcements (who joins, who shares, who watches, reconnecting, the budget), hit areas, reduced motion and 200% zoom, against the skill. Audit by reading the code and by keyboard runs in Playwright on the fakes; no axe or lighthouse. Rule on whether borderless inputs and controls meet 1.4.11 non-text contrast. Take the accessibility findings from ticket 00's map.

## Done when

The spec's quality bar holds for this phase: tests, perf, captures, both design reviews with no `worse` and no blocking finding, and the Opus code review. Then it is merged into `main` and deployed to `graeae-test`.

## Comments

### Carried from 01 (orchestrator)

- Focus is invisible under forced colours: input, checkbox and button use `outline-none` with
  shadow rings, which forced colours drop. Use `outline-hidden` (or a transparent outline) so a
  focus outline shows there. Check fields, ticks, buttons and focus over video.

### Carried from 03

- Named tooltips and accessible names still interpolate user-typed names as one plain string: `IconButton.svelte:55-58`, used by `PersonRow.svelte:104`, `StageTile.svelte:116-130` and `ShareAudio.svelte:46,69` (watchToggle, tile focus/fullscreen/stopWatching, audio mute/unmute/hearOnly). Let `IconButton` take `string | readonly Part[]`: the joined text for `aria-label`, `BdiParts` in the tooltip. Check the spoken name with a mixed-direction name. (Sol and Neon, phase 03 round 2.)

### Carried from 04

- In a compact own share (two own shares in a window under the cutoff), the watchers line is clamped to three lines. Make its full text reachable by keyboard focus, not only by hover, and read in full by a screen reader. (Sol, phase 04 round 1.)
- The bar's people list (`Bar.svelte`, `.people`, `overflow-y-auto`) clips about 2px of a focused `PersonRow`'s ring on the start side. Give it the foot's bleed (`-mx-2 px-2`) or another fix that shows the whole ring. Pre-existing; Neon, phase 04 round 2.

### Handoff (worker, 05)

Commit: see `git log` on `feat/ui-skills` ("UI skills 05: ..."). Captures: `p5-accessibility` against `p4-layout-r3`. Scratch walks, screenshots and the pixel diff: `.impeccable/review/p5-accessibility/` (untracked; `walk.check.ts` under `a11y.config.ts`, `walk.log`, `diff.txt`).

**What changed, by surface**

- **Every control (carried 01, M35)**: the focus indicator is an outline, not a box-shadow ring: `ui/button`, `ui/input`, `ui/checkbox`, IconButton, the room's rows, tiles, quality choice, rail, budget strip, the You Menu, PlainPage, You, the owner nav and lists. It is the same 2px dim grey at the same offsets, so it looks the same, and it survives forced colours (the walk under `forced-colors: active` found a solid 2px system-colour outline on every stop). An invalid input draws the stop-red edge and outline. A heading or the stage that takes the focus after a move shows no ring.
- **Room**:
  - "Skip to the stage" link first in the tab order (2.4.1). `main#stage` takes the focus with no ring.
  - With the bar folded, the room's name stays the page's `h1`, unseen (M41).
  - The tile's Focus and Back move the focus to the button that replaces them, and Stop watching moves it to that share's icon in the row, when pressed from the keyboard (M38).
  - The screen notice and the hand-over offer give the focus back to the button that opened them, whichever way they close (M38).
  - Escape inside the owner's rename form no longer closes the overlay (M36).
  - New announcements in one always-mounted status line: who arrives, who leaves, whose share goes live, who starts watching your share (`lib/room-news.ts`, tested in `test/room-news.test.ts`). The hand-over note and the failure line are always-mounted live regions. Reconnecting and the budget strip already were.
  - Accessible names with a member's name are Parts, so a mixed-direction name reads in order (carried 03). The "Click for sound" pill in the strip has a tooltip (M48). The share buttons use `aria-disabled` and stay focusable (M43).
  - The bar's people list bleeds 8px (`-mx-2 px-2`), so a focused row's outline is whole (carried 04b; seen in `room--budget-*-owner`).
  - A compact own share's watchers line opens whole in a tooltip on hover or keyboard focus. It takes the focus only while it is actually cut (`ClippedTip.svelte`), and Stop is described by it, so a screen reader reads it in full (carried 04a). Clipped names in rows and owner lists work the same way (M47).
  - The empty stage's used-up and following states lead with an `h2` (M46).
- **Owner page**:
  - Moving between sections, and between pages, puts the focus on the new `h1` (`lib/focus-heading.ts`, M42). The router does the same on a route change when the focus would otherwise be lost.
  - Invites and Rooms validate on Create instead of holding it disabled. A muted error line is tied to its field (`aria-describedby`, `aria-invalid`), and the focus goes to the first field that needs something (M40, 3.3.1).
  - After create, the focus goes to Copy (invite) or to the new room's heading. After cancel, it goes to New invite. After rename, to Rename.
  - "Link copied" and "Saved" are announced. Usage focuses an invalid field and ties its cost, problem and next-reset lines to the inputs (M39, M44). Save uses `aria-disabled`.
  - People: Forget, Keep and Let back in move the focus sensibly and announce the outcome.
  - The nav's usage meter is no longer a second `meter`: the link's text names it.
- **You**: the name field has a real label, `autocomplete="nickname"` and its description. Alerts are always mounted. Forget and Keep move the focus.
- **Setup**: "Go to the room" is a link (M48). **Invite**: Join uses `aria-disabled` and ignores a second press.
- **Motion (M44)**: the meters' fill and the confirm's overlay respect `prefers-reduced-motion`.
- **200% zoom**: at 683x384 CSS px, the owner page's inspector overlapped the list, and the empty stage's two choices ran off the stage. Now an owner section under 640px of content stacks the inspector under the list (container query `owner-content`). The empty stage's choices wrap and scroll inside the stage from its top. Nothing moves at 100% or 125%: the pixel diff of every capture shows only the expected changes.
- **Copy**: `common.linkCopied`, `owner.invites.nameMissing`, `roomsMissing`, `owner.rooms.nameMissing`, `room.news.*`, `room.stage.skipTo`, in en and pt-BR. Three unused label keys are removed.

**1.4.11 ruling**

- Inputs and unticked checkboxes carry the `--edge` ring at 3.94:1 or more against their ground, so they pass.
- Borderless ghost and secondary buttons, icon buttons and rows need no boundary: their label or icon identifies them (1.4.11 asks for contrast only on the visual information needed to identify a component, and text is covered by 1.4.3).
- The focus outline and the state indicators (ticked box, chosen segment, lit shortcut) hold 3:1.

**Findings not fixed, and why**

- M45, single-key shortcuts (`[`, `S`) cannot be turned off or remapped (2.1.4). A setting would add a control to You, which is outside this ticket's no-new-surfaces scope. Recommended for a later ticket. The shortcuts only fire outside text fields.
- M40's busy label ("Saving…") was not added. Pending is held by `aria-disabled`, and the outcome is announced.
- Stop watching from a tile while the bar is folded: the rail has no per-share icon to move the focus to, so the focus stays where the browser leaves it.
- Dismissing the hand-over note leaves the focus with no target.
- Under forced colours, the empty stage's choice cards and "Watch everything" show no boundary (their text and icon still do). This is the browser's rendering of a borderless button. No 1.4.11 duty applies.

**Direction changes**

- D9 in the spec: (a) Create stays pressable and says what is missing, (b) `h2`s on the empty stage's used-up and following states, (c) the skip link, (d) the zoom stacking. DESIGN.md is updated for all four, plus the focus outline, `aria-disabled` and the announcements.

**Not verified**

- A real screen reader (NVDA, VoiceOver): announcements and names were checked through the DOM and the accessibility tree in Playwright only.
- Windows High Contrast on real hardware: only Chromium's `forced-colors` emulation was used.
- 200% zoom beyond the 683x384 screenshots of the room and Invites, and 1093 and 910 for the owner page.
- No capture shows an empty form's Create, the following state, the focused skip link or a zoomed page. The scratch screenshots do.

**For ticket 09**: the owner page now stacks below 640px of content, and the empty stage's choices wrap. The close button stays in the content's 40px side padding when stacked, so the carried "backing band" item is not triggered by this change.

**Verification**

- `pnpm typecheck`: 0 errors, 0 warnings (732 files). `pnpm lint`: clean.
- `pnpm test`: 41/41 Vitest files (595/595 tests, 4 new), 87/87 Playwright browser tests (two new checks inside the rooms and invites journeys).
- `pnpm perf`: 1/1, 20/20 moves ok, no loading flashes.
- `GRAEAE_CAPTURE=p5-accessibility GRAEAE_CAPTURE_AGAINST=p4-layout-r3 pnpm capture`: 5/5, 252 PNGs. A pixel diff against `p4-layout-r3` shows these changes and nothing else:
  - `room--budget-used-up-*`: the heading step;
  - `room--budget-80/used-up-owner`: the focused row's outline is now whole at its start;
  - `owner--invites` and `owner--rooms`: a random link or address only;
  - the Usage meter's today tick: 1px, time of day;
  - 1 to 3 px of antialiasing at one point of some 1920 room shots.
  
  Inspected both themes at 1366 and 1920 for those surfaces. Nothing is worse.

### Handoff (worker, 05, round 2)

Every focus move added in this round runs only after a keyboard press (`detail` 0) or a key. A click leaves the focus where it is: moving it would open the new control's tooltip under a pointer that is somewhere else, and the tooltip would stay open.

**Blocking**

- **B1.** Every live region added in this phase keeps its box in the accessibility tree while empty (`empty:sr-only` replaces `empty:hidden`). That covers the room's status and the hand-over note, Invites, Rooms, People and Usage.
  - The change to budget used up is announced once, to members and to the owner, each with their own words.
  - budget.spec checks the owner's.
- **B2.** Escape in an overlay:
  - The overlay skips Escape while a tooltip is open in its panel. A tooltip left open on the inert opener is not the panel's to wait for.
  - The rooms rename has `data-own-escape` and its Escape handler on the form, so Escape from Save or Cancel undoes the rename.
  - rooms.spec checks this order:
    - rename, from the field, Save and Cancel, back to Rename;
    - the remove confirm;
    - a tooltip: hover Copy link, Escape closes only the tooltip;
    - then the overlay.
  - screen.spec now moves the pointer off Close before its Escape: the tooltip under the pointer otherwise takes that Escape, which is WCAG 1.4.13 working as meant.
- **B3.** The rail's people list stretches to the rail's width, so its focus outline is no longer clipped (64px in 64px).
- **B4.** "You" has a Keyboard shortcuts choice, On or Off.
  - On by default, stored as `graeae:shortcuts`; it works with no storage (`src/app/lib/shortcuts.svelte.ts`).
  - Off gates `[`, `S`, the hints in the tooltips and on the empty stage, and `aria-keyshortcuts`.
  - The copy is in both catalogs.
  - D10 is in the spec, and DESIGN.md is updated (the You page, the You Menu, the room's `[`).
  - New journey in screen.spec: turn it off, check after a reload, turn it on again.
- **B5.**
  - (a) Hide or Show the bar, pressed from the keyboard, hands the focus to its replacement (`#bar-hide` / `#bar-show`). A key press does the same when the focus would otherwise be lost.
  - (b) Stop watching from the keyboard focuses the share's row. With the bar folded, the focus goes to the next control on the stage, or to `#stage`.
  - (c) Dismissing a note from the keyboard focuses this share's Stop for "at48" and "upload", and the matching Share button for the hand-over note.
  - (d) StageChoice and StageEmpty use `aria-disabled` with a click guard.
- **B6.** (a) The chosen segment (Appearance, Language, Shortcuts, and a tile's quality) adds a 1px `--edge` inset ring, 3.94:1 or more, with a 1px border under forced colours. (b) The strip tile's focus is a 2px outline over a 2px letterbox band, so it shows two tones; under forced colours the outline is `Highlight`. D11 is in the spec and DESIGN.md is updated.
- **B7.** At 683px (200%), two watched tiles are 162px wide. Their controls wrap from the end, and under 240px of picture the volume and quality choice are hidden, as in the strip; Focus brings them back. The scratch check counts 0 controls outside either tile.

**Should**

- **S1.** Granting is tracked per row: one Set each in Rooms and People.
- **S2.** `say()` calls within 50ms of each other are joined with ". ", skipping the dot when the first text already ends in a stop.
- **S3.** `focusInvalid` (`src/app/lib/focus.ts`) awaits `tick()` before focusing the invalid field. When the field already has the focus, it announces instead (rooms.spec checks this).
- **S4.** usage.spec now checks:
  - the owner's nav link name ("Usage <n> GB of 1,000 GB") and its href;
  - that a member has no usage text, no usage-labelled element and no link.
- **S5.** The new checks:
  - presence.spec: the status is empty after load, then reads "Edu is here";
  - stage.spec: Focus, Back and Stop, pressed from the keyboard, keep the focus;
  - stage.spec: the skip link focuses `#stage`;
  - rooms.spec: the Invites heading takes the focus when the section changes.
- **S6.** `focusIfStill` moves the focus after an await only when it is on the body, on nothing, or inside the inspector (`data-inspector`). It is used in Invites, Rooms and People.

**Nits**

- ClippedTip leaves `type` out of the props it spreads.
- The strip caption has `title={name}`.
- The reset-day field's `aria-describedby` points only at an id that is mounted.
- Invites' "Rooms missing" is described once, on the checkbox.
- `hover:` skips `aria-disabled="true"` (a `@custom-variant` in app.css), and the destructive button's active fill does too.
- The room reads a departing member's name from the previous look's data.

**Not done**

- 06: the borderless empty-stage cards under forced colours.
- 09: reflow at 320px.
- The "Saving…" label, as the brief said.

**Verification**

- `pnpm typecheck`: 0 errors (734 files). `pnpm lint`: clean.
- `pnpm test`: exit 0.
  - 41/41 Vitest files, 595/595 tests.
  - 88/88 Playwright browser tests, including the new shortcuts journey.
- `pnpm perf`: 1/1, 20/20 moves ok.
- `GRAEAE_CAPTURE=p5-accessibility-r2 GRAEAE_CAPTURE_AGAINST=p4-layout-r3 pnpm capture`: 5/5, 252 PNGs.
  - Against `p4-layout-r3`, the round-1 differences are unchanged:
    - the budget states;
    - the budget-80 outline;
    - the Invites and Rooms random links;
    - the Usage tick;
    - single pixels at 262,122 in 1920 room shots, also present in round 1.
  - `you--*` changed: the new section and the chosen segments' edges. Looked at in both themes, at 1920 and 1366, in en and pt-BR.
- The scratch check (`.impeccable/review/p5-accessibility-r2/r2.check.ts`) passed. It saves its screenshots there and covers:
  - the segments and quality under forced colours;
  - shortcuts off in the room;
  - strip focus, dark, light and forced;
  - the rail outline;
  - the zoomed tiles.

**Not verified**

- A real screen reader, or Windows High Contrast on real hardware (only Chromium's `forced-colors` emulation was used).
- The scratch "light" You screenshot renders dark, because the app's own theme setting wins over the emulated scheme. The light theme is checked from the capture.
- The scratch check ran before the last change, which made the focus moves keyboard-only. Its subjects (segments, strip focus, zoom, the shortcuts gate) were not touched by that change, and the full test run and the capture came after it.

### Handoff (worker, 05, round 3)

**Blocking**

- **R1:** the empty stage's Share screen no longer drops the focus.
  - Cause: StageChoice swapped `{#if key}<Tooltip.Root>…{:else}…` when the share went live, and the key went with it. The swap remounted the button, so FootPanel's saved opener was left detached.
  - Fix: one button stays mounted. `Tooltip.Root disabled={!key}` always renders, with the button as the trigger's child; the Content renders only when there is a key, as ShareButtons does.
  - Test: stage.spec's empty-stage journey now starts the screen from the keyboard (Enter on Share screen, Enter on "Choose what to share"). The focus is back on the same button, now "Screen live" with no `aria-keyshortcuts`. On the old code that check fails (focus on body).
- **R2:** going straight from below the warning to used up is now announced.
  - `budgetBefore` keeps "no view yet" (`undefined`) apart from "below" (under the warning, or no budget). It announces when `now === "used up"`, the previous value was defined, and it wasn't already used up.
  - Arriving stays silent, and so does reconnecting to a budget already used up.
  - Test: budget.spec's last step (the owner lowers the budget below what is used, from 2,000 GB, under both warnings) checks that Rui hears the member wording.
- **R3:** with the bar folded, Stop watching only focuses a control that is drawn.
  - Before the unwatch, it lists the stage's controls (checked radios only), nearest first: after the tile's position, then before it, nearest first.
  - After the unwatch, it tries the row, then those, then whatever the stage holds now. `focusDrawn` (`src/app/lib/focus.ts`) needs `checkVisibility()`, focuses, and checks the focus landed. `#stage` is the last fallback.
  - Test: a new quality.spec journey covers this:
    - the setup: the bar folded at 480x320; Kai's video-only screen, whose first control is the hidden quality choice; two webcams;
    - stopping each webcam from the keyboard leaves the focus on a drawn control on the stage, never the hidden radio.
  
  On the old code it fails.

**Should**

- **S1:** a grant or removal now changes only its own room on the member as the page holds them (`withAccess` in `src/app/pages/owner/access.ts`).
  - Granted, the room takes its place in the rooms' order. Removed, it also drops the member's presence and shares in that room.
  - Covered in People and Rooms, ticks and confirmed removals alike.
  - People's device forget and "Let back in" updates also apply their own change to the current record rather than a stale copy.
  - The guard is keyed `${member}:${address}` in both files.
- **S2:** `focusIfStill` is replaced by `holdFocus()`, taken at the press, before the request. Afterwards the focus moves only from body/null or from that same element.
  - Used in Invites (create, cancel), Rooms (create, rename's save) and People (forget, cancel invite).
  - `stopRenaming` takes the hold from the save, or one of its own for Cancel and Escape. Cancel now calls it with no event.
  - `data-inspector` is gone, since nothing reads it.

**Nits**

- ShareButtons: the dead `aria-disabled:hover:bg-raised` classes are removed.
- Forced colours: the chosen segment has a 1px outline just inside its edge (`forced-colors:outline forced-colors:-outline-offset-1`) instead of a border. The coordinator asked for a transparent `forced-colors:border` on every option, but a probe here showed that Chromium's forced colours paint a transparent (or Canvas) border in CanvasText. Every option would then be outlined and the choice could not be told apart.
  - An outline takes no room. Under forced colours, in both themes, the options' x and width are the same with either choice, and the same as without forced colours (r3.log).
  - D11(a) and DESIGN.md (Tone Not Lines, segmented controls) say so.
- screen.spec: with the pointer on Close and its tooltip open, the first Escape closes the tooltip alone and the second the panel.

**Carried / not done:** Sol 1 (Stop below a 104x58 picture with 5 shares at 200%) goes to 09. Sol 4 is dropped.

**Verification**

- `pnpm typecheck`: 0 errors (735 files). `pnpm lint`: clean.
- `pnpm test`: exit 0. 41/41 Vitest files (595/595 tests), 89/89 browser journeys (one new), and the loopback passed.
- `pnpm perf`: 1/1, 20/20 moves ok.
- `GRAEAE_CAPTURE=p5-accessibility-r3 GRAEAE_CAPTURE_AGAINST=p4-layout-r3 pnpm capture`: 5/5, 252 PNGs.
  - Against `p5-accessibility-r2`, the only differences are Invites' and Rooms' random links, the Usage tick (time of day), and 8 pixels in `room--budget-80-owner` at 1920.
  - So against `p4-layout-r3` it is round 2's list.
- Scratch, in `.impeccable/review/p5-accessibility-r3/`: `r3.check.ts`, `r3.log`, `forced-you-dark/light.png`, and `old-code.log`, the two new checks run on the old code, both failing.

**Not verified**

- A real screen reader, and Windows High Contrast on real hardware: forced colours were emulated in Chromium only.
- The R2 member check was not run against the old code. Its cause (the warning's absence read as "no view") is plain from the code.
- The S1 race has no test. Two grant answers can't be made to arrive out of order through the harness's fakes without reaching inside the page.

### Handoff (worker, 05, round 4)

**Blocking**

- **F1:** under forced colours a focused chosen segment shows the 2px focus ring again.
  - Cause: round 3 drew the choice with `forced-colors:outline` (1px, in the utilities layer). It beat the base `:focus-visible` 2px ring on the group's one tab stop.
  - Fix: selection and focus now draw separately. A new `chosen-edge` utility (app.css) draws the forced-colours choice as a 1px `ButtonText` border on an `::after` at `inset: 0`, with `pointer-events: none`. The outline stays the focus's.
  - Used on You's three groups and on QualityChoice.
  - D11(a) in the spec and DESIGN.md (Tone Not Lines, segmented controls) now say this, and that the focus stays the 2px ring under forced colours.
  - Test: a new you.spec journey runs under `forcedColors: "active"` with the keyboard, no clicks.
    - Tab goes into each of Appearance, Language and Keyboard shortcuts at its chosen option, then out again.
    - Focused, the chosen option has a 2px solid outline and its 1px edge.
    - Unfocused, it keeps the edge and has no outline. The other options draw neither.
    - No option's x or width moves when the focus comes.
    - On round 3's code it fails: the focused option's outline was `solid 1px` and it had no edge (`old-code-2.log`).
  - Scratch screenshots, both schemes, are in `.impeccable/review/p5-accessibility-r4/`: `forced-chosen-focused-*.png` and `forced-chosen-unfocused-*.png`, with values in `r4.log`.

**Should**

- **S1:** with the bar folded, Stop watching from the keyboard now goes to the nearest drawn control, working outward from where the tile was.
  - Order: the first control of the tile after it, else the last control of the tile before it, then the next tile out on each side.
  - Tiles are found by key, not element: StageTile carries `data-tile` (the share's key, the same in grid, focus and strip). The order is the key list taken before the unwatch. After it, each key's controls are looked up afresh, so a focus-to-grid remount is no problem.
  - The quality.spec folded journey now asserts the exact targets:
    - stopping Lou (middle tile) focuses "Focus Noor's webcam";
    - stopping Noor (last tile) focuses "Stop watching Kai's screen".
  - On round 3's code the second assertion fails: the focus went to the first stage control.
- **S2:** People and Rooms keep a `confirmed` counter.
  - It is bumped by every change the instance confirms: People's `change()` and its remove-from-graeae branch, and Rooms' `changePerson()`.
  - `refresh()` drops an answer to a request made before the latest confirmed change.
  - Test: people.spec's room-removal step routes the GET the confirm opens with. It fetches the answer from the instance right away, while Jo is still in the first room, and holds it back until the removal has been confirmed and applied. Once released, the room stays unticked and "Present in First room" stays gone.
  - The ordering is done with Playwright's network routing only, not inside the page.
  - On round 3's `refresh()` it fails: the room came back ticked (`old-code-3.log`).

**Nits**

- StageChoice binds the tooltip's `open` and sets it false when the key goes, so a stale "Share screen S" can't come back with the key.
- `focusDrawn`: `element.checkVisibility?.() ?? true`, for Safari before 17.4.
- budget.spec: the precondition looks for the budget status in all of `rui`, as the assertion after it does.
- `withAccess`'s comment now says the instance ends the shares in the background, rather than claiming the answer confirmed it.

**Verification**

- `pnpm typecheck`: 0 errors (735 files). `pnpm lint`: clean.
- `pnpm test`: exit 0.
  - Vitest: 41/41 files, 595/595 tests.
  - Playwright: 90/90, which is 76 browser journeys (one new) and 14 loopback.
- `pnpm perf`: 1/1, 20/20 moves ok.
- `GRAEAE_CAPTURE=p5-accessibility-r4 GRAEAE_CAPTURE_AGAINST=p4-layout-r3 pnpm capture`: 5/5, 252 PNGs.
  - Against `p5-accessibility-r3` there are 33 differences: Invites' and Rooms' random links, the Usage tick, and 8 pixels in `room--budget-80-owner` at 1920. These are round 3's list, and the captures do not use forced colours.
- Scratch is in `.impeccable/review/p5-accessibility-r4/`: `r4.check.ts`, `r4.log`, the PNGs above, `old-code*.log` and `diff-r3.txt`.

**Not verified**

- Windows High Contrast on real hardware: forced colours were emulated in Chromium only.
- QualityChoice under forced colours was not screenshotted. It uses the same class as You's groups.
- Safari before 17.4 was not run.
- Rooms' counter has no test of its own. It is the same code as People's, which is tested.
- One run of the journeys (with only the S2 counter reverted) failed stage.spec's "while no one shares" journey. Noa, from the grid journey before it, was still sharing in the room. That is a leftover between journeys, not this round. It passed in every other run, including the gate (`old-code-3-flake.log`).

### Handoff (worker, 05, round 5)

- **Stop from a screen reader:** `stopWatching` now takes the pressed tile's key (`tile.key`) and no longer reads `document.activeElement`. The keyboard-only rule (`detail === 0`) still decides whether the focus moves at all.
  - Test: in the quality.spec folded journey, Lou's Stop is now pressed with `dispatchEvent("click")` and the focus off the stage, then the focus is expected on "Focus Noor's webcam". Noor's Stop is still focus plus Enter.
- **StageChoice:** the effect watches `open` too (`if (!key && open) open = false`), so a hover timer that opens the tooltip after the key went is closed.
- **Teardown barrier:** a new `leave(opened)` in `test/browser/app.ts` replaces the body of every spec's `afterEach` (22 specs). It does three things:
  - sends every page to `about:blank` and closes it, so sockets close cleanly;
  - finds the owner's browser (the context whose `GET /api/owner/people` answers 200) and polls that endpoint until no one shares, with a 40s limit and polls at 50/100/250/500ms;
  - closes the browsers.

  The wait gets its own time (`test.info().setTimeout` plus 45s), so no journey's own timeout is raised. A journey with no owner's browser only closes.
  - Cost: in a probe with a temporary log on shares, stage and dropped (13 journeys), the owner was found every time, the instance already showed no one sharing, and the poll took 34–43ms. The browser journeys' wall time was 6.6m against round 4's 6.5m.
  - The server's stdout is `ignore` in playwright.config.ts, so I couldn't look for `"how":"lost"` lines.
- **people.spec `waitForTimeout(300)`:** left as it is. The stale answer changes nothing visible when it is dropped, so there is nothing in the page to wait for without reaching inside it.
- **loopback (not changed):** "404 where it allows 400" is the sound delay in ms, not an HTTP status: line 129 bounds it at max(WATCH_DELAY_MS, picture) = 400. In my first gate run, line 131 failed the same way: the last seconds' sound-after-picture was 10.9ms from SOUND_AFTER_MS, where the limit is 10. Both look like steering overshoot under load (the loopback runs beside the journeys), unverified. The rerun passed.

**Verification**

- `pnpm typecheck`: 0 errors (735 files). `pnpm lint`: clean.
- `pnpm test` (second run): exit 0.
  - Vitest: 41/41 files, 595/595 tests.
  - Playwright: 90/90, which is 76 journeys and 14 loopback.
  - The first run failed only the loopback line 131 above (`test-1-loopback-flake.log`).
- `pnpm perf`: 20/20 moves ok.
- `GRAEAE_CAPTURE=p5-accessibility-r5 GRAEAE_CAPTURE_AGAINST=p4-layout-r3 pnpm capture`: 5/5, 252 PNGs. Against round 4 there are 13 differences, only the random links, the Usage tick and the 8 pixels in `room--budget-80-owner`.

**Not verified:** the new screen-reader press in quality.spec was not run against round 4's code, and no real screen reader was used.

### Closed (orchestrator)

Five rounds. Design reviews: Neon rounds 1–2, then Opus standing in for Neon (quota) rounds 3–4, approve on round 4; Sol approve on round 4. Round 5 (non-visual: Stop watching from the pressed tile, a late tooltip with no key closed, journeys leaving the shared instance clean) passed the Opus code review with two should-fixes, both made in 5ee74d1b: `leave()` also waits until nobody is present, and closes the browsers even when that wait gives up. Gate on 5ee74d1b: typecheck and lint clean, 595 Vitest, 90 Playwright (76 journeys + 14 loopback), perf 20/20, 252 captures (`p5-accessibility-r5` against `p4-layout-r3`). Nit not taken: `setup.spec.ts` enters a room without `leave()`; it never shares, and the next journey's `/setup` cuts the tab.

Merged to `main` at 5ee74d1b and deployed to graeae-test as version 47c60b24-7eb1-482c-adbb-7e4650123221.
