# Motion: what moves and how

Type: task
Status: resolved
Blocked by: 06
Spec: ../spec.md

Skill: `better-motion` (`~/.claude/skills/better-motion/SKILL.md`).
Captures: `GRAEAE_CAPTURE=p7-motion`, against the label of the last merged phase (the orchestrator names it in the worker's prompt).

## What to do

Decide what should animate and what should not, then build it with Svelte or CSS transitions (no motion library): enters and exits, the swap of the stage, icon swaps, press feedback, the reconnecting and loading states, under reduced motion. Exact durations and easings; where they differ from DESIGN.md's, choose and record. Take the motion findings from ticket 00's map.

## Done when

The spec's quality bar holds for this phase: tests, perf, captures, both design reviews with no `worse` and no blocking finding, and the Opus code review. Then it is merged into `main` and deployed to `graeae-test`.

## Comments

### Carried from 03

- A confirm's content empties while it animates closed: the `?? []` fallbacks in `owner/People.svelte:432-434` and `owner/Rooms.svelte:371-373` clear the title, action and lines the moment `ask` becomes null (as `?? ""` did before phase 03). Keep the last confirm until the close finishes. (Opus code review, phase 03 round 2.)

### Handoff, round 1 (worker)

Checks: typecheck and lint clean; Vitest 595 in 41 files; Playwright 90 (76 journeys + 14
loopback); perf 20/20 moves, none flashing; capture `p7-motion` against `p6-ui-r4`, 252 PNGs.
Captures disable animations, so they show only that nothing else moved: byte for byte, every
shot matches `p6-ui-r4` but those with a random invite code or room address, today's tick on a
usage meter, or the sample's moving pictures. Each motion is in a frame strip, plain and under
reduced motion: `.impeccable/review/p7-motion/*.png`, listed with duration and easing in its
`notes.md` (untracked; the script is `scratch/strips.scratch.ts`).

**Changes by surface**

- Arrivals (`app.css`): five utilities replace the keyframes each component kept: `arrive-fade`
  (180ms), `arrive-down` and `arrive-up` (180ms, 4px), `arrive-grow` (220ms, from 0.985; tiles set
  240ms) and `arrive-pop` (180ms, from 0.97), all on `--ease-out`. Under reduced motion each
  keeps its fade over the same time and drops the move (D13). Used by the overlay, the confirms,
  the You Menu, stage tiles, the 720p mark, "Reconnecting…", the usage strip, the foot panel,
  sharer notes and "Click for sound".
- Theme (`theme.svelte.ts`, `app.css`): the switch holds every transition off (`switching-theme`)
  until the new colours have painted, two frames, so the page changes in one frame instead of
  smearing through each 150ms colour change (M57; `theme.png` shows both).
- Confirms (`ConfirmDialog`): come in as the overlay does (dim 180ms, panel 220ms from 0.985,
  `--ease-out`; was tw-animate's defaults) and go at once (M58). `RemovalConfirm` now takes the
  removal and keeps what it said from the press of Remove until it has gone; `RaiseConfirm` does
  the same with its figures, as Usage saves the budget before closing (carried from 03; the
  strips' log shows the title unchanged in every frame of the close).
- You Menu: grows in from 97% at its button (bits-ui's transform origin), goes at once (M59).
- Copy (`CopyIcon.svelte`, new; You, owner People, Invites, Rooms): the copy icon and the check
  cross-fade over 300ms on a new `--ease-swap`, the one going shrinking to 25% and blurring 4px;
  under reduced motion a cross-fade alone (M59). The button's leading-icon padding now finds an
  icon wrapped in `[data-slot=icon]` as well as a bare `svg`.
- Foot panel: opened from the empty stage, it settles 4px down, away from the choices above it
  (it rose towards them).
- Usage meters (`UsageMeter`, Usage): the fill is a `clip-path` inset (`meter-fill`) and the
  dashed projection moves by `translate` and `clip-path`, 300ms on `--ease-out`, none under
  reduced motion (M44; they animated `width` and `inset-inline-start`). Clip-path rather than
  map.md's `scaleX()`, which would squash the pill's round end and stretch the dashes.
- Reduced motion elsewhere: the eye fades in where it is (it appeared at once); the
  hold-back's fade runs (was cut to 1ms); the quality choice, "Click for sound" and the tile's
  controls keep their colour and opacity transitions.
- Docs: DESIGN.md gains "The Arrival Rule" in the Overview, and the Stage Tile, Person Row,
  Screen Notice, You Menu, Overlay, Usage Meter, Mark and Do's say what each does now;
  `.impeccable/design.json`'s motion tokens follow. Spec: D13.

**Findings fixed**: M57, M58, M59 (icon swap, menu origin and entry), M44's move off `width`;
carried from 03 (a confirm emptying while it closes). Also the stage foot panel's direction.

**Not fixed, and why**

- M60 (a 0.96 press scale): D7 was rejected; press states stay tonal.
- Exits: none of the dialogs, the menu, the notes or the tiles animate going (M59 offered a
  brief close for the menu). An exit animation would hold the element while the focus has
  already moved back (05's moves happen at the press), and bits-ui waits on it before
  unmounting; arrivals carry the motion alone, calmer for a tool left open for hours.
- The stage's grid reflow when a tile comes or goes, the bar's fold to the rail, and the swap
  of a page: instant, as DESIGN.md has them (a moving layout under live video reads as jank,
  and pages appear whole by design).
- The mark's loop: the owner's friend's animation, untouched.
- Tooltips keep tw-animate's 100ms fade in and out (opacity alone, so D13 has it under reduced
  motion too); they are the most frequent float, take no focus, and a fade is all
  they need.
- Seen in the strips, not motion: a click on the You Menu's button leaves the open menu
  matching `:focus-visible` in Chromium, so its panel draws the focus outline for a mouse user
  (`you-menu.png`); and "Share screen"'s tooltip, opened by the pointer left on it, covers the
  foot panel's Cancel (`foot-panel-bar.png`). Both for 08 or 11.
- Changing the reduced-motion preference while the app is open starts each arrival on screen
  again, once (its animation is renamed). Harmless, so left.

**Not verified**: a real display at 60 and 144Hz (the strips are paused frames in headless
Chromium, not playback); Firefox and Safari, notably `clip-path` transitions and the blur in
the icon swap; Windows's own "Show animations" switch driving `prefers-reduced-motion`.

**Direction changes** (also in the spec): D13, under reduced motion what arrives keeps its fade
and nothing moves, grows or loops (replacing "every animation stops"). No capture shows motion;
compare the strips in `.impeccable/review/p7-motion/`.

### Handoff, round 2 (worker's edits, finished by the orchestrator)

The worker wrote every round 2 change and then stopped on an API rate limit before the gate; the orchestrator checked the edits against the list and ran the gate.

- Stage (blocking, both design reviews): a tile grows in only when its share is new on the stage. `Room.svelte` keeps the set of tiles drawn (pruned when a share leaves), and `StageTile` reads it once as it mounts (`drawn`), so Focus, Back and a focused share leaving move tiles without an arrival, plain or reduced. Strip: `stage-focus.png` (no blink), round 1's in `r1/`.
- Meters (blocking, Opus design): the fill's and the projection's clips reach 1px past the track above and below, so the track's snapped edges cut them; mirrored with `:where(:dir(rtl), [dir="rtl"], [dir="rtl"] *)`, as `:dir()` alone compiles to `:lang()`.
- You Menu: `data-[state=open]:arrive-pop`, so a quick close removes it at once; `outline-none` on the panel, so a pointer open draws no ring round it (the item highlight carries the keyboard). The 08 carry for the ring is done here. Strip: `you-menu.png`.
- Tile controls: at once on keyboard focus (`:focus-within` with no transition), fading only under the pointer. The confirms' and the foot panel's arrival still fade the focused Cancel briefly, as main's `dim-in`/`panel-in` did; left.
- Reduced motion switched while something is shown no longer replays it: the query changes `--arrive-shift`/`--arrive-scale` (and the eye's `--eye-from`/`--eye-fade`), never the animation's name.
- DESIGN.md and design.json: the eye's `light` keyframe and the tooltip's 100ms fade named as the exceptions; tiles arrive only when new.
- Nits: the theme hold runs on an OS scheme change only when the choice is "system"; the two confirms snapshot what they asked in `$state.raw` from `$effect.pre`, not a side effect in `$derived.by`.

Gate: typecheck and lint clean; Vitest 595 in 41 files; Playwright 90; perf ok, no flashes; capture `p7-motion-r2` against `p6-ui-r4`, 252 shots; strips regenerated in `.impeccable/review/p7-motion/` (round 1's in `r1/`).

### Reviews, round 2

- Design: Opus (standing in for Neon) approve; Sol approve. Both agree with D13.
- Code: Opus approve, two nits. The old reduced-motion swap was still in design.json's `ds-eye`/`ds-tile` specimens; the orchestrator changed them to the custom properties. The meter's leading end is a little squarer than a half-circle, because the clip reaches 1px past the 4px track. That is accepted: it isn't visible at normal size, and the half-pixel gap it fixes was.
- Sol's should, that a panel's first focus ring fades in with the panel, is carried to 08.

### Closed (orchestrator)

Merged to main at 19c29ba2 and deployed to graeae-test as 7912d531-ef4f-405d-8b05-6f4799ce9eea (the root answers 404 to a stranger, as it should). The work shown in `.impeccable/review/show/p7.html`.
