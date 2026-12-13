# Accessibility: WCAG 2.2 on every surface

Type: task
Status: ready-for-agent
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
